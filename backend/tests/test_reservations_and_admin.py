from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Tuple

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.security import hash_password
from app.models import (
    AccountStatus,
    AuditLog,
    Category,
    Listing,
    ListingStatus,
    Reservation,
    User,
    UserRole,
    VendorApprovalStatus,
)


def _seed_admin_vendor_and_customer(
    client: TestClient, db: Session
) -> Tuple[str, str, str, int]:
    """Create admin, approved vendor (with 1 active listing), and customer; return cookies + listing_id."""
    admin = User(
        full_name="RePlate Admin",
        email="admin@replate.pk",
        password_hash=hash_password("AdminPassword123!"),
        role=UserRole.ADMIN.value,
        account_status=AccountStatus.ACTIVE.value,
    )
    db.add(admin)
    db.commit()

    client.cookies.clear()
    client.post(
        "/api/v1/auth/login",
        json={"email": "admin@replate.pk", "password": "AdminPassword123!"},
    )
    admin_cookie = client.cookies.get("replate_session")
    assert admin_cookie is not None

    # Register vendor
    client.cookies.clear()
    v_res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Bilal Baker",
            "email": "bilal@bakery.pk",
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
    assert v_res.status_code == 201
    vendor_cookie = client.cookies.get("replate_session")
    vendor_id = v_res.json()["vendor_profile"]["id"]

    # Admin approves vendor
    client.cookies.clear()
    client.cookies.set("replate_session", admin_cookie)
    app_res = client.patch(
        f"/api/v1/admin/vendors/{vendor_id}",
        json={"approval_status": "approved"},
    )
    assert app_res.status_code == 200

    # Vendor creates active listing with 4 portions
    bakery_id = db.execute(
        select(Category.id).where(Category.slug == "bakery")
    ).scalar_one()
    now = datetime.now(timezone.utc)
    client.cookies.clear()
    client.cookies.set("replate_session", vendor_cookie)
    l_res = client.post(
        "/api/v1/vendor/listings",
        json={
            "title": "Evening Sourdough Box",
            "description": "One sourdough loaf and two croissants.",
            "category_id": bakery_id,
            "original_price": "1200.00",
            "discounted_price": "550.00",
            "currency_code": "PKR",
            "initial_quantity": 4,
            "pickup_start_at": (now + timedelta(minutes=10)).isoformat(),
            "pickup_end_at": (now + timedelta(hours=3)).isoformat(),
            "publish": True,
        },
    )
    assert l_res.status_code == 201
    listing_id = l_res.json()["id"]

    # Register customer
    client.cookies.clear()
    c_res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Ayesha Customer",
            "email": "ayesha@customer.pk",
            "password": "CustomerPassword123!",
            "role": "customer",
        },
    )
    assert c_res.status_code == 201
    customer_cookie = client.cookies.get("replate_session")
    assert customer_cookie is not None

    return admin_cookie, vendor_cookie, customer_cookie, listing_id


