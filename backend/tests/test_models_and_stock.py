from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Tuple

import pytest
from sqlalchemy import Engine, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from app.models import (
    AuditLog,
    BusinessType,
    Category,
    Listing,
    ListingStatus,
    Reservation,
    ReservationStatus,
    User,
    UserRole,
    Vendor,
    VendorApprovalStatus,
)
from app.services.stock_integrity import deduct_listing_stock_atomically


def _seed_vendor_and_category(db: Session) -> Tuple[User, Vendor, Category, User]:
    """Create valid baseline vendor user, approved vendor profile, category, and customer."""
    vendor_user = User(
        full_name="Bilal Ahmed",
        email="bilal@loafandcrumb.pk",
        password_hash="hashed_placeholder_not_plaintext",
        role=UserRole.VENDOR.value,
    )
    customer_user = User(
        full_name="Ayesha Tariq",
        email="ayesha@customer.pk",
        password_hash="hashed_placeholder_not_plaintext",
        role=UserRole.CUSTOMER.value,
        preferred_area="Gulberg",
    )
    category = db.execute(
        select(Category).where(Category.slug == "bakery")
    ).scalar_one()  # seeded by migration 0003

    db.add_all([vendor_user, customer_user])
    db.flush()

    vendor = Vendor(
        user_id=vendor_user.id,
        business_name="Loaf & Crumb Bakery",
        business_type=BusinessType.BAKERY.value,
        phone="+92-300-1112233",
        area="Gulberg",
        address="Main Boulevard, Block K, Gulberg II, Lahore",
        latitude=Decimal("31.520370"),
        longitude=Decimal("74.358749"),
        approval_status=VendorApprovalStatus.APPROVED.value,
    )
    db.add(vendor)
    db.commit()
    return vendor_user, vendor, category, customer_user


def _make_listing(
    vendor_id: int,
    category_id: int,
    *,
    original_price: Decimal = Decimal("1450.00"),
    discounted_price: Decimal = Decimal("650.00"),
    initial_quantity: int = 5,
    available_quantity: int = 5,
    status: str = ListingStatus.ACTIVE.value,
    start_offset_hours: int = -1,
    end_offset_hours: int = 3,
) -> Listing:
    now = datetime.now(timezone.utc)
    return Listing(
        vendor_id=vendor_id,
        category_id=category_id,
        title="Artisan Sourdough & Croissant Evening Box",
        description="One country sourdough loaf plus three butter croissants.",
        original_price=original_price,
        discounted_price=discounted_price,
        currency_code="PKR",
        initial_quantity=initial_quantity,
        available_quantity=available_quantity,
        pickup_start_at=now + timedelta(hours=start_offset_hours),
        pickup_end_at=now + timedelta(hours=end_offset_hours),
        status=status,
    )


def test_unique_constraints_on_user_vendor_and_category(db_session: Session) -> None:
    vendor_user, _vendor, _cat, _cust = _seed_vendor_and_category(db_session)

    # 1. Duplicate normalized email must fail
    dup_email_user = User(
        full_name="Duplicate User",
        email="  BILAL@LOAFANDCRUMB.PK ",
        password_hash="hashed_placeholder",
        role=UserRole.CUSTOMER.value,
    )
    db_session.add(dup_email_user)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    # 2. Second vendor profile for same user_id must fail
    second_vendor = Vendor(
        user_id=vendor_user.id,
        business_name="Second Kitchen",
        business_type=BusinessType.CAFE.value,
        phone="+92-300-0000000",
        area="DHA",
        address="Phase 5, DHA, Lahore",
    )
    db_session.add(second_vendor)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    # 3. Duplicate category slug must fail
    dup_cat = Category(name="Artisan Bakery", slug="bakery", is_active=True)
    db_session.add(dup_cat)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_foreign_key_enforcement_and_restrict_deletes(db_session: Session) -> None:
    vendor_user, vendor, category, _cust = _seed_vendor_and_category(db_session)

    # 1. Orphan vendor referencing non-existent user_id fails
    orphan_vendor = Vendor(
        user_id=999999,
        business_name="Ghost Vendor",
        business_type=BusinessType.RESTAURANT.value,
        phone="+92-300-9999999",
        area="Model Town",
        address="C Block, Model Town, Lahore",
    )
    db_session.add(orphan_vendor)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    # 2. Orphan listing referencing non-existent vendor_id fails
    orphan_listing = _make_listing(vendor_id=999999, category_id=category.id)
    db_session.add(orphan_listing)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    # 3. Deleting a User who owns a Vendor profile is blocked by ON DELETE RESTRICT
    db_session.delete(vendor_user)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()
    assert db_session.get(Vendor, vendor.id) is not None


