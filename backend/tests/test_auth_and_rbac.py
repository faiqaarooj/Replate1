from __future__ import annotations

from datetime import timedelta

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from pydantic import ValidationError
import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import hash_password, hash_session_token, unsign_cookie_token
from app.dependencies import (
    require_admin,
    require_approved_vendor,
    require_customer,
    require_vendor,
)
from app.models import (
    AccountStatus,
    User,
    UserRole,
    UserSession,
    VendorApprovalStatus,
    utc_now,
)


def _mount_rbac_probe_routes(app: FastAPI) -> None:
    """Attach minimal role-protected test probes without building Phase 4–7 endpoints."""

    @app.get("/api/v1/_probe/customer-only")
    def _customer_probe(user: User = Depends(require_customer)) -> dict:
        return {"ok": True, "user_id": user.id, "role": user.role}

    @app.get("/api/v1/_probe/vendor-any")
    def _vendor_probe(user: User = Depends(require_vendor)) -> dict:
        return {"ok": True, "user_id": user.id, "role": user.role}

    @app.get("/api/v1/_probe/vendor-approved")
    def _approved_vendor_probe(user: User = Depends(require_approved_vendor)) -> dict:
        return {"ok": True, "user_id": user.id, "role": user.role}

    @app.get("/api/v1/_probe/admin-only")
    def _admin_probe(
        role: str = "customer",  # Untrusted frontend query param must be ignored
        user: User = Depends(require_admin),
    ) -> dict:
        return {"ok": True, "user_id": user.id, "server_role": user.role, "ignored_param": role}


def test_customer_registration_password_hashing_cookie_and_me(
    client: TestClient, db_session: Session
) -> None:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "  Ayesha Tariq  ",
            "email": "  Ayesha.Tariq@Example.PK ",
            "password": "StrongPassword123!",
            "role": "customer",
            "preferred_area": "Gulberg",
        },
    )
    assert res.status_code == 201
    data = res.json()

    # Normalized email, safe response without password/password_hash
    assert data["full_name"] == "Ayesha Tariq"
    assert data["email"] == "ayesha.tariq@example.pk"
    assert data["role"] == "customer"
    assert data["account_status"] == "active"
    assert data["preferred_area"] == "Gulberg"
    assert data["vendor_profile"] is None
    assert "password" not in data
    assert "password_hash" not in data

    # Verify HTTP-only signed session cookie attributes & TTL parity with DB
    set_cookie_header = res.headers.get("set-cookie", "")
    assert "replate_session=" in set_cookie_header
    assert "HttpOnly" in set_cookie_header
    assert "SameSite=lax" in set_cookie_header
    assert "Max-Age=86400" in set_cookie_header

    # Verify Argon2id password hash in DB (never plaintext)
    db_user = db_session.execute(
        select(User).where(User.email == "ayesha.tariq@example.pk")
    ).scalar_one()
    assert db_user.password_hash != "StrongPassword123!"
    assert db_user.password_hash.startswith("$argon2id$")

    # Verify raw session token is NOT stored in plaintext in user_sessions & TTL matches cookie
    signed_cookie = client.cookies.get("replate_session")
    assert signed_cookie is not None
    session_row = db_session.execute(
        select(UserSession).where(UserSession.user_id == db_user.id)
    ).scalar_one()
    assert session_row.token_hash != signed_cookie
    assert int((session_row.expires_at - session_row.created_at).total_seconds()) == 86400

    # Session persists across requests to GET /api/v1/auth/me
    me_res = client.get("/api/v1/auth/me")
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "ayesha.tariq@example.pk"


def test_duplicate_email_rejected_case_insensitively(client: TestClient) -> None:
    first = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Usman Ali",
            "email": "usman@lahore.pk",
            "password": "StrongPassword123!",
            "role": "customer",
        },
    )
    assert first.status_code == 201

    duplicate = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Usman Duplicate",
            "email": "  USMAN@LAHORE.PK ",
            "password": "AnotherPassword123!",
            "role": "vendor",
        },
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "EMAIL_ALREADY_EXISTS"


