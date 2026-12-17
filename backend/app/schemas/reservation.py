from __future__ import annotations

import math
from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.base import ensure_utc
from app.models.enums import ReservationStatus
from app.models.reservation import Reservation


class ReservationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    listing_id: int = Field(..., gt=0)
    quantity: int = Field(..., gt=0, le=50)


class ReservationStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: ReservationStatus


class ReservationListingSummary(BaseModel):
    id: int
    title: str
    image_url: Optional[str] = None
    category_name: str
    pickup_start_at: datetime
    pickup_end_at: datetime
    vendor_name: str
    area: str
    address: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class ReservationCustomerSummary(BaseModel):
    id: int
    full_name: str
    email: str


class ReservationResponse(BaseModel):
    id: int
    quantity: int
    unit_price_at_reservation: Decimal
    total_price: Decimal
    currency_code: str
    status: str
    collected_at: Optional[datetime] = None
    cancelled_at: Optional[datetime] = None
    created_at: datetime
    listing: ReservationListingSummary
    customer: Optional[ReservationCustomerSummary] = None


class ReservationListResponse(BaseModel):
    items: List[ReservationResponse]
    total: int
    page: int
    page_size: int
    pages: int


def reservation_to_response(
    reservation: Reservation,
    media_url_path: str,
    *,
    include_customer: bool = False,
) -> ReservationResponse:
    listing = reservation.listing
    vendor = listing.vendor
    image_url = (
        f"{media_url_path.rstrip('/')}/{listing.image_path}"
        if listing.image_path
        else None
    )
    total_price = (
        reservation.unit_price_at_reservation * Decimal(reservation.quantity)
    ).quantize(Decimal("0.01"))

    customer_summary = (
        ReservationCustomerSummary(
            id=reservation.customer.id,
            full_name=reservation.customer.full_name,
            email=reservation.customer.email,
        )
        if include_customer and reservation.customer is not None
        else None
    )

    return ReservationResponse(
        id=reservation.id,
        quantity=reservation.quantity,
        unit_price_at_reservation=reservation.unit_price_at_reservation,
        total_price=total_price,
        currency_code=reservation.currency_code,
        status=reservation.status,
        collected_at=(
            ensure_utc(reservation.collected_at)
            if reservation.collected_at is not None
            else None
        ),
        cancelled_at=(
            ensure_utc(reservation.cancelled_at)
            if reservation.cancelled_at is not None
            else None
        ),
        created_at=ensure_utc(reservation.created_at),
        listing=ReservationListingSummary(
            id=listing.id,
            title=listing.title,
            image_url=image_url,
            category_name=listing.category.name,
            pickup_start_at=ensure_utc(listing.pickup_start_at),
            pickup_end_at=ensure_utc(listing.pickup_end_at),
            vendor_name=vendor.business_name,
            area=vendor.area,
            address=vendor.address,
            latitude=float(vendor.latitude) if vendor.latitude is not None else None,
            longitude=float(vendor.longitude) if vendor.longitude is not None else None,
        ),
        customer=customer_summary,
    )


def build_reservation_list_response(
    reservations: List[Reservation],
    total: int,
    page: int,
    page_size: int,
    media_url_path: str,
    *,
    include_customer: bool = False,
) -> ReservationListResponse:
    return ReservationListResponse(
        items=[
            reservation_to_response(
                item, media_url_path, include_customer=include_customer
            )
            for item in reservations
        ],
        total=total,
        page=page,
        page_size=page_size,
        pages=max(1, math.ceil(total / page_size)),
    )
