from __future__ import annotations

from datetime import datetime
from typing import List, Optional, Tuple

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import AppError
from app.models.base import ensure_utc, utc_now
from app.models.enums import (
    AccountStatus,
    ListingStatus,
    ReservationStatus,
    VendorApprovalStatus,
)
from app.models.listing import Listing
from app.models.reservation import Reservation
from app.models.user import User
from app.schemas.reservation import ReservationCreate
from app.services.stock_integrity import deduct_listing_stock_atomically


def _load_reservation_with_relations(
    db: Session, reservation_id: int
) -> Reservation:
    return db.execute(
        select(Reservation)
        .options(
            joinedload(Reservation.customer),
            joinedload(Reservation.listing).joinedload(Listing.vendor),
            joinedload(Reservation.listing).joinedload(Listing.category),
        )
        .where(Reservation.id == reservation_id)
        .execution_options(populate_existing=True)
    ).scalar_one()


def create_reservation(
    db: Session,
    customer: User,
    payload: ReservationCreate,
    now: Optional[datetime] = None,
) -> Reservation:
    """
    Create a customer reservation using an atomic single-statement stock
    deduction inside the database transaction so overselling is impossible.
    """
    current = ensure_utc(now) if now is not None else utc_now()

    listing = db.execute(
        select(Listing)
        .options(joinedload(Listing.vendor).joinedload(lambda v: v.user) if False else joinedload(Listing.vendor))
        .where(Listing.id == payload.listing_id)
    ).scalar_one_or_none()

    if listing is None:
        raise AppError("Listing not found.", 404, "LISTING_NOT_FOUND")

    vendor = listing.vendor
    vendor_owner = db.get(User, vendor.user_id)
    if (
        vendor.approval_status != VendorApprovalStatus.APPROVED.value
        or vendor_owner is None
        or vendor_owner.account_status != AccountStatus.ACTIVE.value
    ):
        raise AppError(
            "This listing is not currently available for reservation.",
            409,
            "LISTING_UNAVAILABLE",
        )

    if listing.status != ListingStatus.ACTIVE.value:
        raise AppError(
            "This listing is not active for reservations.",
            409,
            "LISTING_UNAVAILABLE",
        )

    if ensure_utc(listing.pickup_end_at) <= current:
        raise AppError(
            "The pickup window for this listing has ended.",
            409,
            "LISTING_EXPIRED",
        )

    unit_price = listing.discounted_price
    currency_code = listing.currency_code

    deducted = deduct_listing_stock_atomically(
        db,
        listing_id=listing.id,
        requested_quantity=payload.quantity,
        reference_time=current,
    )
    if not deducted:
        db.rollback()
        raise AppError(
            "Insufficient portions remaining for this listing.",
            409,
            "INSUFFICIENT_STOCK",
        )

    reservation = Reservation(
        customer_id=customer.id,
        listing_id=listing.id,
        quantity=payload.quantity,
        unit_price_at_reservation=unit_price,
        currency_code=currency_code,
        status=ReservationStatus.CONFIRMED.value,
    )
    try:
        db.add(reservation)
        db.commit()
    except Exception:
        db.rollback()
        raise

    return _load_reservation_with_relations(db, reservation.id)


