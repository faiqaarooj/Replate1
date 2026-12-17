from __future__ import annotations

from typing import Callable

from fastapi import Depends

from app.core.exceptions import AppError
from app.dependencies.authentication import get_current_user
from app.models.enums import UserRole, VendorApprovalStatus
from app.models.user import User


def require_roles(*allowed_roles: UserRole) -> Callable[[User], User]:
    """
    Server-side role authorization dependency factory.
    Evaluates the persisted User.role from the database — never client-supplied input.
    """
    allowed_values = {role.value for role in allowed_roles}

    def _role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_values:
            raise AppError(
                message="You do not have permission to perform this action.",
                status_code=403,
                code="FORBIDDEN",
            )
        return current_user

    return _role_checker


require_customer = require_roles(UserRole.CUSTOMER)
require_vendor = require_roles(UserRole.VENDOR)
require_admin = require_roles(UserRole.ADMIN)


def require_approved_vendor(
    current_user: User = Depends(require_vendor),
) -> User:
    """
    Ensure the authenticated vendor account has an approved Vendor profile.
    Blocks pending, rejected, or suspended vendor profiles from vendor management endpoints.
    """
    vendor_profile = current_user.vendor_profile
    if (
        vendor_profile is None
        or vendor_profile.approval_status != VendorApprovalStatus.APPROVED.value
    ):
        raise AppError(
            message="Vendor account requires administrator approval before accessing this resource.",
            status_code=403,
            code="VENDOR_NOT_APPROVED",
        )
    return current_user