def test_customer_reservation_creation_validation_stock_and_collection(
    client: TestClient, db_session: Session
) -> None:
    _admin_c, vendor_c, customer_c, listing_id = _seed_admin_vendor_and_customer(
        client, db_session
    )

    # 1. Unauthenticated cannot reserve
    client.cookies.clear()
    assert (
        client.post(
            "/api/v1/reservations", json={"listing_id": listing_id, "quantity": 1}
        ).status_code
        == 401
    )

    # 2. Vendor cannot reserve as a customer
    client.cookies.set("replate_session", vendor_c)
    assert (
        client.post(
            "/api/v1/reservations", json={"listing_id": listing_id, "quantity": 1}
        ).status_code
        == 403
    )

    # 3. Customer invalid quantity (0 or > stock)
    client.cookies.clear()
    client.cookies.set("replate_session", customer_c)
    assert (
        client.post(
            "/api/v1/reservations", json={"listing_id": listing_id, "quantity": 0}
        ).status_code
        == 422
    )
    over_stock = client.post(
        "/api/v1/reservations", json={"listing_id": listing_id, "quantity": 5}
    )
    assert over_stock.status_code == 409
    assert over_stock.json()["error"]["code"] == "INSUFFICIENT_STOCK"

    # 4. Customer reserves 2 portions -> stock becomes 2, total_price = 1100.00
    res_create = client.post(
        "/api/v1/reservations", json={"listing_id": listing_id, "quantity": 2}
    )
    assert res_create.status_code == 201
    r_data = res_create.json()
    assert r_data["quantity"] == 2
    assert r_data["unit_price_at_reservation"] == "550.00"
    assert r_data["total_price"] == "1100.00"
    assert r_data["status"] == "confirmed"
    res_id = r_data["id"]

    # 5. Customer views own reservations
    my_list = client.get("/api/v1/reservations/me")
    assert my_list.status_code == 200
    assert my_list.json()["total"] == 1
    assert client.get(f"/api/v1/reservations/{res_id}").status_code == 200

    # 6. Customer cannot mark reservation as collected
    assert (
        client.patch(
            f"/api/v1/vendor/reservations/{res_id}",
            json={"status": "collected"},
        ).status_code
        == 403
    )

    # 7. Vendor views incoming reservation (sees customer info) and marks collected
    client.cookies.clear()
    client.cookies.set("replate_session", vendor_c)
    v_list = client.get("/api/v1/vendor/reservations")
    assert v_list.status_code == 200
    assert v_list.json()["total"] == 1
    assert v_list.json()["items"][0]["customer"]["email"] == "ayesha@customer.pk"

    collect_res = client.patch(
        f"/api/v1/vendor/reservations/{res_id}",
        json={"status": "collected"},
    )
    assert collect_res.status_code == 200
    assert collect_res.json()["status"] == "collected"
    assert collect_res.json()["collected_at"] is not None

    # 8. Duplicate collection is rejected (409 INVALID_STATE_TRANSITION)
    dup_collect = client.patch(
        f"/api/v1/vendor/reservations/{res_id}",
        json={"status": "collected"},
    )
    assert dup_collect.status_code == 409
    assert dup_collect.json()["error"]["code"] == "INVALID_STATE_TRANSITION"

    # 9. Customer cannot cancel an already collected reservation
    client.cookies.clear()
    client.cookies.set("replate_session", customer_c)
    assert client.post(f"/api/v1/reservations/{res_id}/cancel").status_code == 409


def test_reservation_cancellation_restores_stock_and_blocks_expired_or_inactive(
    client: TestClient, db_session: Session
) -> None:
    _admin_c, vendor_c, customer_c, listing_id = _seed_admin_vendor_and_customer(
        client, db_session
    )

    # Reserve all 4 portions -> listing becomes 'sold_out'
    client.cookies.clear()
    client.cookies.set("replate_session", customer_c)
    r_all = client.post(
        "/api/v1/reservations", json={"listing_id": listing_id, "quantity": 4}
    )
    assert r_all.status_code == 201
    res_id = r_all.json()["id"]

    listing_row = db_session.get(Listing, listing_id)
    assert listing_row is not None
    assert listing_row.available_quantity == 0
    assert listing_row.status == ListingStatus.SOLD_OUT.value

    # Cancel -> stock restored to 4 and status restored to active
    cancel_res = client.post(f"/api/v1/reservations/{res_id}/cancel")
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"

    db_session.refresh(listing_row)
    assert listing_row.available_quantity == 4
    assert listing_row.status == ListingStatus.ACTIVE.value

    # Cancelled reservation cannot be collected by vendor
    client.cookies.clear()
    client.cookies.set("replate_session", vendor_c)
    assert (
        client.patch(
            f"/api/v1/vendor/reservations/{res_id}",
            json={"status": "collected"},
        ).status_code
        == 409
    )

    # Paused listing cannot be reserved
    assert (
        client.post(f"/api/v1/vendor/listings/{listing_id}/pause").status_code == 200
    )
    client.cookies.clear()
    client.cookies.set("replate_session", customer_c)
    assert (
        client.post(
            "/api/v1/reservations", json={"listing_id": listing_id, "quantity": 1}
        ).status_code
        == 409
    )

    # Expired listing cannot be reserved
    listing_row.status = ListingStatus.ACTIVE.value
    listing_row.pickup_start_at = datetime.now(timezone.utc) - timedelta(hours=4)
    listing_row.pickup_end_at = datetime.now(timezone.utc) - timedelta(minutes=5)
    db_session.commit()
    exp_res = client.post(
        "/api/v1/reservations", json={"listing_id": listing_id, "quantity": 1}
    )
    assert exp_res.status_code == 409
    assert exp_res.json()["error"]["code"] == "LISTING_EXPIRED"


