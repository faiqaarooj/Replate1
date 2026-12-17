from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.dependencies import require_approved_vendor, require_vendor
from app.models.enums import ListingStatus
from app.models.user import User
from app.schemas.auth import VendorSummaryResponse
from app.schemas.common import ErrorResponse
from app.schemas.listing import (
    CategoryResponse,
    ListingCreate,
    ListingListResponse,
    ListingResponse,
    ListingUpdate,
    VendorLocationResponse,
    VendorLocationUpdate,
    VendorProfileUpdate,
    VendorWorkspaceSummary,
    build_listing_list_response,
    listing_to_response,
)
from app.services import listing_service
from app.services.image_storage import LocalImageStorage

public_router = APIRouter(tags=["Food Discovery"])
vendor_router = APIRouter(prefix="/vendor", tags=["Vendor Listings"])

_VENDOR_ERRORS = {
    401: {"model": ErrorResponse},
    403: {"model": ErrorResponse},
    404: {"model": ErrorResponse},
}


# --------------------------------------------------------------------------- #
# Public discovery (no authentication)
# --------------------------------------------------------------------------- #
@public_router.get("/categories", response_model=List[CategoryResponse])
def list_categories(db: Session = Depends(get_db)) -> List[CategoryResponse]:
    return [
        CategoryResponse.model_validate(item)
        for item in listing_service.list_active_categories(db)
    ]


@public_router.get("/listings", response_model=ListingListResponse)
def browse_listings(
    q: Optional[str] = Query(default=None, max_length=100),
    category: Optional[str] = Query(default=None, max_length=80),
    area: Optional[str] = Query(default=None, max_length=80),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=12, ge=1, le=100),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ListingListResponse:
    items, total = listing_service.search_public_listings(
        db, q, category, area, page, page_size
    )
    return build_listing_list_response(
        items, total, page, page_size, settings.media_url_path
    )


@public_router.get(
    "/listings/{listing_id}",
    response_model=ListingResponse,
    responses={404: {"model": ErrorResponse}},
)
def read_public_listing(
    listing_id: int,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ListingResponse:
    listing = listing_service.get_public_listing(db, listing_id)
    return listing_to_response(listing, settings.media_url_path)


# --------------------------------------------------------------------------- #
# Vendor management (approved vendors only; ownership enforced in the service)
# --------------------------------------------------------------------------- #
@vendor_router.get(
    "/summary",
    response_model=VendorWorkspaceSummary,
    responses=_VENDOR_ERRORS,
)
def read_vendor_summary(
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
) -> VendorWorkspaceSummary:
    return listing_service.get_vendor_workspace_summary(db, user.vendor_profile)


@vendor_router.patch(
    "/profile",
    response_model=VendorSummaryResponse,
    responses=_VENDOR_ERRORS,
)
def update_my_vendor_profile(
    payload: VendorProfileUpdate,
    user: User = Depends(require_vendor),
    db: Session = Depends(get_db),
) -> VendorSummaryResponse:
    updated_vendor = listing_service.update_vendor_profile(
        db, user.vendor_profile, payload
    )
    return VendorSummaryResponse.model_validate(updated_vendor)


@vendor_router.post(
    "/listings",
    response_model=ListingResponse,
    status_code=status.HTTP_201_CREATED,
    responses=_VENDOR_ERRORS,
)
def create_listing(
    payload: ListingCreate,
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ListingResponse:
    listing = listing_service.create_listing(db, user.vendor_profile, payload)
    return listing_to_response(listing, settings.media_url_path)


@vendor_router.get(
    "/listings", response_model=ListingListResponse, responses=_VENDOR_ERRORS
)
def list_my_listings(
    status_filter: Optional[ListingStatus] = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=20, ge=1, le=100),
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ListingListResponse:
    items, total = listing_service.list_vendor_listings(
        db, user.vendor_profile, status_filter, page, page_size
    )
    return build_listing_list_response(
        items, total, page, page_size, settings.media_url_path
    )


@vendor_router.get(
    "/listings/{listing_id}", response_model=ListingResponse, responses=_VENDOR_ERRORS
)
def read_my_listing(
    listing_id: int,
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ListingResponse:
    listing = listing_service.get_owned_listing(db, user.vendor_profile.id, listing_id)
    return listing_to_response(listing, settings.media_url_path)


@vendor_router.patch(
    "/listings/{listing_id}", response_model=ListingResponse, responses=_VENDOR_ERRORS
)
def update_my_listing(
    listing_id: int,
    payload: ListingUpdate,
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ListingResponse:
    listing = listing_service.get_owned_listing(db, user.vendor_profile.id, listing_id)
    updated = listing_service.update_listing(db, listing, payload)
    return listing_to_response(updated, settings.media_url_path)


@vendor_router.post(
    "/listings/{listing_id}/pause",
    response_model=ListingResponse,
    responses=_VENDOR_ERRORS,
)
def pause_my_listing(
    listing_id: int,
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ListingResponse:
    listing = listing_service.get_owned_listing(db, user.vendor_profile.id, listing_id)
    return listing_to_response(
        listing_service.pause_listing(db, listing), settings.media_url_path
    )


@vendor_router.post(
    "/listings/{listing_id}/resume",
    response_model=ListingResponse,
    responses=_VENDOR_ERRORS,
)
def resume_my_listing(
    listing_id: int,
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ListingResponse:
    listing = listing_service.get_owned_listing(db, user.vendor_profile.id, listing_id)
    return listing_to_response(
        listing_service.resume_listing(db, listing), settings.media_url_path
    )


@vendor_router.post(
    "/listings/{listing_id}/unavailable",
    response_model=ListingResponse,
    responses=_VENDOR_ERRORS,
)
def mark_my_listing_unavailable(
    listing_id: int,
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ListingResponse:
    listing = listing_service.get_owned_listing(db, user.vendor_profile.id, listing_id)
    return listing_to_response(
        listing_service.close_listing(db, listing), settings.media_url_path
    )


@vendor_router.post(
    "/listings/{listing_id}/image",
    response_model=ListingResponse,
    responses=_VENDOR_ERRORS,
)
async def upload_listing_image(
    listing_id: int,
    file: UploadFile = File(...),
    user: User = Depends(require_approved_vendor),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ListingResponse:
    # Ownership is verified before any bytes are read or stored.
    listing = listing_service.get_owned_listing(db, user.vendor_profile.id, listing_id)
    data = await file.read(settings.max_image_bytes + 1)
    storage = LocalImageStorage(settings.upload_path)
    updated = listing_service.attach_listing_image(
        db, listing, data, storage, settings.max_image_bytes
    )
    return listing_to_response(updated, settings.media_url_path)


@vendor_router.put(
    "/location", response_model=VendorLocationResponse, responses=_VENDOR_ERRORS
)
def set_my_location(
    payload: VendorLocationUpdate,
    user: User = Depends(require_vendor),
    db: Session = Depends(get_db),
) -> VendorLocationResponse:
    vendor = listing_service.update_vendor_location(
        db, user.vendor_profile, payload.latitude, payload.longitude
    )
    return VendorLocationResponse(
        latitude=float(vendor.latitude) if vendor.latitude is not None else None,
        longitude=float(vendor.longitude) if vendor.longitude is not None else None,
    )
