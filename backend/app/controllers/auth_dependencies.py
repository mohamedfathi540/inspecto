"""FastAPI RBAC dependencies: live DB verification, require_admin, and require_permission."""

from typing import Any, Callable, Dict
from fastapi import Depends, HTTPException, status

from ..helpers.permissions import Permission, UserRole
from ..models.user_model import UserModel
from .auth_controller import AuthController, oauth2_scheme


def get_current_user(token: str = Depends(oauth2_scheme)) -> Dict[str, Any]:
    payload = AuthController.decode_access_token(token)
    try:
        user_id = int(payload.get("sub"))
        token_ver = int(payload.get("ver"))
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = UserModel.create_instance().get_user_by_id(user_id)
    if not user or not user["is_active"] or int(user["token_version"]) != token_ver:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session is no longer valid. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def require_admin(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    if current_user["role"] != UserRole.ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator privileges required",
        )
    return current_user


def require_permission(*required_perms: Permission) -> Callable:
    def _checker(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
        if current_user["role"] == UserRole.ADMIN.value:
            return current_user
        user_perms = set(current_user.get("permissions") or [])
        for perm in required_perms:
            if perm.value not in user_perms:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Missing permission: {perm.value}",
                )
        return current_user

    return _checker
