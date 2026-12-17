from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.dependencies import require_admin
from app.models.enums import VendorApplicationStatus
from app.models.user import User
from app.routers.auth import _set_session_cookie
from app.schemas.auth import UserResponse
from app.schemas.common import ErrorResponse
from app.schemas.vendor_application import (
    AdminApplicationActionRequest,
    AdminApplicationInvitationResponse,
    VendorActivationCompleteRequest,
    VendorActivationVerifyResponse,
    VendorApplicationAdminItem,
    VendorApplicationAdminListResponse,
    VendorApplicationCreate,
    VendorApplicationPublicResponse,
    VendorApplicationStatusLookupResponse,
    total_pages,
)
from app.services import vendor_application_service

public_router = APIRouter(
    prefix="/partner-applications",
    tags=["Vendor Partnership Applications"],
)
admin_router = APIRouter(
    prefix="/admin/applications",
    tags=["Admin Vendor Applications"],
)

_ADMIN_ERRORS = {
    401: {"model": ErrorResponse},
    403: {"model": ErrorResponse},
    404: {"model": ErrorResponse},
    409: {"model": ErrorResponse},
}


@public_router.post(
    "",
    response_model=VendorApplicationPublicResponse,
    status_code=status.HTTP_201_CREATED,
    responses={409: {"model": ErrorResponse}, 422: {"model": ErrorResponse}},
    summary="Submit a business partnership application (no account created)",
)
def submit_partner_application(
    payload: VendorApplicationCreate,
    db: Session = Depends(get_db),
) -> VendorApplicationPublicResponse:
    row = vendor_application_service.submit_application(db, payload)
    return VendorApplicationPublicResponse(
        id=row.id,
        business_name=row.business_name,
        status=row.status,
        in_target_service_area=row.in_target_service_area,
        created_at=row.created_at,
    )


@public_router.get(
    "/status",
    response_model=VendorApplicationStatusLookupResponse,
    responses={404: {"model": ErrorResponse}},
    summary="Check partnership application status by application ID and email",
)
def check_application_status(
    application_id: int = Query(..., gt=0),
    email: str = Query(..., min_length=3, max_length=255),
    db: Session = Depends(get_db),
) -> VendorApplicationStatusLookupResponse:
    row = vendor_application_service.lookup_application_status(
        db, application_id, email
    )
    return VendorApplicationStatusLookupResponse(
        id=row.id,
        business_name=row.business_name,
        area=row.area,
        city=row.city,
        status=row.status,
        in_target_service_area=row.in_target_service_area,
        admin_notes=row.admin_notes,
        updated_at=row.updated_at,
    )


@public_router.get(
    "/activate/verify",
    response_model=VendorActivationVerifyResponse,
    responses={404: {"model": ErrorResponse}, 410: {"model": ErrorResponse}},
    summary="Verify a single-use vendor activation token",
)
def verify_activation(
    token: str = Query(..., min_length=16, max_length=256),
    db: Session = Depends(get_db),
) -> VendorActivationVerifyResponse:
    row = vendor_application_service.verify_activation_token(db, token)
    return VendorActivationVerifyResponse(
        application_id=row.id,
        business_name=row.business_name,
        applicant_name=row.applicant_name,
        applicant_email=row.applicant_email,
        area=row.area,
        expires_at=row.activation_expires_at,
    )


@public_router.post(
    "/activate",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        404: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
        410: {"model": ErrorResponse},
    },
    summary="Complete single-use vendor activation and set account password",
)
def complete_activation(
    payload: VendorActivationCompleteRequest,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> UserResponse:
    user, raw_session_token = vendor_application_service.complete_activation(
        db, payload.token, payload.password, settings
    )
    _set_session_cookie(response, raw_session_token, settings)
    return UserResponse.model_validate(user)


# --------------------------------------------------------------------------- #
# Admin Application Review & Activation Invitation Endpoints
# --------------------------------------------------------------------------- #
@admin_router.get(
    "",
    response_model=VendorApplicationAdminListResponse,
    responses=_ADMIN_ERRORS,
)
def list_applications(
    status_filter: Optional[VendorApplicationStatus] = Query(
        default=None, alias="status"
    ),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=20, ge=1, le=100),
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> VendorApplicationAdminListResponse:
    items, total = vendor_application_service.list_admin_applications(
        db, status_filter, page, page_size
    )
    return VendorApplicationAdminListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=total_pages(total, page_size),
    )


@admin_router.get(
    "/{application_id}",
    response_model=VendorApplicationAdminItem,
    responses=_ADMIN_ERRORS,
)
def get_application_detail(
    application_id: int,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> VendorApplicationAdminItem:
    return vendor_application_service.get_admin_application(db, application_id)


@admin_router.post(
    "/{application_id}/review",
    response_model=AdminApplicationInvitationResponse,
    responses=_ADMIN_ERRORS,
)
def mark_under_review(
    application_id: int,
    payload: AdminApplicationActionRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminApplicationInvitationResponse:
    row, _ = vendor_application_service.review_application(
        db,
        admin_user,
        application_id,
        VendorApplicationStatus.UNDER_REVIEW,
        payload.admin_notes,
    )
    return AdminApplicationInvitationResponse(
        application_id=row.id,
        status=row.status,
    )


@admin_router.post(
    "/{application_id}/approve",
    response_model=AdminApplicationInvitationResponse,
    responses=_ADMIN_ERRORS,
)
def approve_application(
    application_id: int,
    payload: AdminApplicationActionRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminApplicationInvitationResponse:
    row, raw_token = vendor_application_service.review_application(
        db,
        admin_user,
        application_id,
        VendorApplicationStatus.APPROVED,
        payload.admin_notes,
    )
    return AdminApplicationInvitationResponse(
        application_id=row.id,
        status=row.status,
        activation_token=raw_token,
        activation_path=f"activate-vendor.html?token={raw_token}",
        activation_expires_at=row.activation_expires_at,
    )


@admin_router.post(
    "/{application_id}/reject",
    response_model=AdminApplicationInvitationResponse,
    responses=_ADMIN_ERRORS,
)
def reject_application(
    application_id: int,
    payload: AdminApplicationActionRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminApplicationInvitationResponse:
    row, _ = vendor_application_service.review_application(
        db,
        admin_user,
        application_id,
        VendorApplicationStatus.REJECTED,
        payload.admin_notes,
    )
    return AdminApplicationInvitationResponse(
        application_id=row.id,
        status=row.status,
    )


@admin_router.post(
    "/{application_id}/request-info",
    response_model=AdminApplicationInvitationResponse,
    responses=_ADMIN_ERRORS,
)
def request_more_info(
    application_id: int,
    payload: AdminApplicationActionRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminApplicationInvitationResponse:
    row, _ = vendor_application_service.review_application(
        db,
        admin_user,
        application_id,
        VendorApplicationStatus.INFORMATION_REQUESTED,
        payload.admin_notes,
    )
    return AdminApplicationInvitationResponse(
        application_id=row.id,
        status=row.status,
    )


@admin_router.post(
    "/{application_id}/invitation",
    response_model=AdminApplicationInvitationResponse,
    responses=_ADMIN_ERRORS,
)
def generate_invitation(
    application_id: int,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminApplicationInvitationResponse:
    row, raw_token = vendor_application_service.regenerate_invitation(
        db, admin_user, application_id
    )
    return AdminApplicationInvitationResponse(
        application_id=row.id,
        status=row.status,
        activation_token=raw_token,
        activation_path=f"activate-vendor.html?token={raw_token}",
        activation_expires_at=row.activation_expires_at,
    )
