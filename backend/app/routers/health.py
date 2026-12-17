from __future__ import annotations

import logging

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.exceptions import AppError
from app.schemas.common import ErrorResponse, HealthResponse

logger = logging.getLogger("replate.health")

router = APIRouter(tags=["System"])


@router.get(
    "/health",
    response_model=HealthResponse,
    responses={503: {"model": ErrorResponse}},
    summary="Verify API and database connectivity",
)
def health_check(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> HealthResponse:
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        logger.error("Database connectivity check failed: %s", exc.__class__.__name__)
        raise AppError(
            message="Database connection is unavailable.",
            status_code=503,
            code="SERVICE_UNAVAILABLE",
        ) from exc

    return HealthResponse(
        status="ok",
        app=settings.app_name,
        environment=settings.app_env,
        database="connected",
    )
