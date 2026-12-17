from __future__ import annotations

from datetime import datetime
import re
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.security import normalize_email
from app.models.enums import BusinessType, SupportedLanguage

_EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")


def _validate_and_normalize_email(value: str) -> str:
    normalized = normalize_email(value)
    if len(normalized) > 255 or not _EMAIL_REGEX.match(normalized):
        raise ValueError("Enter a valid email address.")
    return normalized


class VendorRegistrationInput(BaseModel):
    """Optional vendor business details supplied during vendor account registration."""

    model_config = ConfigDict(extra="forbid")

    business_name: str = Field(..., min_length=2, max_length=160)
    business_type: BusinessType = Field(default=BusinessType.RESTAURANT)
    description: Optional[str] = Field(default=None, max_length=1000)
    phone: str = Field(..., min_length=5, max_length=32)
    area: str = Field(..., min_length=2, max_length=80)
    address: str = Field(..., min_length=5, max_length=300)

    @field_validator("business_name", "phone", "area", "address")
    @classmethod
    def _strip_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class RegisterRequest(BaseModel):
    """Public registration payload (Customer or Vendor only; Admin is forbidden)."""

    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    role: str = Field(default="customer", max_length=20)
    preferred_language: SupportedLanguage = Field(default=SupportedLanguage.EN)
    preferred_area: Optional[str] = Field(default=None, max_length=80)
    vendor_profile: Optional[VendorRegistrationInput] = Field(default=None)

    @field_validator("full_name")
    @classmethod
    def _clean_full_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("email")
    @classmethod
    def _clean_email(cls, value: str) -> str:
        return _validate_and_normalize_email(value)

    @field_validator("role")
    @classmethod
    def _normalize_role(cls, value: str) -> str:
        return value.strip().lower()


class LoginRequest(BaseModel):
    """Credentials payload for customer, vendor, and admin sign-in."""

    model_config = ConfigDict(extra="forbid")

    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def _clean_email(cls, value: str) -> str:
        return _validate_and_normalize_email(value)


class VendorSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    business_name: str
    business_type: str
    area: str
    address: str
    phone: str
    approval_status: str


class UserResponse(BaseModel):
    """Safe user profile representation — never exposes password_hash."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    role: str
    account_status: str
    preferred_language: str
    preferred_area: Optional[str] = None
    vendor_profile: Optional[VendorSummaryResponse] = None
    created_at: datetime


class LogoutResponse(BaseModel):
    status: str = Field(default="logged_out")
    message: str = Field(default="Signed out successfully.")
