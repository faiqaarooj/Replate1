from __future__ import annotations

from datetime import timedelta
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.exceptions import AppError
from app.core.security import (
    generate_session_token,
    hash_password,
    hash_session_token,
    normalize_email,
)
from app.models.audit_log import AuditLog
from app.models.base import ensure_utc, utc_now
from app.models.enums import (
    AccountStatus,
    BusinessType,
    UserRole,
    VendorApplicationStatus,
    VendorApprovalStatus,
)
from app.models.user import User
from app.models.vendor import Vendor
from app.models.vendor_application import VendorApplication
from app.schemas.vendor_application import (
    VendorApplicationAdminItem,
    VendorApplicationCreate,
)
from app.services.auth_service import _create_user_session

_ACTIVE_APP_STATUSES = {
    VendorApplicationStatus.PENDING.value,
    VendorApplicationStatus.UNDER_REVIEW.value,
    VendorApplicationStatus.INFORMATION_REQUESTED.value,
    VendorApplicationStatus.APPROVED.value,
}

_TARGET_CITIES = {"lahore"}
_ACTIVATION_TTL_HOURS = 48

_BUSINESS_TYPE_MAP = {
    "restaurant": BusinessType.RESTAURANT.value,
    "cafe": BusinessType.CAFE.value,
    "bakery": BusinessType.BAKERY.value,
    "campus_mess": BusinessType.MESS.value,
    "grocery_store": BusinessType.RESTAURANT.value,
    "hotel": BusinessType.RESTAURANT.value,
    "catering": BusinessType.RESTAURANT.value,
    "other": BusinessType.RESTAURANT.value,
}


def _to_admin_item(app: VendorApplication) -> VendorApplicationAdminItem:
    return VendorApplicationAdminItem(
        id=app.id,
        applicant_name=app.applicant_name,
        applicant_email=app.applicant_email,
        applicant_phone=app.applicant_phone,
        applicant_role=app.applicant_role,
        business_name=app.business_name,
        business_type=app.business_type,
        business_description=app.business_description,
        website_or_social=app.website_or_social,
        registration_details=app.registration_details,
        address=app.address,
        city=app.city,
        area=app.area,
        postal_code=app.postal_code,
        pickup_location=app.pickup_location,
        in_target_service_area=app.in_target_service_area,
        latitude=float(app.latitude) if app.latitude is not None else None,
        longitude=float(app.longitude) if app.longitude is not None else None,
        surplus_food_types=app.surplus_food_types,
        typical_portions_per_day=app.typical_portions_per_day,
        operating_days=app.operating_days,
        pickup_hours=app.pickup_hours,
        storage_and_prep_info=app.storage_and_prep_info,
        expected_listing_frequency=app.expected_listing_frequency,
        ngo_affiliation=app.ngo_affiliation,
        additional_comments=app.additional_comments,
        status=app.status,
        admin_notes=app.admin_notes,
        reviewed_at=ensure_utc(app.reviewed_at) if app.reviewed_at else None,
        activation_expires_at=(
            ensure_utc(app.activation_expires_at)
            if app.activation_expires_at
            else None
        ),
        activated_at=ensure_utc(app.activated_at) if app.activated_at else None,
        created_at=ensure_utc(app.created_at),
    )


