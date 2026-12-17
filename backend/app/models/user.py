from __future__ import annotations

from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import CheckConstraint, Index, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from app.models.base import Base, TimestampMixin
from app.models.enums import AccountStatus, SupportedLanguage, UserRole

if TYPE_CHECKING:
    from app.models.audit_log import AuditLog
    from app.models.reservation import Reservation
    from app.models.session import UserSession
    from app.models.vendor import Vendor


class User(TimestampMixin, Base):
    __tablename__ = "users"
    __table_args__ = (
        UniqueConstraint("email"),
        CheckConstraint(
            "role IN ('customer', 'vendor', 'admin')",
            name="valid_role",
        ),
        CheckConstraint(
            "account_status IN ('active', 'suspended')",
            name="valid_account_status",
        ),
        CheckConstraint(
            "preferred_language IN ('en', 'ur')",
            name="valid_preferred_language",
        ),
        CheckConstraint(
            "length(trim(email)) > 3",
            name="non_empty_email",
        ),
        Index("ix_users_role_status", "role", "account_status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=UserRole.CUSTOMER.value,
    )
    account_status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=AccountStatus.ACTIVE.value,
    )
    preferred_language: Mapped[str] = mapped_column(
        String(10),
        nullable=False,
        default=SupportedLanguage.EN.value,
    )
    preferred_area: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)

    # Relationships
    vendor_profile: Mapped[Optional["Vendor"]] = relationship(
        "Vendor",
        back_populates="user",
        uselist=False,
    )
    reservations: Mapped[List["Reservation"]] = relationship(
        "Reservation",
        back_populates="customer",
    )
    audit_logs: Mapped[List["AuditLog"]] = relationship(
        "AuditLog",
        back_populates="actor",
    )
    sessions: Mapped[List["UserSession"]] = relationship(
        "UserSession",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    @validates("email")
    def _normalize_email(self, _key: str, value: str) -> str:
        return value.strip().lower()
