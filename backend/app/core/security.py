from __future__ import annotations

import hashlib
import hmac
import secrets
from typing import Optional

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

_password_hasher = PasswordHasher()
# Precomputed dummy Argon2id hash to equalize timing when email does not exist
_DUMMY_PASSWORD_HASH = _password_hasher.hash("replate-dummy-anti-enumeration-secret")


def normalize_email(email: str) -> str:
    """Normalize email consistently before persisting or querying."""
    return email.strip().lower()


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against an Argon2id hash."""
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def verify_dummy_password(plain_password: str) -> None:
    """Perform dummy Argon2 verification to prevent user-enumeration timing leaks."""
    verify_password(plain_password, _DUMMY_PASSWORD_HASH)


def generate_session_token() -> str:
    """Generate a high-entropy URL-safe opaque session token."""
    return secrets.token_urlsafe(32)


def hash_session_token(raw_token: str) -> str:
    """Return hex SHA-256 digest of a raw session token for database storage."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def sign_cookie_token(raw_token: str, secret_key: str) -> str:
    """Sign a raw session token with HMAC-SHA256 (`<token>.<signature>`)."""
    signature = hmac.new(
        secret_key.encode("utf-8"),
        raw_token.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"{raw_token}.{signature}"


def unsign_cookie_token(signed_value: str, secret_key: str) -> Optional[str]:
    """
    Validate HMAC-SHA256 cookie signature in constant time.
    Returns the raw session token if valid, or None if malformed/tampered.
    """
    if not signed_value or "." not in signed_value:
        return None

    raw_token, provided_sig = signed_value.rsplit(".", 1)
    if not raw_token or not provided_sig:
        return None

    expected_sig = hmac.new(
        secret_key.encode("utf-8"),
        raw_token.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(
        provided_sig.encode("utf-8"),
        expected_sig.encode("utf-8"),
    ):
        return None

    return raw_token
