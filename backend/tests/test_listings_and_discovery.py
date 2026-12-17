from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Dict, Optional, Tuple

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    AccountStatus,
    Category,
    Listing,
    User,
    VendorApprovalStatus,
)
from app.services.stock_integrity import deduct_listing_stock_atomically

# Minimal valid PNG (1x1 pixel) and JPEG header bytes for upload testing
_VALID_PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\nIDATx\x9cc\x00\x01"
    b"\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
)
_VALID_JPEG_BYTES = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
_VALID_WEBP_BYTES = b"RIFF\x18\x00\x00\x00WEBPVP8 \x0c\x00\x00\x00\x00\x00\x00\x00"


def _register_vendor(
    client: TestClient,
    db: Session,
    *,
    email: str,
    business_name: str,
    area: str = "Gulberg",
    business_type: str = "bakery",
    approved: bool = True,
    latitude: Optional[Decimal] = Decimal("31.520370"),
    longitude: Optional[Decimal] = Decimal("74.358749"),
) -> Tuple[int, int, str]:
    """Register a vendor, optionally approve & set coordinates, and return (user_id, vendor_id, cookie)."""
    client.cookies.clear()
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": f"Owner of {business_name}",
            "email": email,
            "password": "VendorPassword123!",
            "role": "vendor",
            "vendor_profile": {
                "business_name": business_name,
                "business_type": business_type,
                "phone": "+92-300-1234567",
                "area": area,
                "address": f"12 Commercial Street, {area}, Lahore",
            },
        },
    )
    assert res.status_code == 201
    cookie = client.cookies.get("replate_session")
    assert cookie is not None

    user_id = res.json()["id"]
    user = db.get(User, user_id)
    assert user is not None and user.vendor_profile is not None
    if approved:
        user.vendor_profile.approval_status = VendorApprovalStatus.APPROVED.value
    user.vendor_profile.latitude = latitude
    user.vendor_profile.longitude = longitude
    db.commit()

    return user_id, user.vendor_profile.id, cookie


def _category_id(db: Session, slug: str = "bakery") -> int:
    cat = db.execute(select(Category).where(Category.slug == slug)).scalar_one()
    return cat.id


def _listing_payload(
    category_id: int,
    *,
    title: str = "Artisan Sourdough & Croissant Box",
    description: str = "Freshly baked sourdough loaf and butter croissants from today.",
    original_price: str = "1450.00",
    discounted_price: str = "650.00",
    initial_quantity: int = 5,
    start_hours: int = 0,
    end_hours: int = 4,
    publish: bool = True,
) -> Dict[str, object]:
    now = datetime.now(timezone.utc)
    return {
        "title": title,
        "description": description,
        "category_id": category_id,
        "original_price": original_price,
        "discounted_price": discounted_price,
        "currency_code": "PKR",
        "initial_quantity": initial_quantity,
        "pickup_start_at": (now + timedelta(hours=start_hours)).isoformat(),
        "pickup_end_at": (now + timedelta(hours=end_hours)).isoformat(),
        "publish": publish,
    }


