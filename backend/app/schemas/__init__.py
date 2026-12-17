"""Pydantic v2 request and response schemas."""

from app.schemas.auth import (
    LoginRequest,
    LogoutResponse,
    RegisterRequest,
    UserResponse,
    VendorRegistrationInput,
    VendorSummaryResponse,
)
from app.schemas.common import ErrorDetail, ErrorResponse, HealthResponse

__all__ = [
    "ErrorDetail",
    "ErrorResponse",
    "HealthResponse",
    "LoginRequest",
    "LogoutResponse",
    "RegisterRequest",
    "UserResponse",
    "VendorRegistrationInput",
    "VendorSummaryResponse",
]
