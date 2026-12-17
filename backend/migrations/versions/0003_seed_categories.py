"""Seed reference categories used by the Phase 1 frontend filters

Revision ID: 0003_seed_categories
Revises: 0002_add_user_sessions
Create Date: 2026-12-16 14:00:00
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0003_seed_categories"
down_revision: Union[str, None] = "0002_add_user_sessions"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_CATEGORIES = [
    ("Bakery", "bakery"),
    ("Meals & Rice", "meals-rice"),
    ("Café & Snacks", "cafe-snacks"),
    ("Campus & Mess", "campus-mess"),
]


def upgrade() -> None:
    categories = sa.table(
        "categories",
        sa.column("name", sa.String),
        sa.column("slug", sa.String),
        sa.column("is_active", sa.Boolean),
        sa.column("created_at", sa.DateTime(timezone=True)),
        sa.column("updated_at", sa.DateTime(timezone=True)),
    )
    now = datetime.now(timezone.utc)
    op.bulk_insert(
        categories,
        [
            {
                "name": name,
                "slug": slug,
                "is_active": True,
                "created_at": now,
                "updated_at": now,
            }
            for name, slug in _CATEGORIES
        ],
    )


def downgrade() -> None:
    slugs = ", ".join(f"'{slug}'" for _name, slug in _CATEGORIES)
    op.execute(f"DELETE FROM categories WHERE slug IN ({slugs})")
