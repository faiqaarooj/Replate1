from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.models.base import Base, TimestampMixin, ensure_utc
from app.models.enums import ReservationStatus

if TYPE_CHECKING:
    from app.models.listing import Listing
    from app.models.user import User


class Reservation(TimestampMixin, Base):
    __tablename__ = "reservations"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="positive_reservation_quantity"),
        CheckConstraint(
            "unit_price_at_reservation >= 0",
            name="non_negative_unit_price",
        ),
        CheckConstraint("length(currency_code) = 3", name="reservation_currency_iso3"),
        CheckConstraint(
            "status IN ('confirmed', 'collected', 'cancelled', 'no_show')",
            name="valid_reservation_status",
        ),
        Index("ix_reservations_customer_status", "customer_id", "status"),
        Index("ix_reservations_listing_status", "listing_id", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    customer_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    listing_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("listings.id", ondelete="RESTRICT"),
        nullable=False,
    )
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    unit_price_at_reservation: Mapped[Decimal] = mapped_column(
        Numeric(10, 2, asdecimal=True),
        nullable=False,
    )
    currency_code: Mapped[str] = mapped_column(
        String(3),
        nullable=False,
        default="PKR",
    )
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=ReservationStatus.CONFIRMED.value,
    )
    collected_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    cancelled_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Relationships
    customer: Mapped["User"] = relationship("User", back_populates="reservations")
    listing: Mapped["Listing"] = relationship("Listing", back_populates="reservations")

    @validates("collected_at", "cancelled_at")
    def _validate_optional_utc(
        self, _key: str, value: Optional[datetime]
    ) -> Optional[datetime]:
        if value is None:
            return None
        return ensure_utc(value)

    @validates("currency_code")
    def _normalize_currency(self, _key: str, value: str) -> str:
        return value.strip().upper()