def test_decimal_precision_pkr_defaults_and_audit_log_metadata(db_session: Session) -> None:
    vendor_user, vendor, category, customer_user = _seed_vendor_and_category(db_session)

    listing = _make_listing(
        vendor_id=vendor.id,
        category_id=category.id,
        original_price=Decimal("1450.75"),
        discounted_price=Decimal("649.50"),
    )
    db_session.add(listing)
    db_session.flush()

    reservation = Reservation(
        customer_id=customer_user.id,
        listing_id=listing.id,
        quantity=2,
        unit_price_at_reservation=listing.discounted_price,
    )
    audit = AuditLog(
        actor_user_id=vendor_user.id,
        action="listing.published",
        entity_type="listing",
        entity_id=str(listing.id),
        metadata_json={"previous_status": "draft", "new_status": "active"},
    )
    db_session.add_all([reservation, audit])
    db_session.commit()

    db_session.expire_all()

    fetched_listing = db_session.get(Listing, listing.id)
    fetched_res = db_session.get(Reservation, reservation.id)
    fetched_audit = db_session.get(AuditLog, audit.id)

    assert fetched_listing is not None
    assert isinstance(fetched_listing.original_price, Decimal)
    assert isinstance(fetched_listing.discounted_price, Decimal)
    assert fetched_listing.original_price == Decimal("1450.75")
    assert fetched_listing.discounted_price == Decimal("649.50")
    assert fetched_listing.currency_code == "PKR"

    assert fetched_res is not None
    assert isinstance(fetched_res.unit_price_at_reservation, Decimal)
    assert fetched_res.unit_price_at_reservation == Decimal("649.50")
    assert fetched_res.currency_code == "PKR"
    assert fetched_res.status == ReservationStatus.CONFIRMED.value

    assert fetched_audit is not None
    assert fetched_audit.metadata_json == {
        "previous_status": "draft",
        "new_status": "active",
    }


@pytest.mark.parametrize(
    "kwargs",
    [
        # Discounted price higher than original price
        {"original_price": Decimal("500.00"), "discounted_price": Decimal("600.00")},
        # Negative discounted price
        {"original_price": Decimal("500.00"), "discounted_price": Decimal("-10.00")},
        # Zero initial quantity
        {"initial_quantity": 0, "available_quantity": 0},
        # Negative available quantity
        {"initial_quantity": 5, "available_quantity": -1},
        # Available quantity greater than initial quantity
        {"initial_quantity": 5, "available_quantity": 6},
        # Invalid pickup window (end before start)
        {"start_offset_hours": 3, "end_offset_hours": 1},
    ],
)
def test_listing_check_constraints_reject_invalid_values(
    db_session: Session, kwargs: dict
) -> None:
    _vu, vendor, category, _cu = _seed_vendor_and_category(db_session)
    bad_listing = _make_listing(vendor_id=vendor.id, category_id=category.id, **kwargs)
    db_session.add(bad_listing)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_atomic_stock_deduction_transitions_and_rollback(db_session: Session) -> None:
    _vu, vendor, category, customer = _seed_vendor_and_category(db_session)
    listing = _make_listing(
        vendor_id=vendor.id,
        category_id=category.id,
        initial_quantity=4,
        available_quantity=4,
    )
    db_session.add(listing)
    db_session.commit()

    # 1. Invalid non-positive request raises ValueError
    with pytest.raises(ValueError):
        deduct_listing_stock_atomically(db_session, listing.id, 0)

    # 2. Request exceeding available stock (5 > 4) is rejected without altering stock
    assert deduct_listing_stock_atomically(db_session, listing.id, 5) is False
    db_session.refresh(listing)
    assert listing.available_quantity == 4
    assert listing.status == ListingStatus.ACTIVE.value

    # 3. Deduct 3 portions alongside inserting a Reservation in one transaction
    assert deduct_listing_stock_atomically(db_session, listing.id, 3) is True
    db_session.add(
        Reservation(
            customer_id=customer.id,
            listing_id=listing.id,
            quantity=3,
            unit_price_at_reservation=listing.discounted_price,
        )
    )
    db_session.commit()
    db_session.refresh(listing)
    assert listing.available_quantity == 1
    assert listing.status == ListingStatus.ACTIVE.value

    # 4. Simulated failure after stock deduction rolls back stock cleanly
    assert deduct_listing_stock_atomically(db_session, listing.id, 1) is True
    db_session.rollback()
    db_session.refresh(listing)
    assert listing.available_quantity == 1
    assert listing.status == ListingStatus.ACTIVE.value

    # 5. Deduct final remaining portion -> status automatically becomes 'sold_out'
    assert deduct_listing_stock_atomically(db_session, listing.id, 1) is True
    db_session.commit()
    db_session.refresh(listing)
    assert listing.available_quantity == 0
    assert listing.status == ListingStatus.SOLD_OUT.value

    # 6. Once sold_out, further deductions are rejected
    assert deduct_listing_stock_atomically(db_session, listing.id, 1) is False


