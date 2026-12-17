from __future__ import annotations

from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models import (
    AccountStatus,
    User,
    UserRole,
    VendorApplication,
    utc_now,
)


def _application_payload(
    *,
    email: str = "partner@bakery.pk",
    business_name: str = "Loaf & Crumb Bakery",
    city: str = "Lahore",
) -> dict:
    return {
        "applicant_name": "Bilal Ahmed",
        "applicant_email": email,
        "applicant_phone": "+92-300-1112233",
        "applicant_role": "Owner",
        "business_name": business_name,
        "business_type": "bakery",
        "business_description": "Artisan sourdough bakery with daily surplus pastries.",
        "address": "Main Boulevard, Block K, Gulberg II",
        "city": city,
        "area": "Gulberg",
        "pickup_location": "Front counter, Main Boulevard, Block K, Gulberg II, Lahore",
        "surplus_food_types": "Sourdough loaves, croissants, savory puffs",
        "typical_portions_per_day": 12,
        "operating_days": "Mon-Sun",
        "pickup_hours": "8:30 PM - 10:00 PM",
        "storage_and_prep_info": "Packed in food-grade kraft boxes at ambient/chilled temp.",
        "expected_listing_frequency": "Daily",
    }


def test_public_vendor_registration_disabled_and_customer_still_works(
    client: TestClient,
) -> None:
    v_res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Blocked Vendor",
            "email": "blocked@bakery.pk",
            "password": "VendorPassword123!",
            "role": "vendor",
        },
    )
    assert v_res.status_code == 403
    assert v_res.json()["error"]["code"] == "PUBLIC_VENDOR_REGISTRATION_DISABLED"

    c_res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Ayesha Customer",
            "email": "ayesha@lahore.pk",
            "password": "CustomerPassword123!",
            "role": "customer",
        },
    )
    assert c_res.status_code == 201
    assert c_res.json()["role"] == "customer"


def test_partner_application_submission_validation_duplicate_and_activation_flow(
    client: TestClient, db_session: Session
) -> None:
    # 1. Invalid submission (missing required fields) -> 422
    bad = client.post("/api/v1/partner-applications", json={"applicant_name": "A"})
    assert bad.status_code == 422

    # 2. Valid submission -> 201, does NOT create User account
    res = client.post("/api/v1/partner-applications", json=_application_payload())
    assert res.status_code == 201
    body = res.json()
    app_id = body["id"]
    assert body["status"] == "pending"
    assert body["in_target_service_area"] is True
    assert (
        db_session.execute(
            select(User).where(User.email == "partner@bakery.pk")
        ).scalar_one_or_none()
        is None
    )

    # 3. Duplicate active application -> 409
    dup = client.post("/api/v1/partner-applications", json=_application_payload())
    assert dup.status_code == 409
    assert dup.json()["error"]["code"] == "DUPLICATE_APPLICATION"

    # 4. Non-admin (customer) cannot access admin application endpoints
    client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Cust",
            "email": "cust@lahore.pk",
            "password": "Password123!",
            "role": "customer",
        },
    )
    assert client.get("/api/v1/admin/applications").status_code == 403
    assert (
        client.post(f"/api/v1/admin/applications/{app_id}/approve", json={}).status_code
        == 403
    )

    # 5. Admin logs in, reviews, and approves -> receives single-use activation token
    admin = User(
        full_name="Admin",
        email="admin@replate.pk",
        password_hash=hash_password("AdminPassword123!"),
        role=UserRole.ADMIN.value,
        account_status=AccountStatus.ACTIVE.value,
    )
    db_session.add(admin)
    db_session.commit()

    client.cookies.clear()
    client.post(
        "/api/v1/auth/login",
        json={"email": "admin@replate.pk", "password": "AdminPassword123!"},
    )
    approve_res = client.post(
        f"/api/v1/admin/applications/{app_id}/approve",
        json={"admin_notes": "Verified bakery details."},
    )
    assert approve_res.status_code == 200
    token = approve_res.json()["activation_token"]
    assert token is not None

    # 6. Verify token & complete activation -> creates User (vendor) + approved Vendor
    client.cookies.clear()
    verify_res = client.get(f"/api/v1/partner-applications/activate/verify?token={token}")
    assert verify_res.status_code == 200
    assert verify_res.json()["business_name"] == "Loaf & Crumb Bakery"

    act_res = client.post(
        "/api/v1/partner-applications/activate",
        json={"token": token, "password": "NewVendorPassword123!"},
    )
    assert act_res.status_code == 201
    act_body = act_res.json()
    assert act_body["role"] == "vendor"
    assert act_body["vendor_profile"]["approval_status"] == "approved"

    # 7. Single-use token cannot be reused
    reuse = client.post(
        "/api/v1/partner-applications/activate",
        json={"token": token, "password": "AnotherPassword123!"},
    )
    assert reuse.status_code == 404


def test_rejected_and_expired_activation_tokens_fail(
    client: TestClient, db_session: Session
) -> None:
    res = client.post(
        "/api/v1/partner-applications",
        json=_application_payload(email="reject@cafe.pk", city="Islamabad"),
    )
    assert res.status_code == 201
    assert res.json()["in_target_service_area"] is False
    app_id = res.json()["id"]

    admin = User(
        full_name="Admin",
        email="admin2@replate.pk",
        password_hash=hash_password("AdminPassword123!"),
        role=UserRole.ADMIN.value,
        account_status=AccountStatus.ACTIVE.value,
    )
    db_session.add(admin)
    db_session.commit()

    client.cookies.clear()
    client.post(
        "/api/v1/auth/login",
        json={"email": "admin2@replate.pk", "password": "AdminPassword123!"},
    )
    rej = client.post(
        f"/api/v1/admin/applications/{app_id}/reject",
        json={"admin_notes": "Outside service area."},
    )
    assert rej.status_code == 200
    assert rej.json()["status"] == "rejected"

    # Cannot generate invitation for rejected application
    assert (
        client.post(f"/api/v1/admin/applications/{app_id}/invitation").status_code
        == 409
    )

    # Expired token test
    res2 = client.post(
        "/api/v1/partner-applications",
        json=_application_payload(email="expire@cafe.pk"),
    )
    app2_id = res2.json()["id"]
    tok2 = client.post(
        f"/api/v1/admin/applications/{app2_id}/approve", json={}
    ).json()["activation_token"]

    row2 = db_session.get(VendorApplication, app2_id)
    assert row2 is not None
    row2.activation_expires_at = utc_now() - timedelta(hours=1)
    db_session.commit()

    assert (
        client.get(
            f"/api/v1/partner-applications/activate/verify?token={tok2}"
        ).status_code
        == 410
    )
