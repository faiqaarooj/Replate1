"""FastAPI authentication and role-based authorization dependencies."""

from app.dependencies.authentication import (
    get_authenticated_session_and_user,
    get_current_user,
)
from app.dependencies.authorization import (
    require_admin,
    require_approved_vendor,
    require_customer,
    require_roles,
    require_vendor,
)

__all__ = [
    "get_authenticated_session_and_user",
    "get_current_user",
    "require_admin",
    "require_approved_vendor",
    "require_customer",
    "require_roles",
    "require_vendor",
]
