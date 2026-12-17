from __future__ import annotations

from pathlib import Path
from typing import Generator

from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import BACKEND_DIR, Settings
from app.core.database import build_engine, get_db
from app.main import create_app


def make_alembic_config(database_url: str) -> Config:
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    cfg.set_main_option("sqlalchemy.url", database_url)
    return cfg


@pytest.fixture()
def sqlite_db_url(tmp_path: Path) -> str:
    db_file = tmp_path / "test_replate.db"
    return f"sqlite:///{db_file}"


@pytest.fixture()
def migrated_engine(sqlite_db_url: str) -> Generator[Engine, None, None]:
    """Run real Alembic migrations against an isolated SQLite file per test."""
    alembic_cfg = make_alembic_config(sqlite_db_url)
    command.upgrade(alembic_cfg, "head")

    test_engine = build_engine(sqlite_db_url)
    try:
        yield test_engine
    finally:
        test_engine.dispose()


@pytest.fixture()
def db_session(migrated_engine: Engine) -> Generator[Session, None, None]:
    TestingSessionLocal = sessionmaker(
        bind=migrated_engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
        class_=Session,
    )
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def app_instance(
    sqlite_db_url: str, db_session: Session, tmp_path: Path
) -> FastAPI:
    test_settings = Settings(
        APP_NAME="RePlate",
        APP_ENV="test",
        API_V1_PREFIX="/api/v1",
        DATABASE_URL=sqlite_db_url,
        UPLOAD_DIR=str(tmp_path / "uploads"),
        MAX_IMAGE_BYTES=2048,
    )
    application = create_app(settings_override=test_settings)

    def _override_get_db() -> Generator[Session, None, None]:
        yield db_session

    application.dependency_overrides[get_db] = _override_get_db
    return application


@pytest.fixture()
def client(app_instance: FastAPI) -> Generator[TestClient, None, None]:
    with TestClient(app_instance, raise_server_exceptions=False) as test_client:
        yield test_client
