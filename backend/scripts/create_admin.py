"""Controlled local CLI utility to provision an administrator account."""
from __future__ import annotations

import argparse
import getpass
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select  # noqa: E402

from app.core.database import SessionLocal  # noqa: E402
from app.core.security import hash_password, normalize_email  # noqa: E402
from app.models.enums import AccountStatus, UserRole  # noqa: E402
from app.models.user import User  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Create a RePlate administrator account.")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--name", required=True, help="Admin full name")
    parser.add_argument(
        "--password",
        default=None,
        help="Optional password (omit to enter interactively via hidden prompt)",
    )
    args = parser.parse_args()

    password = args.password or getpass.getpass("Admin password (min 8 chars): ")
    if len(password) < 8:
        print("Error: Password must be at least 8 characters.", file=sys.stderr)
        return 1

    email = normalize_email(args.email)
    with SessionLocal() as db:
        existing = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
        if existing is not None:
            print(f"Error: Account with email '{email}' already exists.", file=sys.stderr)
            return 1

        admin_user = User(
            full_name=args.name.strip(),
            email=email,
            password_hash=hash_password(password),
            role=UserRole.ADMIN.value,
            account_status=AccountStatus.ACTIVE.value,
        )
        db.add(admin_user)
        db.commit()
        print(f"Created admin user '{admin_user.email}' (id={admin_user.id}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
