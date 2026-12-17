from __future__ import annotations

import math
from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import AccountStatus, ListingStatus, VendorApprovalStatus


class AdminOverviewResponse(BaseModel):
    pending_vendors: int
    approved_vendors: int
    active_listings: int
    total_reservations: int
    total_users: int


class AdminVendorResponse(BaseModel):
    id: int
    user_id: int
    owner_name: str
    owner_email: str
    owner_status: str
    business_name: str
    business_type: str
    phone: str
    area: str
    address: str
    approval_status: str
    rejection_reason: Optional[str] = None
    created_at: datetime


class AdminVendorListResponse(BaseModel):
    items: List[AdminVendorResponse]
    total: int
    page: int
    page_size: int
    pages: int


class AdminVendorModerationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    approval_status: VendorApprovalStatus
    rejection_reason: Optional[str] = Field(default=None, max_length=500)


class AdminUserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    account_status: str
    preferred_area: Optional[str] = None
    created_at: datetime


class AdminUserListResponse(BaseModel):
    items: List[AdminUserResponse]
    total: int
    page: int
    page_size: int
    pages: int


class AdminUserStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    account_status: AccountStatus


class AdminListingItem(BaseModel):
    id: int
    title: str
    vendor_name: str
    area: str
    category_name: str
    discounted_price: Decimal
    currency_code: str
    available_quantity: int
    status: str
    created_at: datetime


class AdminListingListResponse(BaseModel):
    items: List[AdminListingItem]
    total: int
    page: int
    page_size: int
    pages: int


class AdminListingModerationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: ListingStatus


def total_pages(total: int, page_size: int) -> int:
    return max(1, math.ceil(total / page_size))