def submit_application(
    db: Session, payload: VendorApplicationCreate
) -> VendorApplication:
    email = normalize_email(payload.applicant_email)

    existing_user = db.execute(
        select(User.id).where(User.email == email)
    ).scalar_one_or_none()
    if existing_user is not None:
        raise AppError(
            "An account with this email already exists.",
            409,
            "DUPLICATE_APPLICATION",
        )

    existing_app = db.execute(
        select(VendorApplication.id).where(
            VendorApplication.applicant_email == email,
            VendorApplication.status.in_(list(_ACTIVE_APP_STATUSES)),
        )
    ).scalar_one_or_none()
    if existing_app is not None:
        raise AppError(
            "An active partnership application for this email is already under review.",
            409,
            "DUPLICATE_APPLICATION",
        )

    in_target_area = payload.city.strip().lower() in _TARGET_CITIES

    app_row = VendorApplication(
        applicant_name=payload.applicant_name.strip(),
        applicant_email=email,
        applicant_phone=payload.applicant_phone.strip(),
        applicant_role=payload.applicant_role.strip(),
        business_name=payload.business_name.strip(),
        business_type=payload.business_type,
        business_description=payload.business_description.strip(),
        website_or_social=(
            payload.website_or_social.strip() if payload.website_or_social else None
        ),
        registration_details=(
            payload.registration_details.strip()
            if payload.registration_details
            else None
        ),
        address=payload.address.strip(),
        city=payload.city.strip(),
        area=payload.area.strip(),
        postal_code=payload.postal_code.strip() if payload.postal_code else None,
        pickup_location=payload.pickup_location.strip(),
        in_target_service_area=in_target_area,
        latitude=(
            Decimal(str(round(payload.latitude, 6)))
            if payload.latitude is not None
            else None
        ),
        longitude=(
            Decimal(str(round(payload.longitude, 6)))
            if payload.longitude is not None
            else None
        ),
        surplus_food_types=payload.surplus_food_types.strip(),
        typical_portions_per_day=payload.typical_portions_per_day,
        operating_days=payload.operating_days.strip(),
        pickup_hours=payload.pickup_hours.strip(),
        storage_and_prep_info=payload.storage_and_prep_info.strip(),
        expected_listing_frequency=payload.expected_listing_frequency.strip(),
        ngo_affiliation=(
            payload.ngo_affiliation.strip() if payload.ngo_affiliation else None
        ),
        additional_comments=(
            payload.additional_comments.strip()
            if payload.additional_comments
            else None
        ),
        status=VendorApplicationStatus.PENDING.value,
    )
    db.add(app_row)
    db.commit()
    db.refresh(app_row)
    return app_row


def lookup_application_status(
    db: Session, application_id: int, email: str
) -> VendorApplication:
    normalized = normalize_email(email)
    row = db.execute(
        select(VendorApplication).where(
            VendorApplication.id == application_id,
            VendorApplication.applicant_email == normalized,
        )
    ).scalar_one_or_none()
    if row is None:
        raise AppError(
            "No matching partnership application was found.",
            404,
            "APPLICATION_NOT_FOUND",
        )
    return row


