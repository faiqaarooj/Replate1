from __future__ import annotations

import re
import uuid
from pathlib import Path
from typing import Optional

from app.core.exceptions import AppError

_SIGNATURES = (
    (b"\xff\xd8\xff", ".jpg"),
    (b"\x89PNG\r\n\x1a\n", ".png"),
)
_SAFE_FILENAME = re.compile(r"^[0-9a-f]{32}\.(jpg|png|webp)$")


def detect_image_extension(data: bytes) -> Optional[str]:
    """Identify an allowed image type from file content (never from client-supplied names)."""
    for signature, extension in _SIGNATURES:
        if data.startswith(signature):
            return extension
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


def validate_image_upload(data: bytes, max_bytes: int) -> str:
    """Validate size and real content type. Returns the safe file extension."""
    if not data:
        raise AppError("The uploaded image is empty.", 422, "EMPTY_IMAGE")
    if len(data) > max_bytes:
        raise AppError(
            f"Image exceeds the {max_bytes // 1024} KB size limit.",
            413,
            "IMAGE_TOO_LARGE",
        )
    extension = detect_image_extension(data)
    if extension is None:
        raise AppError(
            "Only JPEG, PNG, or WebP images are allowed.",
            415,
            "UNSUPPORTED_IMAGE_TYPE",
        )
    return extension


class ImageStorage:
    """Storage interface. Implement this for object storage (S3, GCS, ...) in production."""

    def save(self, data: bytes, extension: str) -> str:
        raise NotImplementedError

    def delete(self, key: str) -> None:
        raise NotImplementedError


class LocalImageStorage(ImageStorage):
    """Stores images on local disk using server-generated names only."""

    def __init__(self, root: Path) -> None:
        self.root = root

    def save(self, data: bytes, extension: str) -> str:
        key = f"{uuid.uuid4().hex}{extension}"
        if not _SAFE_FILENAME.match(key):
            raise AppError("Could not store image.", 500, "IMAGE_STORAGE_ERROR")
        self.root.mkdir(parents=True, exist_ok=True)
        with open(self.root / key, "xb") as handle:
            handle.write(data)
        return key

    def delete(self, key: str) -> None:
        # Only server-generated names are ever deleted; anything else is ignored.
        if not _SAFE_FILENAME.match(key):
            return
        target = self.root / key
        try:
            target.unlink()
        except FileNotFoundError:
            pass
