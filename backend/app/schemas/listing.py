from __future__ import annotations

import math
from datetime import datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.base import ensure_utc
from app.models.listing import Listing


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str


class ListingVendorPublic(BaseModel):
    """Public vendor info only. Phone, user id and email are never exposed."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    business_name: str
    business_type: str
    area: str
    address: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    @field_validator("latitude", "longitude", mode="before")
    @classmethod
    def _decimal_to_float(cls, value: object) -> Optional[float]:
        if value is None:
            return None
        return float(value)  # type: ignore[arg-type]


class ListingResponse(BaseModel):
    id: int
    title: str
    description: str
    category: CategoryResponse
    image_url: Optional[str] = None
    original_price: Decimal
    discounted_price: Decimal
    currency_code: str
    initial_quantity: int
    available_quantity: int
    pickup_start_at: datetime
    pickup_end_at: datetime
    status: str
    vendor: ListingVendorPublic
    created_at: datetime
    updated_at: datetime


class ListingListResponse(BaseModel):
    items: List[ListingResponse]
    total: int
    page: int
    page_size: int
    pages: int


def listing_to_response(listing: Listing, media_url_path: str) -> ListingResponse:
    image_url = (
        f"{media_url_path.rstrip('/')}/{listing.image_path}"
        if listing.image_path
        else None
    )
    return ListingResponse(
        id=listing.id,
        title=listing.title,
        description=listing.description,
        category=CategoryResponse.model_validate(listing.category),
        image_url=image_url,
        original_price=listing.original_price,
        discounted_price=listing.discounted_price,
        currency_code=listing.currency_code,
        initial_quantity=listing.initial_quantity,
        available_quantity=listing.available_quantity,
        pickup_start_at=ensure_utc(listing.pickup_start_at),
        pickup_end_at=ensure_utc(listing.pickup_end_at),
        status=listing.status,
        vendor=ListingVendorPublic.model_validate(listing.vendor),
        created_at=ensure_utc(listing.created_at),
        updated_at=ensure_utc(listing.updated_at),
    )


def build_listing_list_response(
    listings: List[Listing],
    total: int,
    page: int,
    page_size: int,
    media_url_path: str,
) -> ListingListResponse:
    return ListingListResponse(
        items=[listing_to_response(item, media_url_path) for item in listings],
        total=total,
        page=page,
        page_size=page_size,
        pages=max(1, math.ceil(total / page_size)),
    )


class ListingCreate(BaseModel):
    """Vendor-supplied fields only. vendor_id/status/quantities are server-controlled."""

    model_config = ConfigDict(extra="forbid")

    title: str = Field(..., min_length=2, max_length=160)
    description: str = Field(..., min_length=5, max_length=2000)
    category_id: int = Field(..., gt=0)
    original_price: Decimal = Field(..., ge=0, max_digits=10, decimal_places=2)
    discounted_price: Decimal = Field(..., ge=0, max_digits=10, decimal_places=2)
    currency_code: Literal["PKR"] = "PKR"
    initial_quantity: int = Field(..., gt=0, le=10000)
    pickup_start_at: datetime
    pickup_end_at: datetime
    publish: bool = True

    @field_validator("title", "description")
    @classmethod
    def _strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Value is too short.")
        return cleaned

    @model_validator(mode="after")
    def _validate_prices_and_window(self) -> "ListingCreate":
        self.pickup_start_at = ensure_utc(self.pickup_start_at)
        self.pickup_end_at = ensure_utc(self.pickup_end_at)
        if self.discounted_price > self.original_price:
            raise ValueError("Discounted price cannot exceed the original price.")
        if self.pickup_end_at <= self.pickup_start_at:
            raise ValueError("Pickup end time must be after the pickup start time.")
        return self


class ListingUpdate(BaseModel):
    """Partial update. Cross-field rules are checked against stored values in the service."""

    model_config = ConfigDict(extra="forbid")

    title: Optional[str] = Field(default=None, min_length=2, max_length=160)
    description: Optional[str] = Field(default=None, min_length=5, max_length=2000)
    category_id: Optional[int] = Field(default=None, gt=0)
    original_price: Optional[Decimal] = Field(
        default=None, ge=0, max_digits=10, decimal_places=2
    )
    discounted_price: Optional[Decimal] = Field(
        default=None, ge=0, max_digits=10, decimal_places=2
    )
    initial_quantity: Optional[int] = Field(default=None, gt=0, le=10000)
    available_quantity: Optional[int] = Field(default=None, ge=0, le=10000)
    pickup_start_at: Optional[datetime] = None
    pickup_end_at: Optional[datetime] = None

    @field_validator("title", "description")
    @classmethod
    def _strip_text(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Value is too short.")
        return cleaned

    @field_validator("pickup_start_at", "pickup_end_at")
    @classmethod
    def _normalize_utc(cls, value: Optional[datetime]) -> Optional[datetime]:
        return ensure_utc(value) if value is not None else value

    @model_validator(mode="after")
    def _require_at_least_one_field(self) -> "ListingUpdate":
        if not self.model_fields_set:
            raise ValueError("Provide at least one field to update.")
        return self


class VendorLocationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


class VendorLocationResponse(BaseModel):
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class VendorWorkspaceSummary(BaseModel):
    """Real database-backed counts for the authenticated vendor's listings."""

    total_listings: int
    active_listings: int
    paused_listings: int
    unavailable_or_expired_listings: int
    draft_listings: int
    sold_out_listings: int
    expired_listings: int
    removed_listings: int
    available_portions: int


class VendorProfileUpdate(BaseModel):
    """Permitted pickup location and contact fields for an authenticated vendor."""

    model_config = ConfigDict(extra="forbid")

    business_name: Optional[str] = Field(default=None, min_length=2, max_length=160)
    area: Optional[str] = Field(default=None, min_length=2, max_length=80)
    address: Optional[str] = Field(default=None, min_length=5, max_length=300)
    phone: Optional[str] = Field(default=None, min_length=5, max_length=32)
    description: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("business_name", "area", "address", "phone")
    @classmethod
    def _strip_non_empty(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Field value is too short.")
        return cleaned

    @model_validator(mode="after")
    def _require_one_field(self) -> "VendorProfileUpdate":
        if not self.model_fields_set:
            raise ValueError("Provide at least one vendor profile field to update.")
        return self
