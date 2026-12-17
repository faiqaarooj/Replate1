from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy import func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, contains_eager, joinedload

from app.core.exceptions import AppError
from app.models.base import ensure_utc, utc_now
from app.models.category import Category
from app.models.enums import ListingStatus, VendorApprovalStatus, AccountStatus
from app.models.listing import Listing
from app.models.user import User
from app.models.vendor import Vendor
from app.schemas.listing import (
    ListingCreate,
    ListingUpdate,
    VendorProfileUpdate,
    VendorWorkspaceSummary,
)
from app.services.image_storage import ImageStorage, validate_image_upload

_EDITABLE_STATUSES = {
    ListingStatus.DRAFT.value,
    ListingStatus.ACTIVE.value,
    ListingStatus.PAUSED.value,
    ListingStatus.SOLD_OUT.value,
}
_MAX_SEARCH_TERMS = 5


def _now(now: Optional[datetime]) -> datetime:
    return ensure_utc(now) if now is not None else utc_now()


def _commit_or_422(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(
            "The listing values violate data rules (prices, quantity, or pickup window).",
            422,
            "INVALID_LISTING",
        ) from exc


# --------------------------------------------------------------------------- #
# Expiry
# --------------------------------------------------------------------------- #
def expire_stale_listings(db: Session, now: Optional[datetime] = None) -> int:
    """Mark active/paused listings whose pickup window ended as expired."""
    current = _now(now)
    result = db.execute(
        update(Listing)
        .where(
            Listing.status.in_([ListingStatus.ACTIVE.value, ListingStatus.PAUSED.value]),
            Listing.pickup_end_at <= current,
        )
        .values(status=ListingStatus.EXPIRED.value, updated_at=current)
        .execution_options(synchronize_session=False)
    )
    if result.rowcount:
        db.commit()
    return int(result.rowcount or 0)


# --------------------------------------------------------------------------- #
# Categories
# --------------------------------------------------------------------------- #
def list_active_categories(db: Session) -> List[Category]:
    return list(
        db.execute(
            select(Category).where(Category.is_active.is_(True)).order_by(Category.id)
        ).scalars()
    )


def _require_active_category(db: Session, category_id: int) -> Category:
    category = db.get(Category, category_id)
    if category is None or not category.is_active:
        raise AppError("Selected category is not available.", 422, "INVALID_CATEGORY")
    return category


# --------------------------------------------------------------------------- #
# Vendor-owned operations
# --------------------------------------------------------------------------- #
def get_owned_listing(
    db: Session,
    vendor_id: int,
    listing_id: int,
    now: Optional[datetime] = None,
) -> Listing:
    """
    Load a listing only if it belongs to the vendor. Other vendors' listings are
    reported as 404 so IDs cannot be probed.
    """
    listing = db.execute(
        select(Listing)
        .options(joinedload(Listing.vendor), joinedload(Listing.category))
        .where(Listing.id == listing_id, Listing.vendor_id == vendor_id)
        .execution_options(populate_existing=True)
    ).scalar_one_or_none()
    if listing is None:
        raise AppError("Listing not found.", 404, "LISTING_NOT_FOUND")

    current = _now(now)
    if listing.status in (
        ListingStatus.ACTIVE.value,
        ListingStatus.PAUSED.value,
    ) and ensure_utc(listing.pickup_end_at) <= current:
        listing.status = ListingStatus.EXPIRED.value
        db.commit()
    return listing


def create_listing(
    db: Session,
    vendor: Vendor,
    payload: ListingCreate,
    now: Optional[datetime] = None,
) -> Listing:
    current = _now(now)
    _require_active_category(db, payload.category_id)
    if payload.pickup_end_at <= current:
        raise AppError(
            "Pickup window must end in the future.", 422, "INVALID_PICKUP_WINDOW"
        )

    listing = Listing(
        vendor_id=vendor.id,  # always taken from the authenticated vendor
        category_id=payload.category_id,
        title=payload.title,
        description=payload.description,
        original_price=payload.original_price,
        discounted_price=payload.discounted_price,
        currency_code=payload.currency_code,
        initial_quantity=payload.initial_quantity,
        available_quantity=payload.initial_quantity,
        pickup_start_at=payload.pickup_start_at,
        pickup_end_at=payload.pickup_end_at,
        status=(
            ListingStatus.ACTIVE.value if payload.publish else ListingStatus.DRAFT.value
        ),
    )
    db.add(listing)
    _commit_or_422(db)
    return get_owned_listing(db, vendor.id, listing.id, current)


def list_vendor_listings(
    db: Session,
    vendor: Vendor,
    status: Optional[ListingStatus],
    page: int,
    page_size: int,
    now: Optional[datetime] = None,
) -> Tuple[List[Listing], int]:
    expire_stale_listings(db, now)
    conditions = [Listing.vendor_id == vendor.id]
    if status is not None:
        conditions.append(Listing.status == status.value)

    total = db.execute(
        select(func.count(Listing.id)).where(*conditions)
    ).scalar_one()
    items = list(
        db.execute(
            select(Listing)
            .options(joinedload(Listing.vendor), joinedload(Listing.category))
            .where(*conditions)
            .order_by(Listing.created_at.desc(), Listing.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .execution_options(populate_existing=True)
        ).scalars()
    )
    return items, int(total)


def update_listing(
    db: Session,
    listing: Listing,
    payload: ListingUpdate,
    now: Optional[datetime] = None,
) -> Listing:
    current = _now(now)
    if listing.status not in _EDITABLE_STATUSES:
        raise AppError(
            "This listing can no longer be edited.", 409, "LISTING_NOT_EDITABLE"
        )

    data = {
        key: value
        for key, value in payload.model_dump(exclude_unset=True).items()
    }
    if any(value is None for value in data.values()):
        raise AppError("Fields cannot be set to null.", 422, "VALIDATION_ERROR")

    original: Decimal = data.get("original_price", listing.original_price)
    discounted: Decimal = data.get("discounted_price", listing.discounted_price)
    if discounted > original:
        raise AppError(
            "Discounted price cannot exceed the original price.", 422, "INVALID_PRICE"
        )

    start = data.get("pickup_start_at", ensure_utc(listing.pickup_start_at))
    end = data.get("pickup_end_at", ensure_utc(listing.pickup_end_at))
    if end <= start:
        raise AppError(
            "Pickup end time must be after the pickup start time.",
            422,
            "INVALID_PICKUP_WINDOW",
        )
    if ("pickup_end_at" in data or "pickup_start_at" in data) and end <= current:
        raise AppError(
            "Pickup window must end in the future.", 422, "INVALID_PICKUP_WINDOW"
        )

    if "category_id" in data:
        _require_active_category(db, data["category_id"])
        listing.category_id = data["category_id"]

    if "available_quantity" in data and "initial_quantity" not in data:
        new_available_direct: int = data["available_quantity"]
        reserved_delta = listing.initial_quantity - listing.available_quantity
        new_initial_for_avail = max(1, new_available_direct + reserved_delta)
        listing.available_quantity = new_available_direct
        listing.initial_quantity = max(listing.initial_quantity, new_initial_for_avail)
        if (
            listing.status == ListingStatus.SOLD_OUT.value
            and new_available_direct > 0
        ):
            listing.status = ListingStatus.ACTIVE.value
        elif (
            listing.status == ListingStatus.ACTIVE.value
            and new_available_direct == 0
        ):
            listing.status = ListingStatus.SOLD_OUT.value
    elif "initial_quantity" in data:
        new_initial: int = data["initial_quantity"]
        new_available = listing.available_quantity + (
            new_initial - listing.initial_quantity
        )
        if new_available < 0:
            raise AppError(
                "Quantity cannot be lower than the portions already reserved.",
                409,
                "INVALID_QUANTITY",
            )
        listing.initial_quantity = new_initial
        listing.available_quantity = new_available
        if listing.status == ListingStatus.SOLD_OUT.value and new_available > 0:
            listing.status = ListingStatus.ACTIVE.value
        elif listing.status == ListingStatus.ACTIVE.value and new_available == 0:
            listing.status = ListingStatus.SOLD_OUT.value

    for field in ("title", "description", "original_price", "discounted_price"):
        if field in data:
            setattr(listing, field, data[field])
    if "pickup_start_at" in data:
        listing.pickup_start_at = data["pickup_start_at"]
    if "pickup_end_at" in data:
        listing.pickup_end_at = data["pickup_end_at"]

    _commit_or_422(db)
    return get_owned_listing(db, listing.vendor_id, listing.id, current)


def pause_listing(db: Session, listing: Listing) -> Listing:
    if listing.status != ListingStatus.ACTIVE.value:
        raise AppError(
            "Only active listings can be paused.", 409, "INVALID_STATE_TRANSITION"
        )
    listing.status = ListingStatus.PAUSED.value
    db.commit()
    return listing


def resume_listing(
    db: Session, listing: Listing, now: Optional[datetime] = None
) -> Listing:
    current = _now(now)
    if listing.status not in (ListingStatus.PAUSED.value, ListingStatus.DRAFT.value):
        raise AppError(
            "Only paused or draft listings can be resumed.",
            409,
            "INVALID_STATE_TRANSITION",
        )
    if ensure_utc(listing.pickup_end_at) <= current:
        listing.status = ListingStatus.EXPIRED.value
        db.commit()
        raise AppError("The pickup window has already ended.", 409, "LISTING_EXPIRED")
    if listing.available_quantity <= 0:
        raise AppError("No portions are available.", 409, "NO_STOCK_AVAILABLE")
    listing.status = ListingStatus.ACTIVE.value
    db.commit()
    return listing


def close_listing(db: Session, listing: Listing) -> Listing:
    """Mark unavailable. Soft-removes the listing so reservation history stays intact."""
    if listing.status == ListingStatus.REMOVED.value:
        raise AppError("Listing is already unavailable.", 409, "INVALID_STATE_TRANSITION")
    listing.status = ListingStatus.REMOVED.value
    db.commit()
    return listing


def attach_listing_image(
    db: Session,
    listing: Listing,
    data: bytes,
    storage: ImageStorage,
    max_bytes: int,
) -> Listing:
    if listing.status in (ListingStatus.REMOVED.value, ListingStatus.EXPIRED.value):
        raise AppError(
            "This listing can no longer be edited.", 409, "LISTING_NOT_EDITABLE"
        )
    extension = validate_image_upload(data, max_bytes)
    new_key = storage.save(data, extension)
    previous_key = listing.image_path
    listing.image_path = new_key
    try:
        db.commit()
    except Exception:
        db.rollback()
        storage.delete(new_key)
        raise
    if previous_key:
        storage.delete(previous_key)
    return listing


def update_vendor_location(
    db: Session, vendor: Vendor, latitude: float, longitude: float
) -> Vendor:
    vendor.latitude = Decimal(str(round(latitude, 6)))
    vendor.longitude = Decimal(str(round(longitude, 6)))
    db.commit()
    return vendor


def get_vendor_workspace_summary(
    db: Session, vendor: Vendor, now: Optional[datetime] = None
) -> VendorWorkspaceSummary:
    """Compute exact listing counts by status from the database for this vendor."""
    expire_stale_listings(db, now)

    rows = db.execute(
        select(
            Listing.status,
            func.count(Listing.id),
            func.coalesce(func.sum(Listing.available_quantity), 0),
        )
        .where(Listing.vendor_id == vendor.id)
        .group_by(Listing.status)
    ).all()

    counts = {status_member.value: 0 for status_member in ListingStatus}
    active_available_portions = 0

    for status_val, count_val, sum_avail in rows:
        counts[str(status_val)] = int(count_val or 0)
        if status_val == ListingStatus.ACTIVE.value:
            active_available_portions = int(sum_avail or 0)

    total = sum(counts.values())
    inactive_total = (
        counts[ListingStatus.REMOVED.value]
        + counts[ListingStatus.EXPIRED.value]
        + counts[ListingStatus.SOLD_OUT.value]
    )

    return VendorWorkspaceSummary(
        total_listings=total,
        active_listings=counts[ListingStatus.ACTIVE.value],
        paused_listings=counts[ListingStatus.PAUSED.value],
        unavailable_or_expired_listings=inactive_total,
        draft_listings=counts[ListingStatus.DRAFT.value],
        sold_out_listings=counts[ListingStatus.SOLD_OUT.value],
        expired_listings=counts[ListingStatus.EXPIRED.value],
        removed_listings=counts[ListingStatus.REMOVED.value],
        available_portions=active_available_portions,
    )


def update_vendor_profile(
    db: Session, vendor: Vendor, payload: VendorProfileUpdate
) -> Vendor:
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        if key != "description" and value is None:
            raise AppError("Profile field cannot be null.", 422, "VALIDATION_ERROR")
        setattr(vendor, key, value)
    db.commit()
    db.refresh(vendor)
    return vendor


# --------------------------------------------------------------------------- #
# Public discovery
# --------------------------------------------------------------------------- #
def _like_pattern(term: str) -> str:
    escaped = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


def _public_conditions(
    now: datetime,
    q: Optional[str],
    category_slug: Optional[str],
    area: Optional[str],
) -> list:
    conditions = [
        Listing.status == ListingStatus.ACTIVE.value,
        Listing.available_quantity > 0,
        Listing.pickup_end_at > now,
        Vendor.approval_status == VendorApprovalStatus.APPROVED.value,
        User.account_status == AccountStatus.ACTIVE.value,
        Category.is_active.is_(True),
    ]
    if q and q.strip():
        for term in q.strip().split()[:_MAX_SEARCH_TERMS]:
            pattern = _like_pattern(term)
            conditions.append(
                or_(
                    Listing.title.ilike(pattern, escape="\\"),
                    Listing.description.ilike(pattern, escape="\\"),
                    Vendor.business_name.ilike(pattern, escape="\\"),
                    Vendor.area.ilike(pattern, escape="\\"),
                )
            )
    if category_slug and category_slug.strip():
        conditions.append(Category.slug == category_slug.strip().lower())
    if area and area.strip():
        conditions.append(func.lower(Vendor.area) == area.strip().lower())
    return conditions


def search_public_listings(
    db: Session,
    q: Optional[str],
    category_slug: Optional[str],
    area: Optional[str],
    page: int,
    page_size: int,
    now: Optional[datetime] = None,
) -> Tuple[List[Listing], int]:
    current = _now(now)
    expire_stale_listings(db, current)
    conditions = _public_conditions(current, q, category_slug, area)

    total = db.execute(
        select(func.count(Listing.id))
        .select_from(Listing)
        .join(Listing.vendor)
        .join(Vendor.user)
        .join(Listing.category)
        .where(*conditions)
    ).scalar_one()

    items = list(
        db.execute(
            select(Listing)
            .join(Listing.vendor)
            .join(Vendor.user)
            .join(Listing.category)
            .options(contains_eager(Listing.vendor), contains_eager(Listing.category))
            .where(*conditions)
            .order_by(Listing.pickup_end_at.asc(), Listing.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .execution_options(populate_existing=True)
        ).scalars()
    )
    return items, int(total)


def get_public_listing(
    db: Session, listing_id: int, now: Optional[datetime] = None
) -> Listing:
    current = _now(now)
    conditions = _public_conditions(current, None, None, None)
    listing = db.execute(
        select(Listing)
        .join(Listing.vendor)
        .join(Vendor.user)
        .join(Listing.category)
        .options(contains_eager(Listing.vendor), contains_eager(Listing.category))
        .where(Listing.id == listing_id, *conditions)
        .execution_options(populate_existing=True)
    ).scalar_one_or_none()
    if listing is None:
        raise AppError("Listing not found.", 404, "LISTING_NOT_FOUND")
    return listing
