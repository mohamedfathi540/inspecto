"""Shared Pillow image optimization helper for fast web delivery (WebP, max 1200px)."""

from __future__ import annotations

import io
from typing import Tuple

from PIL import Image, ImageOps


def optimize_product_image(
    raw_bytes: bytes,
    *,
    max_dim: int = 1200,
    quality: int = 82,
) -> Tuple[bytes, str]:
    """Validate, EXIF-orient, downscale (max 1200px), and encode to crisp WebP."""
    with Image.open(io.BytesIO(raw_bytes)) as img:
        img = ImageOps.exif_transpose(img)
        if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
            img = img.convert("RGBA")
        elif img.mode != "RGB":
            img = img.convert("RGB")

        w, h = img.size
        if w > max_dim or h > max_dim:
            img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

        buf = io.BytesIO()
        img.save(buf, format="WEBP", quality=quality, method=4)
        return buf.getvalue(), ".webp"
