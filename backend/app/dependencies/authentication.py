from __future__ import annotations

from typing import Tuple

from fastapi import Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.exceptions import AppError
from app.core.security import hash_session_token, unsign_cookie_token
from app.models.base import ensure_utc, utc_now
from app.models.enums import AccountStatus
from app.models.session import UserSession
from app.models.user import User


def get_authenticated_session_and_user(
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> Tuple[str, UserSession, User]:
    """
    Validate the signed HTTP-only session cookie against the server-side
    user_sessions table and verify that the owning account is active.
    """
    signed_cookie = request.cookies.get(settings.session_cookie_name)
    if not signed_cookie:
        raise AppError(
            message="Authentication is required.",
            status_code=401,
            code="UNAUTHORIZED",
        )

    raw_token = unsign_cookie_token(signed_cookie, settings.secret_key)
    if not raw_token:
        raise AppError(
            message="Invalid or expired session.",
            status_code=401,
            code="UNAUTHORIZED",
        )

    token_digest = hash_session_token(raw_token)
    session_row = db.execute(
        select(UserSession)
        .options(joinedload(UserSession.user).joinedload(User.vendor_profile))
        .where(UserSession.token_hash == token_digest)
    ).scalar_one_or_none()

    now = utc_now()
    if (
        session_row is None
        or session_row.revoked_at is not None
        or ensure_utc(session_row.expires_at) <= now
    ):
        raise AppError(
            message="Invalid or expired session.",
            status_code=401,
            code="UNAUTHORIZED",
        )

    user = session_row.user
    if user.account_status != AccountStatus.ACTIVE.value:
        raise AppError(
            message="This account has been suspended.",
            status_code=403,
            code="ACCOUNT_SUSPENDED",
        )

    return raw_token, session_row, user


def get_current_user(
    auth_ctx: Tuple[str, UserSession, User] = Depends(
        get_authenticated_session_and_user
    ),
) -> User:
    """Return the currently authenticated active User."""
    return auth_ctx[2]
