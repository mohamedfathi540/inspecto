from typing import Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field

from ..helpers.permissions import UserRole


class UserLogin(BaseModel):
    username: str = Field(..., min_length=1, max_length=64)
    password: str = Field(..., min_length=1, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


class UpdateProfileRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: int
    user_uuid: str
    username: str
    full_name: str
    role: UserRole
    permissions: List[str] = Field(default_factory=list)
    is_active: bool
    last_login_at: Optional[str] = None
    created_at: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class AdminCreateUserRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=64, pattern=r"^[a-zA-Z0-9._-]+$")
    full_name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)
    role: UserRole = UserRole.OPERATOR
    permissions: Optional[List[str]] = None
    is_active: bool = True


class AdminUpdateUserRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=120)
    role: Optional[UserRole] = None
    permissions: Optional[List[str]] = None
    is_active: Optional[bool] = None


class AdminResetPasswordRequest(BaseModel):
    new_password: str = Field(..., min_length=6, max_length=128)


class PermissionMeta(BaseModel):
    key: str
    label: str
    group: str
    description: str


class PermissionsCatalogResponse(BaseModel):
    permissions: List[PermissionMeta]
    role_presets: Dict[str, List[str]]
