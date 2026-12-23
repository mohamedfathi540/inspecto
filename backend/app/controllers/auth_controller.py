"""Authentication controller: bcrypt hashing, HS256 JWTs, login, password change & admin bootstrap."""

import logging
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

import jwt
from fastapi import HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from passlib.context import CryptContext

from ..config import get_settings
from ..helpers.permissions import UserRole, get_role_preset_values
from ..models.user_model import UserModel
from ..schemas.auth_schemas import ChangePasswordRequest, TokenResponse, UserPublic

logger = logging.getLogger("inspecto.auth")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

_EPHEMERAL_DEV_SECRET: Optional[str] = None


def get_jwt_secret() -> str:
    """Resolve JWT signing secret with fail-fast guard in production."""
    global _EPHEMERAL_DEV_SECRET
    env_secret = (os.getenv("JWT_SECRET") or get_settings().JWT_SECRET or "").strip()
    app_env = (os.getenv("APP_ENV") or get_settings().APP_ENV or "development").strip().lower()

    if app_env == "production":
        if not env_secret or len(env_secret) < 32:
            raise RuntimeError(
                "JWT_SECRET must be set to at least 32 characters when APP_ENV=production."
            )
        return env_secret

    if env_secret:
        return env_secret

    if _EPHEMERAL_DEV_SECRET is None:
        logger.warning(
            "JWT_SECRET is not configured; generating an ephemeral development secret. "
            "Set JWT_SECRET in .env to keep sessions valid across restarts."
        )
        _EPHEMERAL_DEV_SECRET = secrets.token_hex(32)
    return _EPHEMERAL_DEV_SECRET


class AuthController:
    @staticmethod
    def verify_password(plain: str, hashed: str) -> bool:
        try:
            return pwd_context.verify(plain, hashed)
        except Exception:
            return False

    @staticmethod
    def hash_password(password: str) -> str:
        return pwd_context.hash(password)

    @staticmethod
    def create_access_token(
        user: Dict[str, Any], expires_delta: Optional[timedelta] = None
    ) -> str:
        settings = get_settings()
        exp_minutes = int(os.getenv("JWT_EXPIRE_MINUTES") or settings.JWT_EXPIRE_MINUTES or 480)
        expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=exp_minutes))
        payload = {
            "sub": str(user["user_id"]),
            "username": user["username"],
            "role": user["role"],
            "ver": int(user["token_version"]),
            "exp": expire,
        }
        return jwt.encode(payload, get_jwt_secret(), algorithm="HS256")

    @staticmethod
    def decode_access_token(token: str) -> Dict[str, Any]:
        try:
            return jwt.decode(token, get_jwt_secret(), algorithms=["HS256"])
        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session expired, please sign in again",
                headers={"WWW-Authenticate": "Bearer"},
            )
        except jwt.PyJWTError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )

    def login_user(self, username: str, password: str) -> TokenResponse:
        clean_user = (username or "").strip().lower()
        repo = UserModel.create_instance()
        user = repo.get_user_by_username(clean_user)
        if not user or not self.verify_password(password, user["hashed_password"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid username or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if not user["is_active"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is deactivated. Contact your administrator.",
            )

        now_iso = datetime.now(timezone.utc).isoformat()
        updated = repo.update_user(user["user_id"], last_login_at=now_iso) or user
        token = self.create_access_token(updated)
        return TokenResponse(
            access_token=token,
            token_type="bearer",
            user=UserPublic.model_validate(updated),
        )

    def change_own_password(
        self, current_user: Dict[str, Any], data: ChangePasswordRequest
    ) -> Dict[str, str]:
        if not self.verify_password(data.current_password, current_user["hashed_password"]):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect",
            )
        repo = UserModel.create_instance()
        new_hash = self.hash_password(data.new_password)
        new_ver = int(current_user["token_version"]) + 1
        repo.update_user(
            current_user["user_id"],
            hashed_password=new_hash,
            token_version=new_ver,
        )
        return {"message": "Password updated successfully. Please sign in again."}

    def ensure_initial_admin(self) -> None:
        """Idempotent startup seeder creating the initial Super Admin if none exists."""
        # Validate JWT secret early on startup
        get_jwt_secret()

        repo = UserModel.create_instance()
        if repo.has_any_admin():
            return

        settings = get_settings()
        admin_username = (
            os.getenv("INITIAL_ADMIN_USERNAME") or settings.INITIAL_ADMIN_USERNAME or "admin"
        ).strip().lower()
        admin_password = (
            os.getenv("INITIAL_ADMIN_PASSWORD") or settings.INITIAL_ADMIN_PASSWORD or ""
        ).strip()
        admin_full_name = (
            os.getenv("INITIAL_ADMIN_FULL_NAME")
            or settings.INITIAL_ADMIN_FULL_NAME
            or "System Administrator"
        ).strip()

        if not admin_password:
            app_env = (os.getenv("APP_ENV") or settings.APP_ENV or "development").strip().lower()
            if app_env == "production":
                raise RuntimeError(
                    "No admin account exists and INITIAL_ADMIN_PASSWORD is not set in environment."
                )
            # Development-only fallback with loud warning so local dev never fails unexpectedly
            admin_password = "admin123"
            logger.warning(
                "INITIAL_ADMIN_PASSWORD not set in development mode; bootstrapping initial admin '%s' "
                "with default dev password. Change it immediately or set INITIAL_ADMIN_PASSWORD in .env.",
                admin_username,
            )

        repo.create_user(
            username=admin_username,
            full_name=admin_full_name,
            hashed_password=self.hash_password(admin_password),
            role=UserRole.ADMIN.value,
            permissions=get_role_preset_values(UserRole.ADMIN),
            is_active=True,
        )
        logger.info("Bootstrapped initial administrator account: %s", admin_username)
