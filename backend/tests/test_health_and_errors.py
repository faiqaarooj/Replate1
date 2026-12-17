from __future__ import annotations

from typing import Generator

from fastapi import FastAPI, Query
from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.core.database import get_db
from app.core.exceptions import AppError


def test_health_endpoint_ok(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body == {
        "status": "ok",
        "app": "RePlate",
        "environment": "test",
        "database": "connected",
    }


def test_health_endpoint_db_failure_returns_503_envelope(app_instance: FastAPI) -> None:
    class BrokenSession:
        def execute(self, *_args: object, **_kwargs: object) -> None:
            raise OperationalError("SELECT 1", {}, Exception("sqlite disk failure"))

    def _broken_db() -> Generator[object, None, None]:
        yield BrokenSession()

    app_instance.dependency_overrides[get_db] = _broken_db
    with TestClient(app_instance, raise_server_exceptions=False) as broken_client:
        res = broken_client.get("/api/v1/health")

    assert res.status_code == 503
    payload = res.json()
    assert payload["error"]["code"] == "SERVICE_UNAVAILABLE"
    assert payload["error"]["message"] == "Database connection is unavailable."
    assert "sqlite disk failure" not in res.text


def test_not_found_uses_standardized_error_envelope(client: TestClient) -> None:
    res = client.get("/api/v1/nonexistent-endpoint")
    assert res.status_code == 404
    payload = res.json()
    assert "error" in payload
    assert payload["error"]["code"] == "NOT_FOUND"
    assert isinstance(payload["error"]["message"], str)


def test_validation_app_and_unhandled_errors_never_leak_tracebacks(
    app_instance: FastAPI,
) -> None:
    @app_instance.get("/api/v1/_test/validate")
    def _validate_probe(qty: int = Query(..., gt=0)) -> dict:
        return {"qty": qty}

    @app_instance.get("/api/v1/_test/app-error")
    def _app_error_probe() -> None:
        raise AppError(
            message="Requested quantity exceeds available stock.",
            status_code=409,
            code="INSUFFICIENT_STOCK",
            details={"available": 2},
        )

    @app_instance.get("/api/v1/_test/crash")
    def _crash_probe() -> None:
        raise RuntimeError("sensitive internal secret detail")

    with TestClient(app_instance, raise_server_exceptions=False) as probe_client:
        # 1. 422 Validation Error
        val_res = probe_client.get("/api/v1/_test/validate?qty=0")
        assert val_res.status_code == 422
        val_json = val_res.json()
        assert val_json["error"]["code"] == "VALIDATION_ERROR"
        assert isinstance(val_json["error"]["details"], list)
        assert len(val_json["error"]["details"]) >= 1

        # 2. Domain AppError (409)
        app_res = probe_client.get("/api/v1/_test/app-error")
        assert app_res.status_code == 409
        assert app_res.json() == {
            "error": {
                "code": "INSUFFICIENT_STOCK",
                "message": "Requested quantity exceeds available stock.",
                "details": {"available": 2},
            }
        }

        # 3. Unhandled Exception (500) — must not expose traceback or internal message
        crash_res = probe_client.get("/api/v1/_test/crash")
        assert crash_res.status_code == 500
        assert crash_res.json() == {
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": "An unexpected internal error occurred.",
                "details": None,
            }
        }
        assert "sensitive internal secret detail" not in crash_res.text
        assert "Traceback" not in crash_res.text
