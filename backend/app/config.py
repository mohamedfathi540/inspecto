from functools import lru_cache
from pathlib import Path
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict

_ROOT_ENV = Path(__file__).resolve().parent.parent.parent / ".env"


class Settings(BaseSettings):
    APP_ENV: str = "development"
    DB_PATH: str = "/app/data/inspecto.db"
    UPLOAD_DIR: str = "./data/uploads"
    MAX_UPLOAD_MB: int = 10
    CORS_ORIGINS: str = (
        "http://localhost:8086,http://localhost:5186,"
        "http://127.0.0.1:8086,http://127.0.0.1:5186"
    )

    # Internal Authentication & RBAC
    JWT_SECRET: Optional[str] = None
    JWT_EXPIRE_MINUTES: int = 480  # 8-hour shift default
    INITIAL_ADMIN_USERNAME: str = "admin"
    INITIAL_ADMIN_PASSWORD: Optional[str] = None
    INITIAL_ADMIN_FULL_NAME: str = "System Administrator"

    # Nestor Live Pattern Sync
    NESTOR_DB_PATH: str = "/root/Nestor/backend/data/nestor.db"
    NESTOR_SYNC_ENABLED: bool = True
    NESTOR_SYNC_INTERVAL_SECONDS: int = 10

    model_config = SettingsConfigDict(
        env_file=str(_ROOT_ENV),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def get_cors_origins(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


@lru_cache()
def get_settings() -> Settings:
    return Settings()
