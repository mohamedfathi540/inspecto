"""Streaming PDF brochure processor: generates WebP cover preview + compressed viewing PDF + deduplicated print original."""

from __future__ import annotations

import hashlib
import io
import shutil
from pathlib import Path
from typing import Any, Dict

import pymupdf as fitz
from PIL import Image


def compute_file_sha256(path: Path, chunk_size: int = 1024 * 1024) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        while True:
            chunk = f.read(chunk_size)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def _render_cover_webp(doc: fitz.Document, dest_webp: Path, *, max_width: int = 1000, quality: int = 82) -> None:
    page = doc.load_page(0)
    rect = page.rect
    scale = min(2.0, max_width / max(rect.width, 1.0))
    pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=False)
    img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    if img.width > max_width:
        img.thumbnail((max_width, max_width * 2), Image.Resampling.LANCZOS)
    dest_webp.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest_webp, format="WEBP", quality=quality, method=4)


def _build_screen_pdf(
    doc: fitz.Document,
    src_pdf_path: Path,
    dest_pdf: Path,
    *,
    dpi: int = 150,
    jpeg_quality: int = 78,
) -> None:
    """Create a lightweight screen-viewing PDF (~1-2 MB) while preserving crisp readability."""
    dest_pdf.parent.mkdir(parents=True, exist_ok=True)
    orig_size = src_pdf_path.stat().st_size

    # If the original PDF is already small (<= 1.5 MB), save a lossless cleaned copy directly
    if orig_size <= 1_500_000:
        doc.save(str(dest_pdf), garbage=4, deflate=True, clean=True)
        if dest_pdf.stat().st_size > orig_size:
            shutil.copy2(src_pdf_path, dest_pdf)
        return

    # For large print PDFs, rasterize each page at 150 DPI RGB JPEG inside a clean PDF
    out_doc = fitz.open()
    zoom = dpi / 72.0
    mat = fitz.Matrix(zoom, zoom)
    try:
        for page in doc:
            rect = page.rect
            pix = page.get_pixmap(matrix=mat, alpha=False)
            img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=jpeg_quality, optimize=True)
            img_bytes = buf.getvalue()
            new_page = out_doc.new_page(width=rect.width, height=rect.height)
            new_page.insert_image(rect, stream=img_bytes)
        out_doc.save(str(dest_pdf), garbage=4, deflate=True)
    finally:
        out_doc.close()

    # Safety fallback: never keep a screen copy larger than the original
    if dest_pdf.stat().st_size >= orig_size:
        shutil.copy2(src_pdf_path, dest_pdf)


def process_brochure_pdf(
    src_pdf_path: Path,
    upload_root: Path,
    *,
    move_original: bool = False,
) -> Dict[str, Any]:
    """Validate, hash, deduplicate, and generate preview + viewing PDF + stored print original."""
    with src_pdf_path.open("rb") as f:
        header = f.read(5)
        if header != b"%PDF-":
            raise ValueError("Invalid PDF file (missing %PDF- header)")
        sz = src_pdf_path.stat().st_size
        f.seek(max(0, sz - 2048))
        tail = f.read()
        if b"%%EOF" not in tail:
            raise ValueError("Truncated or incomplete PDF file (missing %%EOF marker)")

    sha256_hex = compute_file_sha256(src_pdf_path)
    original_size = src_pdf_path.stat().st_size

    rel_preview = f"brochures/previews/{sha256_hex}.webp"
    rel_view = f"brochures/view/{sha256_hex}.pdf"
    rel_orig = f"brochures/originals/{sha256_hex}.pdf"

    abs_preview = (upload_root / rel_preview).resolve()
    abs_view = (upload_root / rel_view).resolve()
    abs_orig = (upload_root / rel_orig).resolve()

    doc = fitz.open(str(src_pdf_path))
    try:
        page_count = len(doc)
        if page_count < 1:
            raise ValueError("PDF file contains no pages")

        if not abs_preview.is_file():
            _render_cover_webp(doc, abs_preview)

        if not abs_view.is_file():
            _build_screen_pdf(doc, src_pdf_path, abs_view)
    finally:
        doc.close()

    abs_orig.parent.mkdir(parents=True, exist_ok=True)
    if not abs_orig.is_file():
        if move_original:
            shutil.move(str(src_pdf_path), str(abs_orig))
        else:
            shutil.copy2(src_pdf_path, abs_orig)
    elif move_original and src_pdf_path.resolve() != abs_orig:
        try:
            src_pdf_path.unlink()
        except OSError:
            pass

    return {
        "sha256": sha256_hex,
        "page_count": page_count,
        "preview_path": rel_preview,
        "view_pdf_path": rel_view,
        "original_pdf_path": rel_orig,
        "view_size_bytes": abs_view.stat().st_size,
        "original_size_bytes": original_size,
    }
