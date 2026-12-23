"""Admin User Management controller with self-protection guards and live token revocation."""

from typing import Any, Dict, List
from fastapi import HTTPException, status

from ..helpers.permissions import (
    UserRole,
    get_role_preset_values,
    normalize_permissions,
)
from ..models.user_model import UserModel
from ..schemas.auth_schemas import (
    AdminCreateUserRequest,
    AdminResetPasswordRequest,
    AdminUpdateUserRequest,
    UserPublic,
)
from .auth_controller import AuthController


class AdminUserController:
    def list_users(self) -> List[UserPublic]:
        repo = UserModel.create_instance()
        return [UserPublic.model_validate(u) for u in repo.list_users()]

    def create_user(self, data: AdminCreateUserRequest) -> UserPublic:
        repo = UserModel.create_instance()
        clean_username = data.username.strip().lower()
        if repo.get_user_by_username(clean_username):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Username already exists",
            )

        if data.role == UserRole.ADMIN:
            resolved_perms = get_role_preset_values(UserRole.ADMIN)
        elif data.permissions is not None:
            resolved_perms = normalize_permissions(data.permissions)
        else:
            resolved_perms = get_role_preset_values(data.role)

        created = repo.create_user(
            username=clean_username,
            full_name=data.full_name.strip(),
            hashed_password=AuthController.hash_password(data.password),
            role=data.role.value,
            permissions=resolved_perms,
            is_active=data.is_active,
        )
        return UserPublic.model_validate(created)

    def update_user(
        self,
        target_user_id: int,
        data: AdminUpdateUserRequest,
        acting_admin: Dict[str, Any],
    ) -> UserPublic:
        repo = UserModel.create_instance()
        target = repo.get_user_by_id(target_user_id)
        if not target:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        # Self-protection guard
        if target_user_id == acting_admin["user_id"]:
            if data.is_active is False:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="You cannot deactivate or demote your own admin account",
                )
            if data.role is not None and data.role != UserRole.ADMIN:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="You cannot deactivate or demote your own admin account",
                )

        updates: Dict[str, Any] = {}
        if data.full_name is not None:
            updates["full_name"] = data.full_name.strip()

        new_role = data.role.value if data.role is not None else target["role"]
        if data.role is not None:
            updates["role"] = new_role

        if new_role == UserRole.ADMIN.value:
            updates["permissions"] = get_role_preset_values(UserRole.ADMIN)
        elif data.permissions is not None:
            updates["permissions"] = normalize_permissions(data.permissions)
        elif data.role is not None:
            updates["permissions"] = get_role_preset_values(data.role)

        if data.is_active is not None:
            updates["is_active"] = data.is_active
            if target["is_active"] and not data.is_active:
                # Revoke active sessions immediately on deactivation
                updates["token_version"] = int(target["token_version"]) + 1

        updated = repo.update_user(target_user_id, **updates)
        return UserPublic.model_validate(updated)

    def reset_user_password(
        self, target_user_id: int, data: AdminResetPasswordRequest
    ) -> Dict[str, str]:
        repo = UserModel.create_instance()
        target = repo.get_user_by_id(target_user_id)
        if not target:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        repo.update_user(
            target_user_id,
            hashed_password=AuthController.hash_password(data.new_password),
            token_version=int(target["token_version"]) + 1,
        )
        return {"message": f"Password reset for @{target['username']}. Active sessions revoked."}

    def delete_user(self, target_user_id: int, acting_admin: Dict[str, Any]) -> Dict[str, str]:
        if target_user_id == acting_admin["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You cannot delete your own admin account",
            )
        repo = UserModel.create_instance()
        target = repo.get_user_by_id(target_user_id)
        if not target:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        repo.delete_user(target_user_id)
        return {"message": f"Deleted user @{target['username']}"}
