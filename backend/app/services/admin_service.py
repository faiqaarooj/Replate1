from __future__ import annotations

from typing import List, Optional, Tuple

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import AppError
from app.models.audit_log import AuditLog
from app.models.base import ensure_utc
from app.models.enums import (
    AccountStatus,
    ListingStatus,
    UserRole,
    VendorApprovalStatus,
)
from app.models.listing import Listing
from app.models.reservation import Reservation
from app.models.user import User
from app.models.vendor import Vendor
from app.schemas.admin import (
    AdminListingItem,
    AdminOverviewResponse,
    AdminUserResponse,
    AdminVendorModerationRequest,
    AdminVendorResponse,
)


def _record_audit(
    db: Session,
    actor_user_id: int,
    action: str,
    entity_type: str,
    entity_id: int,
    metadata: Optional[dict] = None,
) -> None:
    db.add(
        AuditLog(
            actor_user_id=actor_user_id,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            metadata_json=metadata,
        )
    )


def get_admin_overview(db: Session) -> AdminOverviewResponse:
    pending_vendors = db.execute(
        select(func.count(Vendor.id)).where(
            Vendor.approval_status == VendorApprovalStatus.PENDING.value
        )
    ).scalar_one()
    approved_vendors = db.execute(
        select(func.count(Vendor.id)).where(
            Vendor.approval_status == VendorApprovalStatus.APPROVED.value
        )
    ).scalar_one()
    active_listings = db.execute(
        select(func.count(Listing.id)).where(
            Listing.status == ListingStatus.ACTIVE.value
        )
    ).scalar_one()
    total_reservations = db.execute(select(func.count(Reservation.id))).scalar_one()
    total_users = db.execute(select(func.count(User.id))).scalar_one()

    return AdminOverviewResponse(
        pending_vendors=int(pending_vendors),
        approved_vendors=int(approved_vendors),
        active_listings=int(active_listings),
        total_reservations=int(total_reservations),
        total_users=int(total_users),
    )


def _to_admin_vendor(vendor: Vendor) -> AdminVendorResponse:
    return AdminVendorResponse(
        id=vendor.id,
        user_id=vendor.user_id,
        owner_name=vendor.user.full_name,
        owner_email=vendor.user.email,
        owner_status=vendor.user.account_status,
        business_name=vendor.business_name,
        business_type=vendor.business_type,
        phone=vendor.phone,
        area=vendor.area,
        address=vendor.address,
        approval_status=vendor.approval_status,
        rejection_reason=vendor.rejection_reason,
        created_at=ensure_utc(vendor.created_at),
    )


