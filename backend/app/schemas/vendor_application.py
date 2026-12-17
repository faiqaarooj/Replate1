from __future__ import annotations

import math
from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.security import normalize_email

ApplicationBusinessType = Literal[
    "restaurant",
    "cafe",
    "bakery",
    "grocery_store",
    "campus_mess",
    "hotel",
    "catering",
    "other",
]


class VendorApplicationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # Applicant
    applicant_name: str = Field(..., min_length=2, max_length=120)
    applicant_email: str = Field(..., max_length=255)
    applicant_phone: str = Field(..., min_length=5, max_length=32)
    applicant_role: str = Field(..., min_length=2, max_length=80)

    # Business
    business_name: str = Field(..., min_length=2, max_length=160)
    business_type: ApplicationBusinessType
    business_description: str = Field(..., min_length=10, max_length=2000)
    website_or_social: Optional[str] = Field(default=None, max_length=300)
    registration_details: Optional[str] = Field(default=None, max_length=200)

    # Location & service area
    address: str = Field(..., min_length=5, max_length=300)
    city: str = Field(..., min_length=2, max_length=80)
    area: str = Field(..., min_length=2, max_length=80)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    pickup_location: str = Field(..., min_length=5, max_length=300)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)

    # Surplus food
    surplus_food_types: str = Field(..., min_length=3, max_length=300)
    typical_portions_per_day: int = Field(..., gt=0, le=10000)
    operating_days: str = Field(..., min_length=3, max_length=120)
    pickup_hours: str = Field(..., min_length=3, max_length=120)
    storage_and_prep_info: str = Field(..., min_length=5, max_length=1500)
    expected_listing_frequency: str = Field(..., min_length=2, max_length=80)

    # Additional
    ngo_affiliation: Optional[str] = Field(default=None, max_length=200)
    additional_comments: Optional[str] = Field(default=None, max_length=1500)

    @field_validator("applicant_email")
    @classmethod
    def _clean_email(cls, value: str) -> str:
        cleaned = normalize_email(value)
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Enter a valid email address.")
        return cleaned


class VendorApplicationPublicResponse(BaseModel):
    id: int
    business_name: str
    status: str
    in_target_service_area: bool
    created_at: datetime


class VendorApplicationStatusLookupResponse(BaseModel):
    id: int
    business_name: str
    area: str
    city: str
    status: str
    in_target_service_area: bool
    admin_notes: Optional[str] = None
    updated_at: datetime


class VendorApplicationAdminItem(BaseModel):
    id: int
    applicant_name: str
    applicant_email: str
    applicant_phone: str
    applicant_role: str
    business_name: str
    business_type: str
    business_description: str
    website_or_social: Optional[str] = None
    registration_details: Optional[str] = None
    address: str
    city: str
    area: str
    postal_code: Optional[str] = None
    pickup_location: str
    in_target_service_area: bool
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    surplus_food_types: str
    typical_portions_per_day: int
    operating_days: str
    pickup_hours: str
    storage_and_prep_info: str
    expected_listing_frequency: str
    ngo_affiliation: Optional[str] = None
    additional_comments: Optional[str] = None
    status: str
    admin_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    activation_expires_at: Optional[datetime] = None
    activated_at: Optional[datetime] = None
    created_at: datetime


class VendorApplicationAdminListResponse(BaseModel):
    items: List[VendorApplicationAdminItem]
    total: int
    page: int
    page_size: int
    pages: int


class AdminApplicationActionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    admin_notes: Optional[str] = Field(default=None, max_length=1000)


class AdminApplicationInvitationResponse(BaseModel):
    application_id: int
    status: str
    activation_token: Optional[str] = None
    activation_path: Optional[str] = None
    activation_expires_at: Optional[datetime] = None


class VendorActivationVerifyResponse(BaseModel):
    application_id: int
    business_name: str
    applicant_name: str
    applicant_email: str
    area: str
    expires_at: datetime


class VendorActivationCompleteRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    token: str = Field(..., min_length=16, max_length=256)
    password: str = Field(..., min_length=8, max_length=128)


def total_pages(total: int, page_size: int) -> int:
    return max(1, math.ceil(total / page_size))