def test_vendor_authorization_pending_suspended_and_customer_restrictions(
    client: TestClient, db_session: Session
) -> None:
    bakery_id = _category_id(db_session, "bakery")

    # 1. Unauthenticated caller cannot create or list vendor listings
    client.cookies.clear()
    assert (
        client.post("/api/v1/vendor/listings", json=_listing_payload(bakery_id)).status_code
        == 401
    )
    assert client.get("/api/v1/vendor/listings").status_code == 401

    # 2. Customer cannot create or access vendor listings
    cust_res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Ayesha Customer",
            "email": "ayesha@customer.pk",
            "password": "CustomerPassword123!",
            "role": "customer",
        },
    )
    assert cust_res.status_code == 201
    assert (
        client.post("/api/v1/vendor/listings", json=_listing_payload(bakery_id)).status_code
        == 403
    )
    assert client.get("/api/v1/vendor/listings").status_code == 403

    # 3. Pending vendor cannot create or manage listings
    ven_user_id, _ven_id, _cookie = _register_vendor(
        client,
        db_session,
        email="pending@bakery.pk",
        business_name="Pending Bakery",
        approved=False,
    )
    pending_create = client.post(
        "/api/v1/vendor/listings", json=_listing_payload(bakery_id)
    )
    assert pending_create.status_code == 403
    assert pending_create.json()["error"]["code"] == "VENDOR_NOT_APPROVED"

    # 4. Rejected and vendor-suspended approval statuses also block listing creation
    ven_user = db_session.get(User, ven_user_id)
    assert ven_user is not None and ven_user.vendor_profile is not None
    for blocked_status in (
        VendorApprovalStatus.REJECTED.value,
        VendorApprovalStatus.SUSPENDED.value,
    ):
        ven_user.vendor_profile.approval_status = blocked_status
        db_session.commit()
        res = client.post("/api/v1/vendor/listings", json=_listing_payload(bakery_id))
        assert res.status_code == 403
        assert res.json()["error"]["code"] == "VENDOR_NOT_APPROVED"

    # 5. Approved vendor whose User.account_status is suspended cannot manage listings
    ven_user.vendor_profile.approval_status = VendorApprovalStatus.APPROVED.value
    db_session.commit()
    ok_res = client.post("/api/v1/vendor/listings", json=_listing_payload(bakery_id))
    assert ok_res.status_code == 201
    created_id = ok_res.json()["id"]

    ven_user.account_status = AccountStatus.SUSPENDED.value
    db_session.commit()
    assert client.get("/api/v1/vendor/listings").status_code == 403
    assert client.patch(
        f"/api/v1/vendor/listings/{created_id}", json={"title": "Blocked Edit"}
    ).status_code == 403

    # Suspended vendor's active listing must ALSO disappear from public discovery
    client.cookies.clear()
    pub_res = client.get("/api/v1/listings")
    assert pub_res.status_code == 200
    assert pub_res.json()["total"] == 0


