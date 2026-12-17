from __future__ import annotations

from enum import Enum


class UserRole(str, Enum):
    CUSTOMER = "customer"
    VENDOR = "vendor"
    ADMIN = "admin"


class AccountStatus(str, Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"


class SupportedLanguage(str, Enum):
    EN = "en"
    UR = "ur"


class BusinessType(str, Enum):
    RESTAURANT = "restaurant"
    BAKERY = "bakery"
    CAFE = "cafe"
    MESS = "mess"


class VendorApprovalStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    SUSPENDED = "suspended"


class ListingStatus(str, Enum):
    DRAFT = "draft"
    ACTIVE = "active"
    PAUSED = "paused"
    SOLD_OUT = "sold_out"
    EXPIRED = "expired"
    REMOVED = "removed"


class ReservationStatus(str, Enum):
    CONFIRMED = "confirmed"
    COLLECTED = "collected"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"


class VendorApplicationStatus(str, Enum):
    PENDING = "pending"
    UNDER_REVIEW = "under_review"
    APPROVED = "approved"
    REJECTED = "rejected"
    INFORMATION_REQUESTED = "information_requested"
    ACTIVATED = "activated"
