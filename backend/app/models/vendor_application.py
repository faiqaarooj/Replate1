from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, validates

from app.models.base import Base, TimestampMixin, ensure_utc
from app.models.enums import VendorApplicationStatus


class VendorApplication(TimestampMixin, Base):
    __tablename__ = "vendor_applications"
    __table_args__ = (
        UniqueConstraint("activation_token_hash"),
        CheckConstraint(
            "status IN ('pending', 'under_review', 'approved', 'rejected', 'information_requested', 'activated')",
            name="valid_application_status",
        ),
        CheckConstraint(
            "typical_portions_per_day > 0",
            name="positive_typical_portions",
        ),
        Index("ix_vendor_applications_status_created", "status", "created_at"),
        Index("ix_vendor_applications_email", "applicant_email"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # Applicant information (no password stored here)
    applicant_name: Mapped[str] = mapped_column(String(120), nullable=False)
    applicant_email: Mapped[str] = mapped_column(String(255), nullable=False)
    applicant_phone: Mapped[str] = mapped_column(String(32), nullable=False)
    applicant_role: Mapped[str] = mapped_column(String(80), nullable=False)

    # Business information
    business_name: Mapped[str] = mapped_column(String(160), nullable=False)
    business_type: Mapped[str] = mapped_column(String(40), nullable=False)
    business_description: Mapped[str] = mapped_column(Text, nullable=False)
    website_or_social: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    registration_details: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)

    # Location & service area
    address: Mapped[str] = mapped_column(String(300), nullable=False)
    city: Mapped[str] = mapped_column(String(80), nullable=False)
    area: Mapped[str] = mapped_column(String(80), nullable=False)
    postal_code: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    pickup_location: Mapped[str] = mapped_column(String(300), nullable=False)
    in_target_service_area: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6, asdecimal=True), nullable=True)
    longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6, asdecimal=True), nullable=True)

    # Surplus food details
    surplus_food_types: Mapped[str] = mapped_column(String(300), nullable=False)
    typical_portions_per_day: Mapped[int] = mapped_column(Integer, nullable=False)
    operating_days: Mapped[str] = mapped_column(String(120), nullable=False)
    pickup_hours: Mapped[str] = mapped_column(String(120), nullable=False)
    storage_and_prep_info: Mapped[str] = mapped_column(Text, nullable=False)
    expected_listing_frequency: Mapped[str] = mapped_column(String(80), nullable=False)

    # Additional info & supporting doc
    ngo_affiliation: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    additional_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    supporting_doc_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Review & single-use activation state
    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default=VendorApplicationStatus.PENDING.value,
    )
    admin_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reviewed_by_user_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    activation_token_hash: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    activation_expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    activated_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    activated_user_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    @validates("applicant_email")
    def _normalize_email(self, _key: str, value: str) -> str:
        return value.strip().lower()

    @validates("reviewed_at", "activation_expires_at", "activated_at")
    def _validate_optional_utc(self, _key: str, value: Optional[datetime]) -> Optional[datetime]:
        return ensure_utc(value) if value is not None else None