def list_admin_applications(
    db: Session,
    status_filter: Optional[VendorApplicationStatus],
    page: int,
    page_size: int,
) -> Tuple[List[VendorApplicationAdminItem], int]:
    conditions = []
    if status_filter is not None:
        conditions.append(VendorApplication.status == status_filter.value)

    total = db.execute(
        select(func.count(VendorApplication.id)).where(*conditions)
    ).scalar_one()

    rows = list(
        db.execute(
            select(VendorApplication)
            .where(*conditions)
            .order_by(VendorApplication.created_at.desc(), VendorApplication.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).scalars()
    )
    return [_to_admin_item(r) for r in rows], int(total)


def get_admin_application(db: Session, application_id: int) -> VendorApplicationAdminItem:
    row = db.get(VendorApplication, application_id)
    if row is None:
        raise AppError("Application not found.", 404, "APPLICATION_NOT_FOUND")
    return _to_admin_item(row)


def _issue_activation_token(app_row: VendorApplication) -> str:
    raw_token = generate_session_token()
    app_row.activation_token_hash = hash_session_token(raw_token)
    app_row.activation_expires_at = utc_now() + timedelta(hours=_ACTIVATION_TTL_HOURS)
    return raw_token


def review_application(
    db: Session,
    admin_user: User,
    application_id: int,
    target_status: VendorApplicationStatus,
    admin_notes: Optional[str] = None,
) -> Tuple[VendorApplication, Optional[str]]:
    row = db.get(VendorApplication, application_id)
    if row is None:
        raise AppError("Application not found.", 404, "APPLICATION_NOT_FOUND")

    if row.status == VendorApplicationStatus.ACTIVATED.value:
        raise AppError(
            "This application has already been activated.",
            409,
            "ALREADY_ACTIVATED",
        )

    previous_status = row.status
    row.status = target_status.value
    row.admin_notes = admin_notes.strip() if admin_notes else None
    row.reviewed_by_user_id = admin_user.id
    row.reviewed_at = utc_now()

    raw_token: Optional[str] = None
    if target_status == VendorApplicationStatus.APPROVED:
        raw_token = _issue_activation_token(row)
    else:
        row.activation_token_hash = None
        row.activation_expires_at = None

    db.add(
        AuditLog(
            actor_user_id=admin_user.id,
            action=f"vendor_application.{target_status.value}",
            entity_type="vendor_application",
            entity_id=str(row.id),
            metadata_json={
                "previous_status": previous_status,
                "new_status": row.status,
                "notes": row.admin_notes,
            },
        )
    )
    db.commit()
    db.refresh(row)
    return row, raw_token


def regenerate_invitation(
    db: Session, admin_user: User, application_id: int
) -> Tuple[VendorApplication, str]:
    row = db.get(VendorApplication, application_id)
    if row is None:
        raise AppError("Application not found.", 404, "APPLICATION_NOT_FOUND")

    if row.status != VendorApplicationStatus.APPROVED.value:
        raise AppError(
            "Activation invitations can only be generated for approved applications.",
            409,
            "APPLICATION_NOT_APPROVED",
        )

    raw_token = _issue_activation_token(row)
    db.add(
        AuditLog(
            actor_user_id=admin_user.id,
            action="vendor_application.invitation_regenerated",
            entity_type="vendor_application",
            entity_id=str(row.id),
        )
    )
    db.commit()
    db.refresh(row)
    return row, raw_token


def verify_activation_token(db: Session, raw_token: str) -> VendorApplication:
    token_hash = hash_session_token(raw_token.strip())
    row = db.execute(
        select(VendorApplication).where(
            VendorApplication.activation_token_hash == token_hash
        )
    ).scalar_one_or_none()

    if row is None or row.status != VendorApplicationStatus.APPROVED.value:
        raise AppError(
            "Invalid or already used activation link.",
            404,
            "INVALID_ACTIVATION_TOKEN",
        )

    if (
        row.activation_expires_at is None
        or ensure_utc(row.activation_expires_at) <= utc_now()
    ):
        raise AppError(
            "This activation link has expired. Please request a new invitation from RePlate.",
            410,
            "ACTIVATION_TOKEN_EXPIRED",
        )

    return row


def complete_activation(
    db: Session, raw_token: str, password: str, settings: Settings
) -> Tuple[User, str]:
    app_row = verify_activation_token(db, raw_token)
    email = normalize_email(app_row.applicant_email)

    existing_user = db.execute(
        select(User.id).where(User.email == email)
    ).scalar_one_or_none()
    if existing_user is not None:
        raise AppError(
            "An account with this email already exists.",
            409,
            "EMAIL_ALREADY_EXISTS",
        )

    user = User(
        full_name=app_row.applicant_name,
        email=email,
        password_hash=hash_password(password),
        role=UserRole.VENDOR.value,
        account_status=AccountStatus.ACTIVE.value,
    )
    db.add(user)
    db.flush()

    mapped_type = _BUSINESS_TYPE_MAP.get(
        app_row.business_type, BusinessType.RESTAURANT.value
    )
    vendor = Vendor(
        user_id=user.id,
        business_name=app_row.business_name,
        business_type=mapped_type,
        description=app_row.business_description,
        phone=app_row.applicant_phone,
        area=app_row.area,
        address=app_row.pickup_location,
        latitude=app_row.latitude,
        longitude=app_row.longitude,
        approval_status=VendorApprovalStatus.APPROVED.value,
    )
    db.add(vendor)
    db.flush()

    now = utc_now()
    app_row.status = VendorApplicationStatus.ACTIVATED.value
    app_row.activated_at = now
    app_row.activated_user_id = user.id
    app_row.activation_token_hash = None  # Single-use: invalidate immediately

    raw_session_token = _create_user_session(db, user.id, settings)
    db.commit()
    db.refresh(user)
    return user, raw_session_token
