"""Initial RePlate baseline relational schema

Revision ID: 0001_initial_schema
Revises: None
Create Date: 2026-12-16 13:15:00
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. users
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=20), nullable=False),
        sa.Column("account_status", sa.String(length=20), nullable=False),
        sa.Column("preferred_language", sa.String(length=10), nullable=False),
        sa.Column("preferred_area", sa.String(length=80), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "account_status IN ('active', 'suspended')",
            name=op.f("ck_users_valid_account_status"),
        ),
        sa.CheckConstraint(
            "length(trim(email)) > 3",
            name=op.f("ck_users_non_empty_email"),
        ),
        sa.CheckConstraint(
            "preferred_language IN ('en', 'ur')",
            name=op.f("ck_users_valid_preferred_language"),
        ),
        sa.CheckConstraint(
            "role IN ('customer', 'vendor', 'admin')",
            name=op.f("ck_users_valid_role"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_users")),
        sa.UniqueConstraint("email", name=op.f("uq_users_email")),
    )
    op.create_index("ix_users_role_status", "users", ["role", "account_status"], unique=False)

    # 2. categories
    op.create_table(
        "categories",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("slug", sa.String(length=80), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_categories")),
        sa.UniqueConstraint("name", name=op.f("uq_categories_name")),
        sa.UniqueConstraint("slug", name=op.f("uq_categories_slug")),
    )
    op.create_index("ix_categories_is_active", "categories", ["is_active"], unique=False)

    # 3. vendors
    op.create_table(
        "vendors",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("business_name", sa.String(length=160), nullable=False),
        sa.Column("business_type", sa.String(length=30), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("phone", sa.String(length=32), nullable=False),
        sa.Column("area", sa.String(length=80), nullable=False),
        sa.Column("address", sa.String(length=300), nullable=False),
        sa.Column("latitude", sa.Numeric(precision=9, scale=6), nullable=True),
        sa.Column("longitude", sa.Numeric(precision=9, scale=6), nullable=True),
        sa.Column("approval_status", sa.String(length=20), nullable=False),
        sa.Column("rejection_reason", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "approval_status IN ('pending', 'approved', 'rejected', 'suspended')",
            name=op.f("ck_vendors_valid_approval_status"),
        ),
        sa.CheckConstraint(
            "business_type IN ('restaurant', 'bakery', 'cafe', 'mess')",
            name=op.f("ck_vendors_valid_business_type"),
        ),
        sa.CheckConstraint(
            "latitude IS NULL OR (latitude >= -90 AND latitude <= 90)",
            name=op.f("ck_vendors_valid_latitude"),
        ),
        sa.CheckConstraint(
            "longitude IS NULL OR (longitude >= -180 AND longitude <= 180)",
            name=op.f("ck_vendors_valid_longitude"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_vendors_user_id_users"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_vendors")),
        sa.UniqueConstraint("user_id", name=op.f("uq_vendors_user_id")),
    )
    op.create_index("ix_vendors_approval_status", "vendors", ["approval_status"], unique=False)
    op.create_index("ix_vendors_area", "vendors", ["area"], unique=False)

    # 4. listings
    op.create_table(
        "listings",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("vendor_id", sa.Integer(), nullable=False),
        sa.Column("category_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("image_path", sa.String(length=500), nullable=True),
        sa.Column("original_price", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("discounted_price", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("currency_code", sa.String(length=3), nullable=False),
        sa.Column("initial_quantity", sa.Integer(), nullable=False),
        sa.Column("available_quantity", sa.Integer(), nullable=False),
        sa.Column("pickup_start_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("pickup_end_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "available_quantity >= 0 AND available_quantity <= initial_quantity",
            name=op.f("ck_listings_valid_available_quantity"),
        ),
        sa.CheckConstraint(
            "discounted_price <= original_price",
            name=op.f("ck_listings_discounted_le_original"),
        ),
        sa.CheckConstraint(
            "discounted_price >= 0",
            name=op.f("ck_listings_non_negative_discounted_price"),
        ),
        sa.CheckConstraint(
            "initial_quantity > 0",
            name=op.f("ck_listings_positive_initial_quantity"),
        ),
        sa.CheckConstraint(
            "length(currency_code) = 3",
            name=op.f("ck_listings_currency_code_iso3"),
        ),
        sa.CheckConstraint(
            "original_price >= 0",
            name=op.f("ck_listings_non_negative_original_price"),
        ),
        sa.CheckConstraint(
            "pickup_end_at > pickup_start_at",
            name=op.f("ck_listings_valid_pickup_window"),
        ),
        sa.CheckConstraint(
            "status IN ('draft', 'active', 'paused', 'sold_out', 'expired', 'removed')",
            name=op.f("ck_listings_valid_listing_status"),
        ),
        sa.ForeignKeyConstraint(
            ["category_id"],
            ["categories.id"],
            name=op.f("fk_listings_category_id_categories"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["vendor_id"],
            ["vendors.id"],
            name=op.f("fk_listings_vendor_id_vendors"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_listings")),
    )
    op.create_index(
        "ix_listings_discovery",
        "listings",
        ["status", "pickup_end_at", "category_id"],
        unique=False,
    )
    op.create_index("ix_listings_vendor_id", "listings", ["vendor_id"], unique=False)

    # 5. reservations
    op.create_table(
        "reservations",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("customer_id", sa.Integer(), nullable=False),
        sa.Column("listing_id", sa.Integer(), nullable=False),
        sa.Column("quantity", sa.Integer(), nullable=False),
        sa.Column("unit_price_at_reservation", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("currency_code", sa.String(length=3), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("collected_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cancelled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "length(currency_code) = 3",
            name=op.f("ck_reservations_reservation_currency_iso3"),
        ),
        sa.CheckConstraint(
            "quantity > 0",
            name=op.f("ck_reservations_positive_reservation_quantity"),
        ),
        sa.CheckConstraint(
            "status IN ('confirmed', 'collected', 'cancelled', 'no_show')",
            name=op.f("ck_reservations_valid_reservation_status"),
        ),
        sa.CheckConstraint(
            "unit_price_at_reservation >= 0",
            name=op.f("ck_reservations_non_negative_unit_price"),
        ),
        sa.ForeignKeyConstraint(
            ["customer_id"],
            ["users.id"],
            name=op.f("fk_reservations_customer_id_users"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["listing_id"],
            ["listings.id"],
            name=op.f("fk_reservations_listing_id_listings"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_reservations")),
    )
    op.create_index(
        "ix_reservations_customer_status",
        "reservations",
        ["customer_id", "status"],
        unique=False,
    )
    op.create_index(
        "ix_reservations_listing_status",
        "reservations",
        ["listing_id", "status"],
        unique=False,
    )

    # 6. audit_logs
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("actor_user_id", sa.Integer(), nullable=True),
        sa.Column("action", sa.String(length=100), nullable=False),
        sa.Column("entity_type", sa.String(length=60), nullable=False),
        sa.Column("entity_id", sa.String(length=64), nullable=False),
        sa.Column("metadata", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["actor_user_id"],
            ["users.id"],
            name=op.f("fk_audit_logs_actor_user_id_users"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_audit_logs")),
    )
    op.create_index(
        "ix_audit_logs_actor",
        "audit_logs",
        ["actor_user_id", "created_at"],
        unique=False,
    )
    op.create_index(
        "ix_audit_logs_entity",
        "audit_logs",
        ["entity_type", "entity_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_audit_logs_entity", table_name="audit_logs")
    op.drop_index("ix_audit_logs_actor", table_name="audit_logs")
    op.drop_table("audit_logs")

    op.drop_index("ix_reservations_listing_status", table_name="reservations")
    op.drop_index("ix_reservations_customer_status", table_name="reservations")
    op.drop_table("reservations")

    op.drop_index("ix_listings_vendor_id", table_name="listings")
    op.drop_index("ix_listings_discovery", table_name="listings")
    op.drop_table("listings")

    op.drop_index("ix_vendors_area", table_name="vendors")
    op.drop_index("ix_vendors_approval_status", table_name="vendors")
    op.drop_table("vendors")

    op.drop_index("ix_categories_is_active", table_name="categories")
    op.drop_table("categories")

    op.drop_index("ix_users_role_status", table_name="users")
    op.drop_table("users")