def list_vendors(
    db: Session,
    approval_status: Optional[VendorApprovalStatus],
    page: int,
    page_size: int,
) -> Tuple[List[AdminVendorResponse], int]:
    conditions = []
    if approval_status is not None:
        conditions.append(Vendor.approval_status == approval_status.value)

    total = db.execute(
        select(func.count(Vendor.id)).where(*conditions)
    ).scalar_one()
    rows = list(
        db.execute(
            select(Vendor)
            .options(joinedload(Vendor.user))
            .where(*conditions)
            .order_by(Vendor.created_at.desc(), Vendor.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .execution_options(populate_existing=True)
        ).scalars()
    )
    return [_to_admin_vendor(v) for v in rows], int(total)


def moderate_vendor(
    db: Session,
    admin_user: User,
    vendor_id: int,
    payload: AdminVendorModerationRequest,
) -> AdminVendorResponse:
    vendor = db.execute(
        select(Vendor)
        .options(joinedload(Vendor.user))
        .where(Vendor.id == vendor_id)
    ).scalar_one_or_none()
    if vendor is None:
        raise AppError("Vendor not found.", 404, "VENDOR_NOT_FOUND")

    previous_status = vendor.approval_status
    vendor.approval_status = payload.approval_status.value
    if payload.approval_status in (
        VendorApprovalStatus.REJECTED,
        VendorApprovalStatus.SUSPENDED,
    ):
        vendor.rejection_reason = (
            payload.rejection_reason.strip()
            if payload.rejection_reason
            else None
        )
    else:
        vendor.rejection_reason = None

    _record_audit(
        db,
        actor_user_id=admin_user.id,
        action=f"vendor.{payload.approval_status.value}",
        entity_type="vendor",
        entity_id=vendor.id,
        metadata={
            "previous_status": previous_status,
            "new_status": vendor.approval_status,
            "reason": vendor.rejection_reason,
        },
    )
    db.commit()
    db.refresh(vendor)
    return _to_admin_vendor(vendor)


def list_users(
    db: Session,
    role: Optional[UserRole],
    page: int,
    page_size: int,
) -> Tuple[List[AdminUserResponse], int]:
    conditions = []
    if role is not None:
        conditions.append(User.role == role.value)

    total = db.execute(select(func.count(User.id)).where(*conditions)).scalar_one()
    rows = list(
        db.execute(
            select(User)
            .where(*conditions)
            .order_by(User.created_at.desc(), User.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).scalars()
    )
    items = [
        AdminUserResponse(
            id=u.id,
            full_name=u.full_name,
            email=u.email,
            role=u.role,
            account_status=u.account_status,
            preferred_area=u.preferred_area,
            created_at=ensure_utc(u.created_at),
        )
        for u in rows
    ]
    return items, int(total)


def update_user_status(
    db: Session,
    admin_user: User,
    target_user_id: int,
    new_status: AccountStatus,
) -> AdminUserResponse:
    if target_user_id == admin_user.id and new_status == AccountStatus.SUSPENDED:
        raise AppError(
            "Administrators cannot suspend their own account.",
            409,
            "SELF_SUSPENSION_FORBIDDEN",
        )

    target = db.get(User, target_user_id)
    if target is None:
        raise AppError("User not found.", 404, "USER_NOT_FOUND")

    previous = target.account_status
    target.account_status = new_status.value
    _record_audit(
        db,
        actor_user_id=admin_user.id,
        action=f"user.{new_status.value}",
        entity_type="user",
        entity_id=target.id,
        metadata={"previous_status": previous, "new_status": target.account_status},
    )
    db.commit()
    db.refresh(target)
    return AdminUserResponse(
        id=target.id,
        full_name=target.full_name,
        email=target.email,
        role=target.role,
        account_status=target.account_status,
        preferred_area=target.preferred_area,
        created_at=ensure_utc(target.created_at),
    )


def list_all_listings(
    db: Session,
    status_filter: Optional[ListingStatus],
    page: int,
    page_size: int,
) -> Tuple[List[AdminListingItem], int]:
    conditions = []
    if status_filter is not None:
        conditions.append(Listing.status == status_filter.value)

    total = db.execute(select(func.count(Listing.id)).where(*conditions)).scalar_one()
    rows = list(
        db.execute(
            select(Listing)
            .options(joinedload(Listing.vendor), joinedload(Listing.category))
            .where(*conditions)
            .order_by(Listing.created_at.desc(), Listing.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).scalars()
    )
    items = [
        AdminListingItem(
            id=item.id,
            title=item.title,
            vendor_name=item.vendor.business_name,
            area=item.vendor.area,
            category_name=item.category.name,
            discounted_price=item.discounted_price,
            currency_code=item.currency_code,
            available_quantity=item.available_quantity,
            status=item.status,
            created_at=ensure_utc(item.created_at),
        )
        for item in rows
    ]
    return items, int(total)


def moderate_listing(
    db: Session,
    admin_user: User,
    listing_id: int,
    target_status: ListingStatus,
) -> AdminListingItem:
    listing = db.execute(
        select(Listing)
        .options(joinedload(Listing.vendor), joinedload(Listing.category))
        .where(Listing.id == listing_id)
    ).scalar_one_or_none()
    if listing is None:
        raise AppError("Listing not found.", 404, "LISTING_NOT_FOUND")

    previous = listing.status
    listing.status = target_status.value
    _record_audit(
        db,
        actor_user_id=admin_user.id,
        action="listing.moderated",
        entity_type="listing",
        entity_id=listing.id,
        metadata={"previous_status": previous, "new_status": listing.status},
    )
    db.commit()
    db.refresh(listing)
    return AdminListingItem(
        id=listing.id,
        title=listing.title,
        vendor_name=listing.vendor.business_name,
        area=listing.vendor.area,
        category_name=listing.category.name,
        discounted_price=listing.discounted_price,
        currency_code=listing.currency_code,
        available_quantity=listing.available_quantity,
        status=listing.status,
        created_at=ensure_utc(listing.created_at),
    )
