from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import case, update
from sqlalchemy.orm import Session

from app.models.base import ensure_utc, utc_now
from app.models.enums import ListingStatus
from app.models.listing import Listing


def deduct_listing_stock_atomically(
    db: Session,
    listing_id: int,
    requested_quantity: int,
    reference_time: Optional[datetime] = None,
) -> bool:
    """
    Atomically verify and deduct available stock for a listing within the caller's
    active SQLAlchemy Session transaction.

    Guarantees on both SQLite and PostgreSQL:
    - Rejects non-positive requested_quantity with ValueError.
    - Succeeds ONLY when the listing is 'active', within its pickup window
      (pickup_end_at > reference_time), and has available_quantity >= requested_quantity.
    - Never permits negative stock.
    - Automatically transitions listing status to 'sold_out' when remaining stock hits 0.
    - Does NOT commit the session itself so callers can atomically insert a Reservation
      in the exact same transaction and commit/rollback as a single unit.

    Returns True if stock was deducted, or False if stock/status/window check failed.
    """
    if requested_quantity <= 0:
        raise ValueError("requested_quantity must be a positive integer.")

    now_utc = ensure_utc(reference_time) if reference_time is not None else utc_now()
    remaining_expr = Listing.available_quantity - requested_quantity

    stmt = (
        update(Listing)
        .where(
            Listing.id == listing_id,
            Listing.status == ListingStatus.ACTIVE.value,
            Listing.available_quantity >= requested_quantity,
            Listing.pickup_end_at > now_utc,
        )
        .values(
            available_quantity=remaining_expr,
            status=case(
                (remaining_expr == 0, ListingStatus.SOLD_OUT.value),
                else_=Listing.status,
            ),
            updated_at=now_utc,
        )
        .execution_options(synchronize_session=False)
    )

    result = db.execute(stmt)
    if result.rowcount != 1:
        return False

    # Expire cached Listing instance in this session if already loaded
    cached = db.get(Listing, listing_id)
    if cached is not None:
        db.expire(cached)

    return True