def test_atomic_stock_deduction_rejects_expired_or_paused_listings(
    db_session: Session,
) -> None:
    _vu, vendor, category, _cu = _seed_vendor_and_category(db_session)

    paused = _make_listing(
        vendor_id=vendor.id,
        category_id=category.id,
        status=ListingStatus.PAUSED.value,
    )
    expired_window = _make_listing(
        vendor_id=vendor.id,
        category_id=category.id,
        start_offset_hours=-4,
        end_offset_hours=-1,
    )
    db_session.add_all([paused, expired_window])
    db_session.commit()

    assert deduct_listing_stock_atomically(db_session, paused.id, 1) is False
    assert deduct_listing_stock_atomically(db_session, expired_window.id, 1) is False


def test_concurrent_stock_deduction_never_oversells(migrated_engine: Engine) -> None:
    """
    Simulate 6 concurrent workers racing to reserve 1 portion each from a listing
    that only has 3 portions left. Exactly 3 must succeed and 3 must fail.
    """
    SessionFactory = sessionmaker(
        bind=migrated_engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
        class_=Session,
    )

    with SessionFactory() as setup_db:
        _vu, vendor, category, customer = _seed_vendor_and_category(setup_db)
        listing = _make_listing(
            vendor_id=vendor.id,
            category_id=category.id,
            initial_quantity=3,
            available_quantity=3,
        )
        setup_db.add(listing)
        setup_db.commit()
        listing_id = listing.id
        customer_id = customer.id
        unit_price = listing.discounted_price

    def _attempt_reserve(_worker_idx: int) -> bool:
        with SessionFactory() as worker_db:
            try:
                ok = deduct_listing_stock_atomically(worker_db, listing_id, 1)
                if not ok:
                    worker_db.rollback()
                    return False
                worker_db.add(
                    Reservation(
                        customer_id=customer_id,
                        listing_id=listing_id,
                        quantity=1,
                        unit_price_at_reservation=unit_price,
                    )
                )
                worker_db.commit()
                return True
            except Exception:
                worker_db.rollback()
                return False

    with ThreadPoolExecutor(max_workers=6) as pool:
        outcomes = list(pool.map(_attempt_reserve, range(6)))

    assert outcomes.count(True) == 3
    assert outcomes.count(False) == 3

    with SessionFactory() as verify_db:
        final_listing = verify_db.get(Listing, listing_id)
        assert final_listing is not None
        assert final_listing.available_quantity == 0
        assert final_listing.status == ListingStatus.SOLD_OUT.value

        res_count = (
            verify_db.query(Reservation)
            .filter(Reservation.listing_id == listing_id)
            .count()
        )
        assert res_count == 3