def test_public_admin_registration_is_strictly_forbidden(
    client: TestClient, db_session: Session
) -> None:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Malicious Caller",
            "email": "attacker@example.com",
            "password": "StrongPassword123!",
            "role": "admin",
        },
    )
    assert res.status_code == 403
    assert res.json()["error"]["code"] == "FORBIDDEN_ROLE"

    admin_count = (
        db_session.query(User).filter(User.role == UserRole.ADMIN.value).count()
    )
    assert admin_count == 0


def test_vendor_registration_creates_pending_vendor_profile(
    client: TestClient,
) -> None:
    # 1. Rich vendor registration with business details
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Bilal Ahmed",
            "email": "bilal@loafandcrumb.pk",
            "password": "VendorPassword123!",
            "role": "vendor",
            "vendor_profile": {
                "business_name": "Loaf & Crumb Bakery",
                "business_type": "bakery",
                "phone": "+92-300-1112233",
                "area": "Gulberg",
                "address": "Main Boulevard, Block K, Gulberg II, Lahore",
            },
        },
    )
    assert res.status_code == 201
    body = res.json()
    assert body["role"] == "vendor"
    assert body["vendor_profile"] is not None
    assert body["vendor_profile"]["business_name"] == "Loaf & Crumb Bakery"
    assert body["vendor_profile"]["approval_status"] == "pending"

    # 2. Attempting to spoof approval_status="approved" during registration is rejected
    spoof_res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Spoof Vendor",
            "email": "spoof@bakery.pk",
            "password": "VendorPassword123!",
            "role": "vendor",
            "vendor_profile": {
                "business_name": "Spoof Bakery",
                "business_type": "bakery",
                "phone": "+92-300-9998877",
                "area": "DHA",
                "address": "Phase 5, DHA, Lahore",
                "approval_status": "approved",
            },
        },
    )
    assert spoof_res.status_code == 422
    assert spoof_res.json()["error"]["code"] == "VALIDATION_ERROR"

    # 3. Minimal 4-field vendor registration (matching Phase 1 register.html) also creates pending Vendor
    client.cookies.clear()
    minimal_res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Hina Khan",
            "email": "hina@cafelahore.pk",
            "password": "VendorPassword123!",
            "role": "vendor",
        },
    )
    assert minimal_res.status_code == 201
    min_body = minimal_res.json()
    assert min_body["role"] == "vendor"
    assert min_body["vendor_profile"] is not None
    assert min_body["vendor_profile"]["approval_status"] == "pending"


