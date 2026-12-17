from __future__ import annotations

from datetime import timedelta
from typing import Optional, Tuple

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.config import Settings
from app.core.exceptions import AppError
from app.core.security import (
    generate_session_token,
    hash_password,
    hash_session_token,
    normalize_email,
    verify_dummy_password,
    verify_password,
)
from app.models.base import utc_now
from app.models.enums import (
    AccountStatus,
    BusinessType,
    UserRole,
    VendorApprovalStatus,
)
from app.models.session import UserSession
from app.models.user import User
from app.models.vendor import Vendor
from app.schemas.auth import LoginRequest, RegisterRequest

_PUBLIC_REGISTERABLE_ROLES = {UserRole.CUSTOMER.value, UserRole.VENDOR.value}


def _create_user_session(db: Session, user_id: int, settings: Settings) -> str:
    """Create a revocable server-side session row and return the raw opaque token."""
    raw_token = generate_session_token()
    now = utc_now()
    expires_at = now + timedelta(minutes=settings.access_token_expire_minutes)

    session_row = UserSession(
        user_id=user_id,
        token_hash=hash_session_token(raw_token),
        expires_at=expires_at,
        created_at=now,
    )
    db.add(session_row)
    return raw_token


def register_public_user(
    db: Session,
    payload: RegisterRequest,
    settings: Settings,
) -> Tuple[User, str]:
    """
    Register a new customer or vendor account and issue an authenticated session.
    Strictly forbids public administrator registration.
    """
    requested_role = payload.role.strip().lower()

    if requested_role == UserRole.ADMIN.value:
        raise AppError(
            message="Administrator accounts cannot be registered publicly.",
            status_code=403,
            code="FORBIDDEN_ROLE",
        )

    if requested_role == UserRole.VENDOR.value:
        raise AppError(
            message="Vendor accounts require a partnership application and administrator approval.",
            status_code=403,
            code="PUBLIC_VENDOR_REGISTRATION_DISABLED",
        )

    if requested_role not in _PUBLIC_REGISTERABLE_ROLES:
        raise AppError(
            message="Account role must be either 'customer' or 'vendor'.",
            status_code=422,
            code="VALIDATION_ERROR",
        )

    if requested_role == UserRole.CUSTOMER.value and payload.vendor_profile is not None:
        raise AppError(
            message="Vendor profile fields are only permitted for vendor registration.",
            status_code=422,
            code="VALIDATION_ERROR",
        )

    normalized_email = normalize_email(payload.email)
    existing = db.execute(
        select(User.id).where(User.email == normalized_email)
    ).scalar_one_or_none()
    if existing is not None:
        raise AppError(
            message="An account with this email address already exists.",
            status_code=409,
            code="EMAIL_ALREADY_EXISTS",
        )

    user = User(
        full_name=payload.full_name,
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role=requested_role,
        account_status=AccountStatus.ACTIVE.value,
        preferred_language=payload.preferred_language.value,
        preferred_area=payload.preferred_area.strip() if payload.preferred_area else None,
    )

    try:
        db.add(user)
        db.flush()

        if requested_role == UserRole.VENDOR.value:
            vp = payload.vendor_profile
            vendor = Vendor(
                user_id=user.id,
                business_name=(
                    vp.business_name if vp else f"{payload.full_name}'s Business"
                ),
                business_type=(
                    vp.business_type.value if vp else BusinessType.RESTAURANT.value
                ),
                description=vp.description if vp else None,
                phone=vp.phone if vp else "Pending",
                area=(
                    vp.area
                    if vp
                    else (payload.preferred_area.strip() if payload.preferred_area else "Lahore")
                ),
                address=(
                    vp.address if vp else "Pending vendor profile completion"
                ),
                approval_status=VendorApprovalStatus.PENDING.value,
            )
            db.add(vendor)
            db.flush()

        raw_token = _create_user_session(db, user.id, settings)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(
            message="An account with this email address already exists.",
            status_code=409,
            code="EMAIL_ALREADY_EXISTS",
        ) from exc

    loaded_user = db.execute(
        select(User)
        .options(joinedload(User.vendor_profile))
        .where(User.id == user.id)
    ).scalar_one()
    return loaded_user, raw_token


def authenticate_user(
    db: Session,
    payload: LoginRequest,
    settings: Settings,
) -> Tuple[User, str]:
    """
    Authenticate an active customer, vendor, or admin by email and password.
    Protects against email enumeration and blocks suspended accounts.
    """
    normalized_email = normalize_email(payload.email)
    user = db.execute(
        select(User)
        .options(joinedload(User.vendor_profile))
        .where(User.email == normalized_email)
    ).scalar_one_or_none()

    if user is None:
        verify_dummy_password(payload.password)
        raise AppError(
            message="Invalid email or password.",
            status_code=401,
            code="INVALID_CREDENTIALS",
        )

    if not verify_password(payload.password, user.password_hash):
        raise AppError(
            message="Invalid email or password.",
            status_code=401,
            code="INVALID_CREDENTIALS",
        )

    if user.account_status != AccountStatus.ACTIVE.value:
        # Revoke any lingering active sessions for this suspended user
        now = utc_now()
        db.execute(
            update(UserSession)
            .where(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        db.commit()
        raise AppError(
            message="This account has been suspended.",
            status_code=403,
            code="ACCOUNT_SUSPENDED",
        )

    raw_token = _create_user_session(db, user.id, settings)
    db.commit()
    return user, raw_token


def revoke_session_by_raw_token(db: Session, raw_token: Optional[str]) -> None:
    """Invalidate a server-side session record if present."""
    if not raw_token:
        return

    token_digest = hash_session_token(raw_token)
    now = utc_now()
    db.execute(
        update(UserSession)
        .where(
            UserSession.token_hash == token_digest,
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )
    db.commit()
