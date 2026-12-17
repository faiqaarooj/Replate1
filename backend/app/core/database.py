from __future__ import annotations

from typing import Any, Dict, Generator

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


def _is_sqlite_url(database_url: str) -> bool:
    return database_url.strip().lower().startswith("sqlite")


def build_engine(database_url: str, echo: bool = False) -> Engine:
    """
    Create a SQLAlchemy 2.x Engine compatible with both SQLite (local/tests)
    and PostgreSQL (production).

    For SQLite:
    - Enforces PRAGMA foreign_keys = ON on every connection
    - Sets PRAGMA busy_timeout = 5000 ms to handle brief concurrent write contention
    - Enables PRAGMA journal_mode = WAL on file-backed SQLite databases
    """
    engine_kwargs: Dict[str, Any] = {"echo": echo}

    if _is_sqlite_url(database_url):
        engine_kwargs["connect_args"] = {
            "check_same_thread": False,
            "timeout": 5.0,
        }
    else:
        engine_kwargs["pool_pre_ping"] = True

    created_engine = create_engine(database_url, **engine_kwargs)

    if _is_sqlite_url(database_url):
        @event.listens_for(created_engine, "connect")
        def _set_sqlite_pragmas(dbapi_connection: Any, _connection_record: Any) -> None:
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON;")
            cursor.execute("PRAGMA busy_timeout=5000;")
            cursor.execute("PRAGMA journal_mode=WAL;")
            cursor.close()

    return created_engine


settings = get_settings()
engine = build_engine(settings.database_url)

SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
    class_=Session,
)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a managed database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
