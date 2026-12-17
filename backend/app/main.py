from __future__ import annotations

from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.routers import admin, auth, health, listings, reservations, vendor_applications
from app.schemas.common import ErrorResponse


def create_app(settings_override: Optional[Settings] = None) -> FastAPI:
    """
    RePlate FastAPI Application Factory.
    Note: Schema creation is managed strictly via Alembic migrations, never via
    Base.metadata.create_all() at application startup.
    """
    active_settings = settings_override or get_settings()

    application = FastAPI(
        title=f"{active_settings.app_name} API",
        version="0.1.0",
        description="Surplus Food Reserve-and-Collect Marketplace Backend",
        responses={
            422: {"model": ErrorResponse},
            500: {"model": ErrorResponse},
        },
    )
    application.state.settings = active_settings
    if settings_override is not None:
        application.dependency_overrides[get_settings] = lambda: active_settings

    application.add_middleware(
        CORSMiddleware,
        allow_origins=active_settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    register_exception_handlers(application)

    application.include_router(
        health.router,
        prefix=active_settings.api_v1_prefix,
    )
    application.include_router(
        auth.router,
        prefix=active_settings.api_v1_prefix,
    )
    application.include_router(
        listings.public_router,
        prefix=active_settings.api_v1_prefix,
    )
    application.include_router(
        listings.vendor_router,
        prefix=active_settings.api_v1_prefix,
    )
    application.include_router(
        reservations.customer_router,
        prefix=active_settings.api_v1_prefix,
    )
    application.include_router(
        reservations.vendor_router,
        prefix=active_settings.api_v1_prefix,
    )
    application.include_router(
        admin.router,
        prefix=active_settings.api_v1_prefix,
    )
    application.include_router(
        vendor_applications.public_router,
        prefix=active_settings.api_v1_prefix,
    )
    application.include_router(
        vendor_applications.admin_router,
        prefix=active_settings.api_v1_prefix,
    )

    # Listing images: stored on local disk in development; the DB keeps only filenames.
    upload_path = active_settings.upload_path
    upload_path.mkdir(parents=True, exist_ok=True)
    application.mount(
        active_settings.media_url_path,
        StaticFiles(directory=str(upload_path)),
        name="media",
    )

    return application


app = create_app()
