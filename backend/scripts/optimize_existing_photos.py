#!/usr/bin/env python3
"""One-time / idempotent script to optimize existing uploaded product photos to WebP (max 1200px)."""

from __future__ import annotations

import hashlib
import sys
import uuid
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.database import get_conn, resolve_upload_dir  # noqa: E402
from app.helpers.image_optimizer import optimize_product_image  # noqa: E402


def main() -> int:
    upload_root = resolve_upload_dir()
    if not (upload_root / "products").exists() and (BACKEND_ROOT / "data" / "uploads" / "products").exists():
        upload_root = (BACKEND_ROOT / "data" / "uploads").resolve()
    conn = get_conn()
    rows = conn.execute(
        "SELECT id, model_code, file_path FROM product_photos ORDER BY id ASC"
    ).fetchall()

    before_total = 0
    after_total = 0
    converted = 0
    skipped = 0

    try:
        for r in rows:
            photo_id = int(r["id"])
            model_code = r["model_code"]
            rel_path = str(r["file_path"] or "").lstrip("/")
            if not rel_path:
                skipped += 1
                continue

            src_path = (upload_root / rel_path).resolve()
            if not src_path.is_file():
                print(f"[warn] Missing file for photo #{photo_id}: {src_path}")
                skipped += 1
                continue

            orig_bytes = src_path.read_bytes()
            before_total += len(orig_bytes)

            if src_path.suffix.lower() == ".webp" and len(orig_bytes) <= 200 * 1024:
                after_total += len(orig_bytes)
                skipped += 1
                continue

            opt_bytes, out_ext = optimize_product_image(orig_bytes, max_dim=1200, quality=82)
            new_filename = f"{uuid.uuid4().hex}{out_ext}"
            new_rel_path = f"products/{model_code}/{new_filename}"
            new_path = (upload_root / new_rel_path).resolve()
            new_path.parent.mkdir(parents=True, exist_ok=True)
            new_path.write_bytes(opt_bytes)

            new_sha = hashlib.sha256(opt_bytes).hexdigest()
            conn.execute(
                "UPDATE product_photos SET file_path = ?, sha256 = ? WHERE id = ?",
                (new_rel_path, new_sha, photo_id),
            )
            conn.commit()

            # Remove old unoptimized file once DB points to new WebP
            if src_path != new_path:
                try:
                    src_path.unlink()
                except OSError:
                    pass

            after_total += len(opt_bytes)
            converted += 1
    finally:
        conn.close()

    pct = ((before_total - after_total) / before_total * 100.0) if before_total else 0.0
    print(f"Optimized photos: {converted} converted, {skipped} skipped")
    print(
        f"Total size: {before_total / 1024 / 1024:.2f} MB -> {after_total / 1024 / 1024:.2f} MB "
        f"(-{pct:.1f}%)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
