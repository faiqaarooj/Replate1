from __future__ import annotations

from typing import Any, Optional

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = Field(..., examples=["ok"])
    app: str = Field(..., examples=["RePlate"])
    environment: str = Field(..., examples=["development"])
    database: str = Field(..., examples=["connected"])


class ErrorDetail(BaseModel):
    code: str = Field(..., examples=["VALIDATION_ERROR"])
    message: str = Field(..., examples=["Request validation failed."])
    details: Optional[Any] = Field(default=None)


class ErrorResponse(BaseModel):
    error: ErrorDetail