def list_customer_reservations(
    db: Session,
    customer_id: int,
    status_filter: Optional[ReservationStatus],
    page: int,
    page_size: int,
) -> Tuple[List[Reservation], int]:
    conditions = [Reservation.customer_id == customer_id]
    if status_filter is not None:
        conditions.append(Reservation.status == status_filter.value)

    total = db.execute(
        select(func.count(Reservation.id)).where(*conditions)
    ).scalar_one()

    items = list(
        db.execute(
            select(Reservation)
            .options(
                joinedload(Reservation.listing).joinedload(Listing.vendor),
                joinedload(Reservation.listing).joinedload(Listing.category),
            )
            .where(*conditions)
            .order_by(Reservation.created_at.desc(), Reservation.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .execution_options(populate_existing=True)
        ).scalars()
    )
    return items, int(total)


def get_customer_reservation(
    db: Session, customer_id: int, reservation_id: int
) -> Reservation:
    reservation = db.execute(
        select(Reservation)
        .options(
            joinedload(Reservation.listing).joinedload(Listing.vendor),
            joinedload(Reservation.listing).joinedload(Listing.category),
        )
        .where(
            Reservation.id == reservation_id,
            Reservation.customer_id == customer_id,
        )
        .execution_options(populate_existing=True)
    ).scalar_one_or_none()
    if reservation is None:
        raise AppError("Reservation not found.", 404, "RESERVATION_NOT_FOUND")
    return reservation


def _restore_listing_stock(
    db: Session, listing_id: int, quantity: int, now: datetime
) -> None:
    listing = db.get(Listing, listing_id)
    if listing is None:
        return
    new_available = min(listing.initial_quantity, listing.available_quantity + quantity)
    new_status = listing.status
    if (
        listing.status == ListingStatus.SOLD_OUT.value
        and new_available > 0
        and ensure_utc(listing.pickup_end_at) > now
    ):
        new_status = ListingStatus.ACTIVE.value

    db.execute(
        update(Listing)
        .where(Listing.id == listing_id)
        .values(
            available_quantity=new_available,
            status=new_status,
            updated_at=now,
        )
        .execution_options(synchronize_session=False)
    )


def cancel_customer_reservation(
    db: Session,
    customer_id: int,
    reservation_id: int,
    now: Optional[datetime] = None,
) -> Reservation:
    current = ensure_utc(now) if now is not None else utc_now()
    reservation = get_customer_reservation(db, customer_id, reservation_id)

    if reservation.status != ReservationStatus.CONFIRMED.value:
        raise AppError(
            "Only confirmed reservations can be cancelled.",
            409,
            "INVALID_STATE_TRANSITION",
        )

    reservation.status = ReservationStatus.CANCELLED.value
    reservation.cancelled_at = current
    _restore_listing_stock(db, reservation.listing_id, reservation.quantity, current)
    db.commit()
    return _load_reservation_with_relations(db, reservation.id)


def list_vendor_reservations(
    db: Session,
    vendor_id: int,
    status_filter: Optional[ReservationStatus],
    page: int,
    page_size: int,
) -> Tuple[List[Reservation], int]:
    conditions = [Listing.vendor_id == vendor_id]
    if status_filter is not None:
        conditions.append(Reservation.status == status_filter.value)

    total = db.execute(
        select(func.count(Reservation.id))
        .select_from(Reservation)
        .join(Reservation.listing)
        .where(*conditions)
    ).scalar_one()

    items = list(
        db.execute(
            select(Reservation)
            .join(Reservation.listing)
            .options(
                joinedload(Reservation.customer),
                joinedload(Reservation.listing).joinedload(Listing.vendor),
                joinedload(Reservation.listing).joinedload(Listing.category),
            )
            .where(*conditions)
            .order_by(Reservation.created_at.desc(), Reservation.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .execution_options(populate_existing=True)
        ).scalars()
    )
    return items, int(total)


def get_vendor_reservation(
    db: Session, vendor_id: int, reservation_id: int
) -> Reservation:
    reservation = db.execute(
        select(Reservation)
        .join(Reservation.listing)
        .options(
            joinedload(Reservation.customer),
            joinedload(Reservation.listing).joinedload(Listing.vendor),
            joinedload(Reservation.listing).joinedload(Listing.category),
        )
        .where(
            Reservation.id == reservation_id,
            Listing.vendor_id == vendor_id,
        )
        .execution_options(populate_existing=True)
    ).scalar_one_or_none()
    if reservation is None:
        raise AppError("Reservation not found.", 404, "RESERVATION_NOT_FOUND")
    return reservation


def update_vendor_reservation_status(
    db: Session,
    vendor_id: int,
    reservation_id: int,
    target_status: ReservationStatus,
    now: Optional[datetime] = None,
) -> Reservation:
    current = ensure_utc(now) if now is not None else utc_now()
    reservation = get_vendor_reservation(db, vendor_id, reservation_id)

    if reservation.status != ReservationStatus.CONFIRMED.value:
        raise AppError(
            f"Cannot transition reservation from '{reservation.status}' to '{target_status.value}'.",
            409,
            "INVALID_STATE_TRANSITION",
        )

    if target_status == ReservationStatus.COLLECTED:
        reservation.status = ReservationStatus.COLLECTED.value
        reservation.collected_at = current
    elif target_status == ReservationStatus.CANCELLED:
        reservation.status = ReservationStatus.CANCELLED.value
        reservation.cancelled_at = current
        _restore_listing_stock(
            db, reservation.listing_id, reservation.quantity, current
        )
    elif target_status == ReservationStatus.NO_SHOW:
        reservation.status = ReservationStatus.NO_SHOW.value
    else:
        raise AppError(
            "Unsupported reservation status transition.",
            409,
            "INVALID_STATE_TRANSITION",
        )

    db.commit()
    return _load_reservation_with_relations(db, reservation.id)