def test_login_success_failure_no_user_enumeration_and_logout_invalidation(
    client: TestClient, db_session: Session
) -> None:
    # Register customer then clear cookie
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Zain Raza",
            "email": "zain@lahore.pk",
            "password": "CorrectPassword123!",
            "role": "customer",
        },
    )
    assert reg.status_code == 201
    client.cookies.clear()

    # Unauthenticated /me returns 401; /logout still succeeds and sends cookie-clear header
    assert client.get("/api/v1/auth/me").status_code == 401
    unauth_logout = client.post("/api/v1/auth/logout")
    assert unauth_logout.status_code == 200
    assert "Max-Age=0" in unauth_logout.headers.get("set-cookie", "")

    # Wrong password vs non-existent email return identical 401 error message/code
    wrong_pw = client.post(
        "/api/v1/auth/login",
        json={"email": "zain@lahore.pk", "password": "WrongPassword999!"},
    )
    unknown_email = client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@lahore.pk", "password": "WrongPassword999!"},
    )
    assert wrong_pw.status_code == 401
    assert unknown_email.status_code == 401
    assert wrong_pw.json() == unknown_email.json()
    assert wrong_pw.json()["error"]["code"] == "INVALID_CREDENTIALS"
    assert wrong_pw.json()["error"]["message"] == "Invalid email or password."

    # Valid login with uppercase email succeeds
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "  ZAIN@LAHORE.PK ", "password": "CorrectPassword123!"},
    )
    assert login_res.status_code == 200
    assert "password_hash" not in login_res.json()
    captured_cookie = client.cookies.get("replate_session")
    assert captured_cookie is not None

    # Tampered cookie is rejected
    client.cookies.clear()
    client.cookies.set("replate_session", f"{captured_cookie}tampered")
    assert client.get("/api/v1/auth/me").status_code == 401

    # Restore valid cookie -> /me works
    client.cookies.clear()
    client.cookies.set("replate_session", captured_cookie)
    assert client.get("/api/v1/auth/me").status_code == 200

    # Logout revokes server-side session AND clears cookie
    logout_res = client.post("/api/v1/auth/logout")
    assert logout_res.status_code == 200
    assert logout_res.json()["status"] == "logged_out"

    # Replaying the captured pre-logout cookie MUST fail with 401
    client.cookies.clear()
    client.cookies.set("replate_session", captured_cookie)
    replay_res = client.get("/api/v1/auth/me")
    assert replay_res.status_code == 401
    client.cookies.clear()

    # Verify session expiration enforcement
    relogin = client.post(
        "/api/v1/auth/login",
        json={"email": "zain@lahore.pk", "password": "CorrectPassword123!"},
    )
    assert relogin.status_code == 200
    active_cookie = client.cookies.get("replate_session")
    assert active_cookie is not None
    raw_token = unsign_cookie_token(
        active_cookie, client.app.state.settings.secret_key  # type: ignore[attr-defined]
    )
    assert raw_token is not None
    session_row = db_session.execute(
        select(UserSession).where(
            UserSession.token_hash == hash_session_token(raw_token)
        )
    ).scalar_one()
    session_row.expires_at = utc_now() - timedelta(minutes=5)
    db_session.commit()

    assert client.get("/api/v1/auth/me").status_code == 401

    # Logout with an already-expired cookie STILL clears the browser cookie AND marks revoked_at
    expired_logout = client.post("/api/v1/auth/logout")
    assert expired_logout.status_code == 200
    assert "Max-Age=0" in expired_logout.headers.get("set-cookie", "")
    db_session.refresh(session_row)
    assert session_row.revoked_at is not None

    # Non-ASCII signature must not raise TypeError in compare_digest (httpx can't send it,
    # but a raw HTTP client could), so verify the unsign helper directly.
    assert unsign_cookie_token("tok.sig\u00e9", "k" * 32) is None
    assert unsign_cookie_token("tok.", "k" * 32) is None
    assert unsign_cookie_token("nodot", "k" * 32) is None

    # Malformed ASCII cookie: /me -> 401, logout still clears the cookie
    client.cookies.clear()
    client.cookies.set("replate_session", "tok.badsig")
    assert client.get("/api/v1/auth/me").status_code == 401
    invalid_logout = client.post("/api/v1/auth/logout")
    assert invalid_logout.status_code == 200
    assert "Max-Age=0" in invalid_logout.headers.get("set-cookie", "")
    client.cookies.clear()


def test_production_secret_key_and_cookie_security_guards() -> None:
    # Default/missing/placeholder/short SECRET_KEY must be rejected outside dev/test
    for bad_secret in (
        "",
        "dev-only-replate-local-signing-key-change-in-env",
        "replace-with-secure-random-secret-in-local-env",
        "changeme",
        "short-secret-under-32-chars",
    ):
        with pytest.raises(ValidationError):
            Settings(APP_ENV="production", SECRET_KEY=bad_secret)

    with pytest.raises(ValidationError):
        Settings(APP_ENV="staging", SECRET_KEY="too-short")

    # Non-positive session TTL is rejected
    with pytest.raises(ValidationError):
        Settings(APP_ENV="development", ACCESS_TOKEN_EXPIRE_MINUTES=0)

    # SameSite=None without Secure cookie is rejected
    with pytest.raises(ValidationError):
        Settings(APP_ENV="development", SESSION_COOKIE_SAMESITE="none")

    # Strong production secret succeeds and enforces Secure=True
    prod_settings = Settings(
        APP_ENV="production",
        SECRET_KEY="s" * 48,
    )
    assert prod_settings.session_cookie_secure is True


