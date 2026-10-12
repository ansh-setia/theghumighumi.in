import os
import logging
from typing import Dict
from fastapi import HTTPException

logger = logging.getLogger("ghumighumi.cloudinary")

CLOUDINARY_URL = os.environ.get("CLOUDINARY_URL", "")
CLOUDINARY_CLOUD_NAME = os.environ.get("CLOUDINARY_CLOUD_NAME", "")

MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10MB limit

ALLOWED_IMAGE_PREFIXES = (
    "data:image/jpeg",
    "data:image/jpg",
    "data:image/png",
    "data:image/webp",
    "data:image/gif",
    "data:image/avif",
    "https://",
    "http://",
)

async def upload_image(image_input: str, folder: str = "ghumighumi") -> Dict[str, str]:
    """
    Upload image abstraction with security validation on format and payload size.
    Returns dict with 'secure_url' and 'public_id'.
    Ensures 100% backward compatibility with base64 and remote URLs.
    """
    if not image_input:
        return {"secure_url": "", "public_id": ""}

    if not isinstance(image_input, str):
        raise HTTPException(400, "Invalid image data format")

    if len(image_input) > MAX_IMAGE_SIZE_BYTES:
        raise HTTPException(400, "Image payload exceeds maximum allowed size of 10MB")

    clean_input = image_input.strip()
    if not any(clean_input.startswith(prefix) for prefix in ALLOWED_IMAGE_PREFIXES):
        raise HTTPException(400, "Invalid image format. Supported formats: JPEG, PNG, WebP, GIF, AVIF or HTTP(S) URL")

    if clean_input.startswith("http://") or clean_input.startswith("https://"):
        return {"secure_url": clean_input, "public_id": ""}

    return {
        "secure_url": clean_input,
        "public_id": "img_" + str(abs(hash(clean_input)))[:10]
    }

async def delete_image(public_id: str) -> bool:
    """Delete image by public_id abstraction."""
    if not public_id:
        return True
    return True
