from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies import require_admin
from app.models.enums import ListingStatus, UserRole, VendorApprovalStatus
from app.models.user import User
from app.schemas.admin import (
    AdminListingItem,
    AdminListingListResponse,
    AdminListingModerationRequest,
    AdminOverviewResponse,
    AdminUserListResponse,
    AdminUserResponse,
    AdminUserStatusUpdate,
    AdminVendorListResponse,
    AdminVendorModerationRequest,
    AdminVendorResponse,
    total_pages,
)
from app.schemas.common import ErrorResponse
from app.services import admin_service

router = APIRouter(prefix="/admin", tags=["Admin Moderation"])

_ADMIN_ERRORS = {
    401: {"model": ErrorResponse},
    403: {"model": ErrorResponse},
    404: {"model": ErrorResponse},
}


@router.get(
    "/overview",
    response_model=AdminOverviewResponse,
    responses=_ADMIN_ERRORS,
)
def read_admin_overview(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminOverviewResponse:
    return admin_service.get_admin_overview(db)


@router.get(
    "/vendors",
    response_model=AdminVendorListResponse,
    responses=_ADMIN_ERRORS,
)
def list_admin_vendors(
    status_filter: Optional[VendorApprovalStatus] = Query(
        default=None, alias="status"
    ),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=20, ge=1, le=100),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminVendorListResponse:
    items, total = admin_service.list_vendors(db, status_filter, page, page_size)
    return AdminVendorListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=total_pages(total, page_size),
    )


@router.patch(
    "/vendors/{vendor_id}",
    response_model=AdminVendorResponse,
    responses=_ADMIN_ERRORS,
)
def moderate_admin_vendor(
    vendor_id: int,
    payload: AdminVendorModerationRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminVendorResponse:
    return admin_service.moderate_vendor(db, admin_user, vendor_id, payload)


@router.get(
    "/users",
    response_model=AdminUserListResponse,
    responses=_ADMIN_ERRORS,
)
def list_admin_users(
    role: Optional[UserRole] = Query(default=None),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=20, ge=1, le=100),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminUserListResponse:
    items, total = admin_service.list_users(db, role, page, page_size)
    return AdminUserListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=total_pages(total, page_size),
    )


@router.patch(
    "/users/{user_id}",
    response_model=AdminUserResponse,
    responses=_ADMIN_ERRORS,
)
def update_admin_user_status(
    user_id: int,
    payload: AdminUserStatusUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminUserResponse:
    return admin_service.update_user_status(
        db, admin_user, user_id, payload.account_status
    )


@router.get(
    "/listings",
    response_model=AdminListingListResponse,
    responses=_ADMIN_ERRORS,
)
def list_admin_listings(
    status_filter: Optional[ListingStatus] = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=20, ge=1, le=100),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminListingListResponse:
    items, total = admin_service.list_all_listings(db, status_filter, page, page_size)
    return AdminListingListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=total_pages(total, page_size),
    )


@router.patch(
    "/listings/{listing_id}",
    response_model=AdminListingItem,
    responses=_ADMIN_ERRORS,
)
def moderate_admin_listing(
    listing_id: int,
    payload: AdminListingModerationRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminListingItem:
    return admin_service.moderate_listing(db, admin_user, listing_id, payload.status)