def test_customer_and_vendor_reservation_isolation(
    client: TestClient, db_session: Session
) -> None:
    _admin_c, _vendor_a_c, customer_a_c, listing_id = _seed_admin_vendor_and_customer(
        client, db_session
    )

    # Customer A reserves 1 portion
    client.cookies.clear()
    client.cookies.set("replate_session", customer_a_c)
    res_a = client.post(
        "/api/v1/reservations", json={"listing_id": listing_id, "quantity": 1}
    ).json()
    res_id = res_a["id"]

    # Customer B cannot read or cancel Customer A's reservation
    client.cookies.clear()
    client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Customer Two",
            "email": "cust2@lahore.pk",
            "password": "CustomerPassword123!",
            "role": "customer",
        },
    )
    assert client.get(f"/api/v1/reservations/{res_id}").status_code == 404
    assert client.post(f"/api/v1/reservations/{res_id}/cancel").status_code == 404

    # Vendor B cannot view or collect Vendor A's reservation
    client.cookies.clear()
    vb = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Other Vendor",
            "email": "vendor2@lahore.pk",
            "password": "VendorPassword123!",
            "role": "vendor",
            "vendor_profile": {
                "business_name": "Other Kitchen",
                "business_type": "restaurant",
                "phone": "+92-300-8889900",
                "area": "DHA",
                "address": "Phase 5, DHA, Lahore",
            },
        },
    )
    vb_id = vb.json()["vendor_profile"]["id"]
    vb_user = db_session.get(User, vb.json()["id"])
    assert vb_user is not None and vb_user.vendor_profile is not None
    vb_user.vendor_profile.approval_status = VendorApprovalStatus.APPROVED.value
    db_session.commit()

    assert client.get("/api/v1/vendor/reservations").json()["total"] == 0
    assert client.get(f"/api/v1/vendor/reservations/{res_id}").status_code == 404
    assert (
        client.patch(
            f"/api/v1/vendor/reservations/{res_id}",
            json={"status": "collected"},
        ).status_code
        == 404
    )
    assert vb_id > 0


def test_admin_vendor_approval_rejection_and_non_admin_blocking(
    client: TestClient, db_session: Session
) -> None:
    admin_c, vendor_c, customer_c, listing_id = _seed_admin_vendor_and_customer(
        client, db_session
    )

    # Non-admins cannot access admin routes
    for bad_cookie in (vendor_c, customer_c):
        client.cookies.clear()
        client.cookies.set("replate_session", bad_cookie)
        assert client.get("/api/v1/admin/overview").status_code == 403
        assert client.get("/api/v1/admin/vendors").status_code == 403
        assert client.get("/api/v1/admin/users").status_code == 403
        assert client.get("/api/v1/admin/listings").status_code == 403

    # Register a new pending vendor
    client.cookies.clear()
    pv = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Pending Owner",
            "email": "pending2@lahore.pk",
            "password": "VendorPassword123!",
            "role": "vendor",
            "vendor_profile": {
                "business_name": "Pending Cafe",
                "business_type": "cafe",
                "phone": "+92-300-5554433",
                "area": "Model Town",
                "address": "Link Road, Model Town, Lahore",
            },
        },
    ).json()
    pv_id = pv["vendor_profile"]["id"]

    # Admin inspects overview, pending vendors, and rejects with reason
    client.cookies.clear()
    client.cookies.set("replate_session", admin_c)
    ov = client.get("/api/v1/admin/overview")
    assert ov.status_code == 200
    assert ov.json()["pending_vendors"] == 1
    assert ov.json()["approved_vendors"] == 1

    rej = client.patch(
        f"/api/v1/admin/vendors/{pv_id}",
        json={
            "approval_status": "rejected",
            "rejection_reason": "Incomplete pickup address.",
        },
    )
    assert rej.status_code == 200
    assert rej.json()["approval_status"] == "rejected"
    assert rej.json()["rejection_reason"] == "Incomplete pickup address."

    # AuditLog recorded both approval & rejection
    audit_count = db_session.query(AuditLog).count()
    assert audit_count >= 2

    # Admin can moderate a listing
    mod_l = client.patch(
        f"/api/v1/admin/listings/{listing_id}",
        json={"status": "removed"},
    )
    assert mod_l.status_code == 200
    assert mod_l.json()["status"] == "removed"
