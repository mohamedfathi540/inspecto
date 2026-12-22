from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_ROOT_ENV = Path(__file__).resolve().parent.parent.parent / ".env"


class Settings(BaseSettings):
    APP_ENV: str = "development"
    DB_PATH: str = "/app/data/inspecto.db"
    CORS_ORIGINS: str = (
        "http://localhost:8086,http://localhost:5186,"
        "http://127.0.0.1:8086,http://127.0.0.1:5186"
    )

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
