from __future__ import annotations

from pathlib import Path

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import inspect, text

from app.core.database import build_engine
from app.models import Base
from tests.conftest import make_alembic_config

EXPECTED_TABLES = {
    "users",
    "user_sessions",
    "vendors",
    "categories",
    "listings",
    "reservations",
    "audit_logs",
}


def test_alembic_upgrade_downgrade_and_schema_parity(tmp_path: Path) -> None:
    db_url = f"sqlite:///{tmp_path / 'migration_verify.db'}"
    alembic_cfg = make_alembic_config(db_url)

    # 1. Upgrade to head
    command.upgrade(alembic_cfg, "head")

    engine = build_engine(db_url)
    try:
        inspector = inspect(engine)
        present_tables = set(inspector.get_table_names())
        assert EXPECTED_TABLES.issubset(present_tables)

        # Verify SQLite PRAGMAs (foreign_keys=ON, busy_timeout=5000, journal_mode=wal)
        with engine.connect() as conn:
            fk_enabled = conn.execute(text("PRAGMA foreign_keys;")).scalar()
            busy_timeout = conn.execute(text("PRAGMA busy_timeout;")).scalar()
            journal_mode = conn.execute(text("PRAGMA journal_mode;")).scalar()

            assert fk_enabled == 1
            assert busy_timeout == 5000
            assert str(journal_mode).lower() == "wal"

            # Verify zero schema drift between Alembic migration and Base.metadata
            mc = MigrationContext.configure(conn, opts={"compare_type": True})
            diff = compare_metadata(mc, Base.metadata)
            assert diff == [], f"Unexpected schema drift detected: {diff}"
    finally:
        engine.dispose()

    # 2. Step-downgrade Phase 4 category seed (0003 -> 0002), then Phase 3 sessions (0002 -> 0001)
    command.downgrade(alembic_cfg, "0002_add_user_sessions")
    seeded_engine = build_engine(db_url)
    try:
        with seeded_engine.connect() as conn:
            assert conn.execute(text("SELECT COUNT(*) FROM categories")).scalar() == 0
    finally:
        seeded_engine.dispose()
    command.downgrade(alembic_cfg, "0001_initial_schema")
    engine_step_down = build_engine(db_url)
    try:
        step_tables = set(inspect(engine_step_down).get_table_names())
        assert "user_sessions" not in step_tables
        assert (EXPECTED_TABLES - {"user_sessions"}).issubset(step_tables)
    finally:
        engine_step_down.dispose()

    # 3. Downgrade back to base and confirm all domain tables are dropped
    command.downgrade(alembic_cfg, "base")

    engine_after_down = build_engine(db_url)
    try:
        remaining = set(inspect(engine_after_down).get_table_names())
        assert EXPECTED_TABLES.isdisjoint(remaining)
    finally:
        engine_after_down.dispose()

    # 4. Re-upgrade cleanly to head
    command.upgrade(alembic_cfg, "head")
    engine_reup = build_engine(db_url)
    try:
        restored = set(inspect(engine_reup).get_table_names())
        assert EXPECTED_TABLES.issubset(restored)
        with engine_reup.connect() as conn:
            slugs = {
                row[0]
                for row in conn.execute(text("SELECT slug FROM categories"))
            }
        assert slugs == {"bakery", "meals-rice", "cafe-snacks", "campus-mess"}
    finally:
        engine_reup.dispose()
