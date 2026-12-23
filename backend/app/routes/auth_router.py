from typing import Any, Dict
from fastapi import APIRouter, Depends, Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from ..controllers.audit_log_controller import record_audit
from ..controllers.auth_controller import AuthController
from ..controllers.auth_dependencies import get_current_user
from ..helpers.audit_actions import AuditAction
from ..models.user_model import UserModel
from ..schemas.auth_schemas import (
    ChangePasswordRequest,
    TokenResponse,
    UpdateProfileRequest,
    UserLogin,
    UserPublic,
)

limiter = Limiter(key_func=get_remote_address)

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
@limiter.limit("10/minute")
def api_login(request: Request, payload: UserLogin):
    resp = AuthController().login_user(payload.username, payload.password)
    record_audit(
        actor=resp.user.model_dump(),
        action=AuditAction.AUTH_LOGIN,
        entity_type="auth",
        entity_id=resp.user.username,
        details={"role": resp.user.role.value},
        request=request,
    )
    return resp


@router.get("/me", response_model=UserPublic)
def api_me(current_user: Dict[str, Any] = Depends(get_current_user)):
    return UserPublic.model_validate(current_user)


@router.patch("/me", response_model=UserPublic)
def api_update_me(
    request: Request,
    payload: UpdateProfileRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    repo = UserModel.create_instance()
    updated = repo.update_user(current_user["user_id"], full_name=payload.full_name.strip())
    record_audit(
        actor=updated,
        action=AuditAction.USER_UPDATED,
        entity_type="user",
        entity_id=updated["username"],
        details={"changedFields": {"full_name": updated["full_name"]}, "selfService": True},
        request=request,
    )
    return UserPublic.model_validate(updated)


@router.post("/change-password")
@limiter.limit("10/minute")
def api_change_password(
    request: Request,
    payload: ChangePasswordRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    res = AuthController().change_own_password(current_user, payload)
    record_audit(
        actor=current_user,
        action=AuditAction.AUTH_PASSWORD_CHANGED,
        entity_type="auth",
        entity_id=current_user["username"],
        details={"selfService": True},
        request=request,
    )
    return res
