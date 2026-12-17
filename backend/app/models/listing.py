from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.models.base import Base, TimestampMixin, ensure_utc
from app.models.enums import ListingStatus

if TYPE_CHECKING:
    from app.models.category import Category
    from app.models.reservation import Reservation
    from app.models.vendor import Vendor


class Listing(TimestampMixin, Base):
    __tablename__ = "listings"
    __table_args__ = (
        CheckConstraint("original_price >= 0", name="non_negative_original_price"),
        CheckConstraint("discounted_price >= 0", name="non_negative_discounted_price"),
        CheckConstraint(
            "discounted_price <= original_price",
            name="discounted_le_original",
        ),
        CheckConstraint("length(currency_code) = 3", name="currency_code_iso3"),
        CheckConstraint("initial_quantity > 0", name="positive_initial_quantity"),
        CheckConstraint(
            "available_quantity >= 0 AND available_quantity <= initial_quantity",
            name="valid_available_quantity",
        ),
        CheckConstraint("pickup_end_at > pickup_start_at", name="valid_pickup_window"),
        CheckConstraint(
            "status IN ('draft', 'active', 'paused', 'sold_out', 'expired', 'removed')",
            name="valid_listing_status",
        ),
        Index("ix_listings_discovery", "status", "pickup_end_at", "category_id"),
        Index("ix_listings_vendor_id", "vendor_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    vendor_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="RESTRICT"),
        nullable=False,
    )
    category_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("categories.id", ondelete="RESTRICT"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    image_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    original_price: Mapped[Decimal] = mapped_column(
        Numeric(10, 2, asdecimal=True),
        nullable=False,
    )
    discounted_price: Mapped[Decimal] = mapped_column(
        Numeric(10, 2, asdecimal=True),
        nullable=False,
    )
    currency_code: Mapped[str] = mapped_column(
        String(3),
        nullable=False,
        default="PKR",
    )

    initial_quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    available_quantity: Mapped[int] = mapped_column(Integer, nullable=False)

    pickup_start_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )
    pickup_end_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=ListingStatus.DRAFT.value,
    )

    # Relationships
    vendor: Mapped["Vendor"] = relationship("Vendor", back_populates="listings")
    category: Mapped["Category"] = relationship("Category", back_populates="listings")
    reservations: Mapped[List["Reservation"]] = relationship(
        "Reservation",
        back_populates="listing",
    )

    @validates("pickup_start_at", "pickup_end_at")
    def _validate_utc_timestamps(self, _key: str, value: datetime) -> datetime:
        return ensure_utc(value)

    @validates("currency_code")
    def _normalize_currency(self, _key: str, value: str) -> str:
        return value.strip().upper()
