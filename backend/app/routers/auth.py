from __future__ import annotations

from typing import Literal, cast

from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.security import sign_cookie_token, unsign_cookie_token
from app.dependencies.authentication import get_current_user
from app.models.user import User
from app.schemas.auth import (
    LoginRequest,
    LogoutResponse,
    RegisterRequest,
    UserResponse,
)
from app.schemas.common import ErrorResponse
from app.services.auth_service import (
    authenticate_user,
    register_public_user,
    revoke_session_by_raw_token,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

SameSiteLiteral = Literal["lax", "strict", "none"]


def _resolve_samesite(raw_value: str) -> SameSiteLiteral:
    normalized = raw_value.strip().lower()
    if normalized in ("lax", "strict", "none"):
        return cast(SameSiteLiteral, normalized)
    return "lax"


def _set_session_cookie(response: Response, raw_token: str, settings: Settings) -> None:
    signed_cookie = sign_cookie_token(raw_token, settings.secret_key)
    max_age_seconds = settings.access_token_expire_minutes * 60

    response.set_cookie(
        key=settings.session_cookie_name,
        value=signed_cookie,
        max_age=max_age_seconds,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite=_resolve_samesite(settings.session_cookie_samesite),
        path="/",
    )


def _clear_session_cookie(response: Response, settings: Settings) -> None:
    response.delete_cookie(
        key=settings.session_cookie_name,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite=_resolve_samesite(settings.session_cookie_samesite),
        path="/",
    )


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        403: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
    },
    summary="Register a new customer or vendor account",
)
def register(
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> UserResponse:
    user, raw_token = register_public_user(db, payload, settings)
    _set_session_cookie(response, raw_token, settings)
    return UserResponse.model_validate(user)


@router.post(
    "/login",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
    responses={
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
    },
    summary="Sign in as customer, vendor, or administrator",
)
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> UserResponse:
    user, raw_token = authenticate_user(db, payload, settings)
    _set_session_cookie(response, raw_token, settings)
    return UserResponse.model_validate(user)


@router.post(
    "/logout",
    response_model=LogoutResponse,
    status_code=status.HTTP_200_OK,
    summary="Sign out, revoke session if valid, and clear session cookie",
)
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> LogoutResponse:
    signed_cookie = request.cookies.get(settings.session_cookie_name)
    if signed_cookie:
        raw_token = unsign_cookie_token(signed_cookie, settings.secret_key)
        if raw_token:
            revoke_session_by_raw_token(db, raw_token)

    _clear_session_cookie(response, settings)
    return LogoutResponse()


@router.get(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
    responses={
        401: {"model": ErrorResponse},
        403: {"model": ErrorResponse},
    },
    summary="Return the currently authenticated user profile",
)
def read_current_user(
    current_user: User = Depends(get_current_user),
) -> UserResponse:
    return UserResponse.model_validate(current_user)
