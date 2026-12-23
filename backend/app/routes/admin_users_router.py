from typing import Any, Dict, List
from fastapi import APIRouter, Depends, Request

from ..controllers.admin_user_controller import AdminUserController
from ..controllers.audit_log_controller import record_audit
from ..controllers.auth_dependencies import require_admin
from ..helpers.audit_actions import AuditAction
from ..helpers.permissions import PERMISSION_CATALOG, UserRole, get_role_preset_values
from ..schemas.auth_schemas import (
    AdminCreateUserRequest,
    AdminResetPasswordRequest,
    AdminUpdateUserRequest,
    PermissionsCatalogResponse,
    UserPublic,
)

router = APIRouter(
    prefix="/api/v1/admin/users",
    tags=["Admin User Management"],
    dependencies=[Depends(require_admin)],
)


@router.get("/permissions-catalog", response_model=PermissionsCatalogResponse)
def api_permissions_catalog():
    return {
        "permissions": PERMISSION_CATALOG,
        "role_presets": {role.value: get_role_preset_values(role) for role in UserRole},
    }


@router.get("", response_model=List[UserPublic])
def api_list_users():
    return AdminUserController().list_users()


@router.post("", response_model=UserPublic, status_code=201)
def api_create_user(
    request: Request,
    payload: AdminCreateUserRequest,
    acting_admin: Dict[str, Any] = Depends(require_admin),
):
    created = AdminUserController().create_user(payload)
    record_audit(
        actor=acting_admin,
        action=AuditAction.USER_CREATED,
        entity_type="user",
        entity_id=created.username,
        details={"role": created.role.value, "permissionsCount": len(created.permissions), "is_active": created.is_active},
        request=request,
    )
    return created


@router.patch("/{user_id}", response_model=UserPublic)
def api_update_user(
    request: Request,
    user_id: int,
    payload: AdminUpdateUserRequest,
    acting_admin: Dict[str, Any] = Depends(require_admin),
):
    updated = AdminUserController().update_user(user_id, payload, acting_admin)
    changed = payload.model_dump(exclude_none=True)
    record_audit(
        actor=acting_admin,
        action=AuditAction.USER_UPDATED,
        entity_type="user",
        entity_id=updated.username,
        details={"changedFields": changed},
        request=request,
    )
    return updated


@router.post("/{user_id}/reset-password")
def api_reset_password(
    request: Request,
    user_id: int,
    payload: AdminResetPasswordRequest,
    acting_admin: Dict[str, Any] = Depends(require_admin),
):
    res = AdminUserController().reset_user_password(user_id, payload)
    record_audit(
        actor=acting_admin,
        action=AuditAction.USER_PASSWORD_RESET,
        entity_type="user",
        entity_id=str(user_id),
        details={"message": res.get("message", "Password reset")},
        request=request,
    )
    return res


@router.delete("/{user_id}")
def api_delete_user(
    request: Request,
    user_id: int,
    acting_admin: Dict[str, Any] = Depends(require_admin),
):
    res = AdminUserController().delete_user(user_id, acting_admin)
    record_audit(
        actor=acting_admin,
        action=AuditAction.USER_DELETED,
        entity_type="user",
        entity_id=str(user_id),
        details={"message": res.get("message", "User deleted")},
        request=request,
    )
    return res