def test_vendor_ownership_isolation_and_lifecycle_transitions(
    client: TestClient, db_session: Session
) -> None:
    bakery_id = _category_id(db_session, "bakery")

    _u1, _v1, cookie_a = _register_vendor(
        client,
        db_session,
        email="vendorA@lahore.pk",
        business_name="Vendor A Bakery",
        area="Gulberg",
    )
    _u2, v2_id, cookie_b = _register_vendor(
        client,
        db_session,
        email="vendorB@lahore.pk",
        business_name="Vendor B Café",
        area="DHA",
    )

    # Vendor A creates a listing; attempting to pass vendor_id in payload is rejected (422)
    client.cookies.clear()
    client.cookies.set("replate_session", cookie_a)
    spoof_payload = _listing_payload(bakery_id)
    spoof_payload["vendor_id"] = v2_id
    assert client.post("/api/v1/vendor/listings", json=spoof_payload).status_code == 422

    create_res = client.post(
        "/api/v1/vendor/listings", json=_listing_payload(bakery_id)
    )
    assert create_res.status_code == 201
    listing_a = create_res.json()
    listing_id = listing_a["id"]
    assert listing_a["status"] == "active"
    assert listing_a["available_quantity"] == 5
    assert listing_a["vendor"]["business_name"] == "Vendor A Bakery"
    assert "phone" not in listing_a["vendor"]

    # Vendor B cannot view, update, pause, resume, close, or upload image to Vendor A's listing
    client.cookies.clear()
    client.cookies.set("replate_session", cookie_b)
    assert client.get(f"/api/v1/vendor/listings/{listing_id}").status_code == 404
    assert (
        client.patch(
            f"/api/v1/vendor/listings/{listing_id}", json={"title": "Hijacked"}
        ).status_code
        == 404
    )
    assert client.post(f"/api/v1/vendor/listings/{listing_id}/pause").status_code == 404
    assert (
        client.post(f"/api/v1/vendor/listings/{listing_id}/unavailable").status_code
        == 404
    )
    assert (
        client.post(
            f"/api/v1/vendor/listings/{listing_id}/image",
            files={"file": ("food.png", _VALID_PNG_BYTES, "image/png")},
        ).status_code
        == 404
    )

    # Switch back to Vendor A -> Update, Pause, Resume, and Mark Unavailable
    client.cookies.clear()
    client.cookies.set("replate_session", cookie_a)

    patch_res = client.patch(
        f"/api/v1/vendor/listings/{listing_id}",
        json={
            "title": "Updated Sourdough Evening Box",
            "discounted_price": "590.00",
            "initial_quantity": 7,
        },
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["title"] == "Updated Sourdough Evening Box"
    assert patch_res.json()["discounted_price"] == "590.00"
    assert patch_res.json()["available_quantity"] == 7

    # Pause -> disappears from public discovery
    pause_res = client.post(f"/api/v1/vendor/listings/{listing_id}/pause")
    assert pause_res.status_code == 200
    assert pause_res.json()["status"] == "paused"
    assert client.get(f"/api/v1/listings/{listing_id}").status_code == 404

    # Resume -> reappears in public discovery
    resume_res = client.post(f"/api/v1/vendor/listings/{listing_id}/resume")
    assert resume_res.status_code == 200
    assert resume_res.json()["status"] == "active"
    assert client.get(f"/api/v1/listings/{listing_id}").status_code == 200

    # Mark unavailable -> transitions to 'removed', hidden from public discovery, no longer editable
    close_res = client.post(f"/api/v1/vendor/listings/{listing_id}/unavailable")
    assert close_res.status_code == 200
    assert close_res.json()["status"] == "removed"
    assert client.get(f"/api/v1/listings/{listing_id}").status_code == 404
    assert (
        client.patch(
            f"/api/v1/vendor/listings/{listing_id}", json={"title": "Cannot Edit"}
        ).status_code
        == 409
    )


def test_validation_rules_for_prices_quantities_and_pickup_windows(
    client: TestClient, db_session: Session
) -> None:
    bakery_id = _category_id(db_session, "bakery")
    _u, _v, cookie = _register_vendor(
        client,
        db_session,
        email="validvendor@lahore.pk",
        business_name="Validation Kitchen",
    )
    client.cookies.clear()
    client.cookies.set("replate_session", cookie)

    # 1. Discounted > Original
    assert (
        client.post(
            "/api/v1/vendor/listings",
            json=_listing_payload(
                bakery_id, original_price="500.00", discounted_price="600.00"
            ),
        ).status_code
        == 422
    )

    # 2. Negative price & zero quantity
    assert (
        client.post(
            "/api/v1/vendor/listings",
            json=_listing_payload(bakery_id, discounted_price="-50.00"),
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/vendor/listings",
            json=_listing_payload(bakery_id, initial_quantity=0),
        ).status_code
        == 422
    )

    # 3. End before start & pickup window already in the past
    assert (
        client.post(
            "/api/v1/vendor/listings",
            json=_listing_payload(bakery_id, start_hours=3, end_hours=1),
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/vendor/listings",
            json=_listing_payload(bakery_id, start_hours=-4, end_hours=-1),
        ).status_code
        == 422
    )

    # 4. Create valid listing with 4 portions, deduct 3, then try lowering initial_quantity to 2 (<3 reserved)
    ok = client.post(
        "/api/v1/vendor/listings",
        json=_listing_payload(bakery_id, initial_quantity=4),
    )
    assert ok.status_code == 201
    lid = ok.json()["id"]

    assert deduct_listing_stock_atomically(db_session, lid, 3) is True
    db_session.commit()

    too_low = client.patch(
        f"/api/v1/vendor/listings/{lid}", json={"initial_quantity": 2}
    )
    assert too_low.status_code == 409
    assert too_low.json()["error"]["code"] == "INVALID_QUANTITY"


def test_public_discovery_search_filters_pagination_and_missing_coordinates(
    client: TestClient, db_session: Session
) -> None:
    bakery_id = _category_id(db_session, "bakery")
    meals_id = _category_id(db_session, "meals-rice")
    cafe_id = _category_id(db_session, "cafe-snacks")

    # Vendor 1 in Gulberg WITH real coordinates
    _u1, _v1, cookie_gulberg = _register_vendor(
        client,
        db_session,
        email="gulberg@replate.pk",
        business_name="Loaf & Crumb Bakery",
        area="Gulberg",
        latitude=Decimal("31.520370"),
        longitude=Decimal("74.358749"),
    )
    # Vendor 2 in Johar Town WITHOUT coordinates (None)
    _u2, _v2, cookie_johar = _register_vendor(
        client,
        db_session,
        email="johar@replate.pk",
        business_name="Dastarkhwan Kitchen",
        area="Johar Town",
        business_type="restaurant",
        latitude=None,
        longitude=None,
    )

    client.cookies.clear()
    client.cookies.set("replate_session", cookie_gulberg)
    # Active bakery listing
    client.post(
        "/api/v1/vendor/listings",
        json=_listing_payload(
            bakery_id,
            title="Artisan Sourdough Loaf",
            description="Crusty country sourdough baked fresh.",
            end_hours=2,
        ),
    )
    # Active cafe listing
    client.post(
        "/api/v1/vendor/listings",
        json=_listing_payload(
            cafe_id,
            title="Cold Brew & Panini",
            description="Smoked chicken pesto panini with cold brew.",
            end_hours=3,
        ),
    )
    # Draft listing (must NOT appear publicly)
    client.post(
        "/api/v1/vendor/listings",
        json=_listing_payload(
            bakery_id,
            title="Unpublished Draft Box",
            publish=False,
        ),
    )

    client.cookies.clear()
    client.cookies.set("replate_session", cookie_johar)
    # Active biryani listing without coordinates
    biryani_res = client.post(
        "/api/v1/vendor/listings",
        json=_listing_payload(
            meals_id,
            title="Chicken Dum Biryani Pack",
            description="Spiced basmati biryani with mint raita.",
            end_hours=4,
        ),
    )
    assert biryani_res.status_code == 201
    biryani_id = biryani_res.json()["id"]

    # Also force an expired listing in DB to ensure public discovery auto-excludes & expires it
    expired_res = client.post(
        "/api/v1/vendor/listings",
        json=_listing_payload(meals_id, title="Soon To Expire Pulao", end_hours=1),
    )
    exp_id = expired_res.json()["id"]
    exp_row = db_session.get(Listing, exp_id)
    assert exp_row is not None
    exp_row.pickup_start_at = datetime.now(timezone.utc) - timedelta(hours=5)
    exp_row.pickup_end_at = datetime.now(timezone.utc) - timedelta(minutes=10)
    db_session.commit()

    # Browse anonymously (clear cookies)
    client.cookies.clear()

    cats = client.get("/api/v1/categories")
    assert cats.status_code == 200
    assert len(cats.json()) == 4

    all_res = client.get("/api/v1/listings")
    assert all_res.status_code == 200
    body = all_res.json()
    assert body["total"] == 3  # excludes draft & expired
    titles = [item["title"] for item in body["items"]]
    assert "Unpublished Draft Box" not in titles
    assert "Soon To Expire Pulao" not in titles

    # Missing coordinates stay null (never invented!)
    biryani_detail = client.get(f"/api/v1/listings/{biryani_id}").json()
    assert biryani_detail["vendor"]["latitude"] is None
    assert biryani_detail["vendor"]["longitude"] is None

    # Search by description keyword ("mint raita")
    q_res = client.get("/api/v1/listings?q=raita")
    assert q_res.status_code == 200
    assert q_res.json()["total"] == 1
    assert q_res.json()["items"][0]["id"] == biryani_id

    # Filter by category slug ("bakery")
    cat_res = client.get("/api/v1/listings?category=bakery")
    assert cat_res.status_code == 200
    assert cat_res.json()["total"] == 1
    assert cat_res.json()["items"][0]["title"] == "Artisan Sourdough Loaf"

    # Filter by area (case-insensitive "gulberg")
    area_res = client.get("/api/v1/listings?area=gulberg")
    assert area_res.status_code == 200
    assert area_res.json()["total"] == 2

    # Pagination (page_size=2 -> page 1 has 2 items, page 2 has 1 item, pages=2)
    p1 = client.get("/api/v1/listings?page=1&page_size=2").json()
    p2 = client.get("/api/v1/listings?page=2&page_size=2").json()
    assert p1["total"] == 3
    assert p1["pages"] == 2
    assert len(p1["items"]) == 2
    assert len(p2["items"]) == 1

    # Vendor updates location via PUT /api/v1/vendor/location -> reflected on listing
    client.cookies.set("replate_session", cookie_johar)
    loc_res = client.put(
        "/api/v1/vendor/location",
        json={"latitude": 31.4697, "longitude": 74.2728},
    )
    assert loc_res.status_code == 200
    client.cookies.clear()
    updated_detail = client.get(f"/api/v1/listings/{biryani_id}").json()
    assert updated_detail["vendor"]["latitude"] == 31.4697
    assert updated_detail["vendor"]["longitude"] == 74.2728


def test_image_upload_validation_safe_filenames_and_serving(
    client: TestClient, db_session: Session
) -> None:
    bakery_id = _category_id(db_session, "bakery")
    _u, _v, cookie = _register_vendor(
        client,
        db_session,
        email="media@bakery.pk",
        business_name="Media Test Bakery",
    )
    client.cookies.clear()
    client.cookies.set("replate_session", cookie)

    created = client.post(
        "/api/v1/vendor/listings", json=_listing_payload(bakery_id)
    )
    listing_id = created.json()["id"]

    # 1. Empty upload rejected (422)
    empty_res = client.post(
        f"/api/v1/vendor/listings/{listing_id}/image",
        files={"file": ("empty.png", b"", "image/png")},
    )
    assert empty_res.status_code == 422
    assert empty_res.json()["error"]["code"] == "EMPTY_IMAGE"

    # 2. Disguised script/SVG with .png extension rejected by magic-byte check (415)
    spoof_res = client.post(
        f"/api/v1/vendor/listings/{listing_id}/image",
        files={"file": ("../../evil.png", b"<script>alert(1)</script>", "image/png")},
    )
    assert spoof_res.status_code == 415
    assert spoof_res.json()["error"]["code"] == "UNSUPPORTED_IMAGE_TYPE"

    # 3. Oversized file (> 2048 bytes configured in test fixture) rejected (413)
    huge_png = _VALID_PNG_BYTES + (b"\x00" * 2500)
    big_res = client.post(
        f"/api/v1/vendor/listings/{listing_id}/image",
        files={"file": ("huge.png", huge_png, "image/png")},
    )
    assert big_res.status_code == 413
    assert big_res.json()["error"]["code"] == "IMAGE_TOO_LARGE"

    # 4. Valid PNG with path-traversal client filename gets safe server UUID filename
    ok_png = client.post(
        f"/api/v1/vendor/listings/{listing_id}/image",
        files={"file": ("../../traversal/loaf.png", _VALID_PNG_BYTES, "image/png")},
    )
    assert ok_png.status_code == 200
    first_url = ok_png.json()["image_url"]
    assert first_url is not None
    assert first_url.startswith("/media/")
    assert ".." not in first_url
    assert "loaf" not in first_url
    assert first_url.endswith(".png")

    # Image is publicly retrievable via mounted /media route
    served = client.get(first_url)
    assert served.status_code == 200
    assert served.content == _VALID_PNG_BYTES

    # 5. Re-uploading a JPEG replaces the image and deletes the previous file
    ok_jpg = client.post(
        f"/api/v1/vendor/listings/{listing_id}/image",
        files={"file": ("photo.jpg", _VALID_JPEG_BYTES, "image/jpeg")},
    )
    assert ok_jpg.status_code == 200
    second_url = ok_jpg.json()["image_url"]
    assert second_url != first_url and second_url.endswith(".jpg")
    assert client.get(first_url).status_code == 404
    assert client.get(second_url).status_code == 200

    # 6. WebP also supported
    ok_webp = client.post(
        f"/api/v1/vendor/listings/{listing_id}/image",
        files={"file": ("photo.webp", _VALID_WEBP_BYTES, "image/webp")},
    )
    assert ok_webp.status_code == 200
    assert ok_webp.json()["image_url"].endswith(".webp")


def test_vendor_workspace_summary_profile_pickup_update_and_partial_edit(
    client: TestClient, db_session: Session
) -> None:
    bakery_id = _category_id(db_session, "bakery")
    _u, _v, cookie = _register_vendor(
        client,
        db_session,
        email="workspace@bakery.pk",
        business_name="Workspace Bakery",
        area="Gulberg",
    )
    client.cookies.clear()
    client.cookies.set("replate_session", cookie)

    # Initial summary is all zeros
    s0 = client.get("/api/v1/vendor/summary")
    assert s0.status_code == 200
    assert s0.json()["total_listings"] == 0

    # Create 3 listings: keep 1 active, pause 1, mark 1 unavailable
    l1 = client.post(
        "/api/v1/vendor/listings",
        json=_listing_payload(bakery_id, title="Box One", initial_quantity=6),
    ).json()
    l2 = client.post(
        "/api/v1/vendor/listings",
        json=_listing_payload(bakery_id, title="Box Two", initial_quantity=4),
    ).json()
    l3 = client.post(
        "/api/v1/vendor/listings",
        json=_listing_payload(bakery_id, title="Box Three", initial_quantity=2),
    ).json()

    assert client.post(f"/api/v1/vendor/listings/{l2['id']}/pause").status_code == 200
    assert (
        client.post(f"/api/v1/vendor/listings/{l3['id']}/unavailable").status_code
        == 200
    )

    summary = client.get("/api/v1/vendor/summary").json()
    assert summary["total_listings"] == 3
    assert summary["active_listings"] == 1
    assert summary["paused_listings"] == 1
    assert summary["unavailable_or_expired_listings"] == 1
    assert summary["removed_listings"] == 1
    assert summary["available_portions"] == 6

    # Partial edit of available_quantity ONLY must NOT overwrite title, description, or prices
    partial = client.patch(
        f"/api/v1/vendor/listings/{l1['id']}",
        json={"available_quantity": 4},
    )
    assert partial.status_code == 200
    p_body = partial.json()
    assert p_body["title"] == "Box One"
    assert p_body["original_price"] == "1450.00"
    assert p_body["discounted_price"] == "650.00"
    assert p_body["available_quantity"] == 4

    # Updating vendor pickup area & address updates associated listing vendor info cleanly
    prof = client.patch(
        "/api/v1/vendor/profile",
        json={
            "area": "Model Town",
            "address": "Link Road C-Block Market, Model Town, Lahore",
        },
    )
    assert prof.status_code == 200
    assert prof.json()["area"] == "Model Town"

    refreshed = client.get(f"/api/v1/vendor/listings/{l1['id']}").json()
    assert refreshed["vendor"]["area"] == "Model Town"
    assert (
        refreshed["vendor"]["address"]
        == "Link Road C-Block Market, Model Town, Lahore"
    )
