from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.dependencies import require_approved_vendor, require_customer
from app.models.enums import ReservationStatus
from app.models.user import User
from app.schemas.common import ErrorResponse
from app.schemas.reservation import (
    ReservationCreate,
    ReservationListResponse,
    ReservationResponse,
    ReservationStatusUpdate,
    build_reservation_list_response,
    reservation_to_response,
)
from app.services import reservation_service

customer_router = APIRouter(prefix="/reservations", tags=["Customer Reservations"])
vendor_router = APIRouter(prefix="/vendor/reservations", tags=["Vendor Reservations"])

_AUTH_ERRORS = {
    401: {"model": ErrorResponse},
    403: {"model": ErrorResponse},
    404: {"model": ErrorResponse},
    409: {"model": ErrorResponse},
}


# --------------------------------------------------------------------------- #
# Customer Reservations
# --------------------------------------------------------------------------- #
@customer_router.post(
    "",
    response_model=ReservationResponse,
    status_code=status.HTTP_201_CREATED,
    responses=_AUTH_ERRORS,
    summary="Reserve available portions of an active surplus listing",
)
def create_reservation(
    payload: ReservationCreate,
    user: User = Depends(require_customer),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ReservationResponse:
    reservation = reservation_service.create_reservation(db, user, payload)
    return reservation_to_response(reservation, settings.media_url_path)


@customer_router.get(
    "/me",
    response_model=ReservationListResponse,
    responses=_AUTH_ERRORS,
    summary="List the authenticated customer's reservations",
)
def list_my_reservations(
    status_filter: Optional[ReservationStatus] = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=20, ge=1, le=100),
    user: User = Depends(require_customer),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ReservationListResponse:
    items, total = reservation_service.list_customer_reservations(
        db, user.id, status_filter, page, page_size
    )
    return build_reservation_list_response(
        items, total, page, page_size, settings.media_url_path
    )


@customer_router.get(
    "/{reservation_id}",
    response_model=ReservationResponse,
    responses=_AUTH_ERRORS,
    summary="Get a single reservation belonging to the authenticated customer",
)
def read_my_reservation(
    reservation_id: int,
    user: User = Depends(require_customer),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ReservationResponse:
    reservation = reservation_service.get_customer_reservation(
        db, user.id, reservation_id
    )
    return reservation_to_response(reservation, settings.media_url_path)


@customer_router.post(
    "/{reservation_id}/cancel",
    response_model=ReservationResponse,
    responses=_AUTH_ERRORS,
    summary="Cancel a confirmed reservation and restore listing stock",
)
def cancel_my_reservation(
    reservation_id: int,
    user: User = Depends(require_customer),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ReservationResponse:
    reservation = reservation_service.cancel_customer_reservation(
        db, user.id, reservation_id
    )
    return reservation_to_response(reservation, settings.media_url_path)


# --------------------------------------------------------------------------- #
# Vendor Reservation & Collection Management
# --------------------------------------------------------------------------- #
@vendor_router.get(
    "",
    response_model=ReservationListResponse,
    responses=_AUTH_ERRORS,
    summary="List reservations for the authenticated vendor's listings",
)
def list_vendor_reservations(
    status_filter: Optional[ReservationStatus] = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=20, ge=1, le=100),
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ReservationListResponse:
    items, total = reservation_service.list_vendor_reservations(
        db, user.vendor_profile.id, status_filter, page, page_size
    )
    return build_reservation_list_response(
        items,
        total,
        page,
        page_size,
        settings.media_url_path,
        include_customer=True,
    )


@vendor_router.get(
    "/{reservation_id}",
    response_model=ReservationResponse,
    responses=_AUTH_ERRORS,
    summary="Inspect a single reservation for the vendor's listing",
)
def read_vendor_reservation(
    reservation_id: int,
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ReservationResponse:
    reservation = reservation_service.get_vendor_reservation(
        db, user.vendor_profile.id, reservation_id
    )
    return reservation_to_response(
        reservation, settings.media_url_path, include_customer=True
    )


@vendor_router.patch(
    "/{reservation_id}",
    response_model=ReservationResponse,
    responses=_AUTH_ERRORS,
    summary="Mark a confirmed reservation as collected, cancelled, or no_show",
)
def update_vendor_reservation(
    reservation_id: int,
    payload: ReservationStatusUpdate,
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ReservationResponse:
    reservation = reservation_service.update_vendor_reservation_status(
        db, user.vendor_profile.id, reservation_id, payload.status
    )
    return reservation_to_response(
        reservation, settings.media_url_path, include_customer=True
    )
