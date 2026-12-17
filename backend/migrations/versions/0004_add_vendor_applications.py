"""Add vendor_applications table for partnership onboarding and single-use activation

Revision ID: 0004_add_vendor_applications
Revises: 0003_seed_categories
Create Date: 2026-12-17 07:40:00
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0004_add_vendor_applications"
down_revision: Union[str, None] = "0003_seed_categories"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "vendor_applications",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("applicant_name", sa.String(length=120), nullable=False),
        sa.Column("applicant_email", sa.String(length=255), nullable=False),
        sa.Column("applicant_phone", sa.String(length=32), nullable=False),
        sa.Column("applicant_role", sa.String(length=80), nullable=False),
        sa.Column("business_name", sa.String(length=160), nullable=False),
        sa.Column("business_type", sa.String(length=40), nullable=False),
        sa.Column("business_description", sa.Text(), nullable=False),
        sa.Column("website_or_social", sa.String(length=300), nullable=True),
        sa.Column("registration_details", sa.String(length=200), nullable=True),
        sa.Column("address", sa.String(length=300), nullable=False),
        sa.Column("city", sa.String(length=80), nullable=False),
        sa.Column("area", sa.String(length=80), nullable=False),
        sa.Column("postal_code", sa.String(length=20), nullable=True),
        sa.Column("pickup_location", sa.String(length=300), nullable=False),
        sa.Column("in_target_service_area", sa.Boolean(), nullable=False),
        sa.Column("latitude", sa.Numeric(precision=9, scale=6), nullable=True),
        sa.Column("longitude", sa.Numeric(precision=9, scale=6), nullable=True),
        sa.Column("surplus_food_types", sa.String(length=300), nullable=False),
        sa.Column("typical_portions_per_day", sa.Integer(), nullable=False),
        sa.Column("operating_days", sa.String(length=120), nullable=False),
        sa.Column("pickup_hours", sa.String(length=120), nullable=False),
        sa.Column("storage_and_prep_info", sa.Text(), nullable=False),
        sa.Column("expected_listing_frequency", sa.String(length=80), nullable=False),
        sa.Column("ngo_affiliation", sa.String(length=200), nullable=True),
        sa.Column("additional_comments", sa.Text(), nullable=True),
        sa.Column("supporting_doc_path", sa.String(length=500), nullable=True),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("admin_notes", sa.Text(), nullable=True),
        sa.Column("reviewed_by_user_id", sa.Integer(), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("activation_token_hash", sa.String(length=64), nullable=True),
        sa.Column("activation_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("activated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("activated_user_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "status IN ('pending', 'under_review', 'approved', 'rejected', 'information_requested', 'activated')",
            name=op.f("ck_vendor_applications_valid_application_status"),
        ),
        sa.CheckConstraint(
            "typical_portions_per_day > 0",
            name=op.f("ck_vendor_applications_positive_typical_portions"),
        ),
        sa.ForeignKeyConstraint(
            ["activated_user_id"],
            ["users.id"],
            name=op.f("fk_vendor_applications_activated_user_id_users"),
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["reviewed_by_user_id"],
            ["users.id"],
            name=op.f("fk_vendor_applications_reviewed_by_user_id_users"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_vendor_applications")),
        sa.UniqueConstraint(
            "activation_token_hash",
            name=op.f("uq_vendor_applications_activation_token_hash"),
        ),
    )
    op.create_index(
        "ix_vendor_applications_email",
        "vendor_applications",
        ["applicant_email"],
        unique=False,
    )
    op.create_index(
        "ix_vendor_applications_status_created",
        "vendor_applications",
        ["status", "created_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_vendor_applications_status_created", table_name="vendor_applications")
    op.drop_index("ix_vendor_applications_email", table_name="vendor_applications")
    op.drop_table("vendor_applications")
