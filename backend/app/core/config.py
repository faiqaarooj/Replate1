from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT_DIR = BACKEND_DIR.parent

_LOCAL_DEV_ENVIRONMENTS = {"development", "dev", "local", "test"}
_INSECURE_PLACEHOLDER_SECRETS = {
    "",
    "dev-only-replate-local-signing-key-change-in-env",
    "replace-with-secure-random-secret-in-local-env",
    "changeme",
    "secret",
}
_MIN_PRODUCTION_SECRET_LENGTH = 32


class Settings(BaseSettings):
    """Centralized environment-driven configuration for RePlate."""

    model_config = SettingsConfigDict(
        env_file=(str(REPO_ROOT_DIR / ".env"), str(BACKEND_DIR / ".env")),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = Field(default="RePlate", alias="APP_NAME")
    app_env: str = Field(default="development", alias="APP_ENV")
    api_v1_prefix: str = Field(default="/api/v1", alias="API_V1_PREFIX")

    # Local default uses SQLite inside backend/; override via DATABASE_URL for PostgreSQL
    database_url: str = Field(
        default=f"sqlite:///{BACKEND_DIR / 'replate_local.db'}",
        alias="DATABASE_URL",
    )

    # Authentication & signed HTTP-only session cookie settings
    secret_key: str = Field(
        default="dev-only-replate-local-signing-key-change-in-env",
        alias="SECRET_KEY",
    )
    access_token_expire_minutes: int = Field(
        default=60 * 24,
        alias="ACCESS_TOKEN_EXPIRE_MINUTES",
    )
    session_cookie_name: str = Field(
        default="replate_session",
        alias="SESSION_COOKIE_NAME",
    )
    session_cookie_samesite: str = Field(
        default="lax",
        alias="SESSION_COOKIE_SAMESITE",
    )

    # Listing image storage (local development; swap storage backend for production)
    upload_dir: str = Field(default="uploads", alias="UPLOAD_DIR")
    media_url_path: str = Field(default="/media", alias="MEDIA_URL_PATH")
    max_image_bytes: int = Field(default=5 * 1024 * 1024, alias="MAX_IMAGE_BYTES")

    @property
    def upload_path(self) -> Path:
        configured = Path(self.upload_dir)
        return configured if configured.is_absolute() else BACKEND_DIR / configured

    @property
    def is_local_environment(self) -> bool:
        return self.app_env.strip().lower() in _LOCAL_DEV_ENVIRONMENTS

    @property
    def session_cookie_secure(self) -> bool:
        return not self.is_local_environment

    @model_validator(mode="after")
    def _validate_security_settings(self) -> "Settings":
        if self.access_token_expire_minutes <= 0:
            raise ValueError("ACCESS_TOKEN_EXPIRE_MINUTES must be a positive integer.")
        if self.max_image_bytes <= 0:
            raise ValueError("MAX_IMAGE_BYTES must be a positive integer.")
        if not self.media_url_path.startswith("/"):
            raise ValueError("MEDIA_URL_PATH must start with '/'.")

        samesite = self.session_cookie_samesite.strip().lower()
        if samesite not in {"lax", "strict", "none"}:
            raise ValueError("SESSION_COOKIE_SAMESITE must be 'lax', 'strict', or 'none'.")
        if samesite == "none" and not self.session_cookie_secure:
            raise ValueError("SESSION_COOKIE_SAMESITE='none' requires a Secure cookie.")

        if not self.is_local_environment:
            cleaned_secret = self.secret_key.strip()
            if (
                cleaned_secret in _INSECURE_PLACEHOLDER_SECRETS
                or len(cleaned_secret) < _MIN_PRODUCTION_SECRET_LENGTH
            ):
                raise ValueError(
                    "SECRET_KEY must be explicitly set to a strong random value "
                    f"(>= {_MIN_PRODUCTION_SECRET_LENGTH} characters) outside local/test environments."
                )

        return self

    cors_origins: List[str] = Field(
        default=[
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:5500",
            "http://127.0.0.1:5500",
            "http://localhost:8000",
            "http://127.0.0.1:8000",
            "http://localhost:8123",
            "http://127.0.0.1:8123",
        ],
        alias="CORS_ORIGINS",
    )


@lru_cache()
def get_settings() -> Settings:
    return Settings()