def test_rbac_admin_login_and_vendor_approval_enforcement(
    app_instance: FastAPI, client: TestClient, db_session: Session
) -> None:
    _mount_rbac_probe_routes(app_instance)

    # Provision controlled Admin directly in DB (never via public register)
    admin_user = User(
        full_name="Platform Administrator",
        email="admin@replate.pk",
        password_hash=hash_password("AdminSecurePass123!"),
        role=UserRole.ADMIN.value,
        account_status=AccountStatus.ACTIVE.value,
    )
    db_session.add(admin_user)
    db_session.commit()

    # 1. Customer access matrix
    client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Customer One",
            "email": "cust1@lahore.pk",
            "password": "CustomerPass123!",
            "role": "customer",
        },
    )
    assert client.get("/api/v1/_probe/customer-only").status_code == 200
    assert client.get("/api/v1/_probe/vendor-any").status_code == 403
    assert client.get("/api/v1/_probe/vendor-approved").status_code == 403
    # Passing ?role=admin from frontend cannot escalate customer privileges
    assert client.get("/api/v1/_probe/admin-only?role=admin").status_code == 403
    client.cookies.clear()

    # 2. Pending Vendor access matrix -> blocked on approved-vendor & admin endpoints
    ven_reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Vendor One",
            "email": "ven1@lahore.pk",
            "password": "VendorPass123!",
            "role": "vendor",
        },
    )
    assert ven_reg.status_code == 201
    vendor_user_id = ven_reg.json()["id"]

    assert client.get("/api/v1/_probe/vendor-any").status_code == 200
    unapproved_res = client.get("/api/v1/_probe/vendor-approved")
    assert unapproved_res.status_code == 403
    assert unapproved_res.json()["error"]["code"] == "VENDOR_NOT_APPROVED"
    assert client.get("/api/v1/_probe/admin-only?role=admin").status_code == 403
    assert client.get("/api/v1/_probe/customer-only").status_code == 403

    # Approve vendor in DB -> require_approved_vendor now succeeds
    vendor_user = db_session.get(User, vendor_user_id)
    assert vendor_user is not None and vendor_user.vendor_profile is not None
    vendor_user.vendor_profile.approval_status = VendorApprovalStatus.APPROVED.value
    db_session.commit()

    assert client.get("/api/v1/_probe/vendor-approved").status_code == 200
    client.cookies.clear()

    # 3. Provisioned Admin login & access matrix
    admin_login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@replate.pk", "password": "AdminSecurePass123!"},
    )
    assert admin_login.status_code == 200
    assert admin_login.json()["role"] == "admin"
    assert client.get("/api/v1/_probe/admin-only").status_code == 200
    assert client.get("/api/v1/_probe/customer-only").status_code == 403
    assert client.get("/api/v1/_probe/vendor-any").status_code == 403


def test_suspended_account_blocked_on_active_session_and_login(
    app_instance: FastAPI, client: TestClient, db_session: Session
) -> None:
    _mount_rbac_probe_routes(app_instance)

    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Suspended Test User",
            "email": "suspendme@lahore.pk",
            "password": "ValidPassword123!",
            "role": "customer",
        },
    )
    assert reg.status_code == 201
    user_id = reg.json()["id"]
    assert client.get("/api/v1/auth/me").status_code == 200

    # Suspend user mid-session -> active session immediately blocked with 403
    user = db_session.get(User, user_id)
    assert user is not None
    user.account_status = AccountStatus.SUSPENDED.value
    db_session.commit()

    me_blocked = client.get("/api/v1/auth/me")
    assert me_blocked.status_code == 403
    assert me_blocked.json()["error"]["code"] == "ACCOUNT_SUSPENDED"
    assert client.get("/api/v1/_probe/customer-only").status_code == 403

    # Suspended user with wrong password still gets 401 (no status leak without password)
    client.cookies.clear()
    wrong_pw = client.post(
        "/api/v1/auth/login",
        json={"email": "suspendme@lahore.pk", "password": "WrongPassword!"},
    )
    assert wrong_pw.status_code == 401

    # Suspended user with valid password cannot authenticate -> 403 ACCOUNT_SUSPENDED
    login_blocked = client.post(
        "/api/v1/auth/login",
        json={"email": "suspendme@lahore.pk", "password": "ValidPassword123!"},
    )
    assert login_blocked.status_code == 403
    assert login_blocked.json()["error"]["code"] == "ACCOUNT_SUSPENDED"
