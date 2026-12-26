#!/usr/bin/env python3
"""Resumable, low-RAM CLI bulk importer for large (10GB+) HT & MAX brochure PDF folders.

Supports two folder layouts automatically:
  1) Brand subfolders:
       brochures_inbox/HT/HT101L.pdf
       brochures_inbox/MAX/HT101L.pdf
  2) Flat or mixed filenames containing brand token:
       HT101L_HT.pdf, HT101L-MAX.pdf, MAX_HT202.pdf

Features:
  - Processes one PDF at a time (constant low RAM).
  - Resumable/idempotent: skips files whose SHA-256 already matches the active version.
  - Option B storage: generates ~60KB WebP cover preview + ~1-2MB screen PDF + stores deduplicated print original
    (and prunes previous version's print original when a newer version is imported).
  - Use --move to move originals instead of copying (avoids needing double disk space on 10GB+ folders).
  - Use --dry-run to preview matches before importing.
"""

from __future__ import annotations

import argparse
import os
import re
import sys
from pathlib import Path
from typing import List, Optional, Tuple

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.database import get_conn, init_db, resolve_upload_dir  # noqa: E402
from app.helpers.brochure_optimizer import (  # noqa: E402
    compute_file_sha256,
    process_brochure_pdf,
)
from app.models.brochure_model import BrochureModel  # noqa: E402


def _detect_brand(pdf_path: Path, root: Path) -> Optional[str]:
    rel_parts = [p.upper() for p in pdf_path.relative_to(root).parts[:-1]]
    for part in rel_parts:
        if part in ("HT", "HT MEDICAL", "HT_MEDICAL", "HT-MEDICAL"):
            return "HT"
        if part in ("MAX", "MAX MEDICAL", "MAX_MEDICAL", "MAX-MEDICAL"):
            return "MAX"

    stem = pdf_path.stem.upper()
    if re.search(r"(^|[_\-\s(])MAX($|[_\-\s)])", stem):
        return "MAX"
    if re.search(r"(^|[_\-\s(])HT($|[_\-\s)])", stem):
        return "HT"
    return None


def _detect_model_code(pdf_path: Path, known_codes_desc: List[str]) -> Optional[str]:
    stem_clean = re.sub(r"[^A-Z0-9]", "", pdf_path.stem.upper())
    stem_tokens = [
        re.sub(r"[^A-Z0-9_-]", "", tok)
        for tok in re.split(r"[\s_\-()]+", pdf_path.stem.upper())
        if tok
    ]
    # 1. Exact token match first
    for code in known_codes_desc:
        if code in stem_tokens:
            return code
    # 2. Substring match (longest model code first so HT101KM beats HT101K)
    for code in known_codes_desc:
        if code in stem_clean:
            return code
    return None


def _try_unlink(upload_root: Path, rel_path: str) -> None:
    try:
        p = (upload_root / rel_path.lstrip("/")).resolve()
        if str(p).startswith(str(upload_root) + os.sep) and p.is_file():
            p.unlink()
    except OSError:
        pass


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Resumable bulk importer for HT & MAX brochure PDFs."
    )
    parser.add_argument(
        "folder",
        type=Path,
        help="Folder containing HT/ & MAX/ subfolders or *_HT.pdf / *_MAX.pdf files",
    )
    parser.add_argument(
        "--move",
        action="store_true",
        help="Move original PDFs into Inspecto uploads instead of copying (saves disk space)",
    )
    parser.add_argument(
        "--notes",
        default="Bulk imported from folder",
        help="Change notes recorded on imported brochure versions",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview filename -> (model, brand) matching without modifying disk or DB",
    )
    args = parser.parse_args()

    folder: Path = args.folder.expanduser().resolve()
    if not folder.exists() or not folder.is_dir():
        print(f"Error: folder not found: {folder}", file=sys.stderr)
        return 1

    init_db()
    upload_root = resolve_upload_dir()
    if not (upload_root / "products").exists() and (BACKEND_ROOT / "data" / "uploads").exists():
        upload_root = (BACKEND_ROOT / "data" / "uploads").resolve()

    conn = get_conn()
    known_codes = sorted(
        [r["code"] for r in conn.execute("SELECT code FROM product_models").fetchall()],
        key=len,
        reverse=True,
    )
    conn.close()

    pdfs = sorted(
        [p for p in folder.rglob("*") if p.is_file() and p.suffix.lower() == ".pdf" and not p.name.startswith("._")]
    )
    if not pdfs:
        print(f"No .pdf files found in {folder}")
        return 0

    repo = BrochureModel.create_instance()
    imported = 0
    skipped = 0
    unmatched: List[Tuple[str, str]] = []
    errors: List[Tuple[str, str]] = []
    orig_bytes_total = 0
    view_bytes_total = 0

    print(f"Found {len(pdfs)} PDF files in {folder}")
    for idx, pdf_path in enumerate(pdfs, 1):
        rel_display = str(pdf_path.relative_to(folder))
        brand = _detect_brand(pdf_path, folder)
        model_code = _detect_model_code(pdf_path, known_codes)

        if not brand or not model_code:
            reason = f"brand={brand or '?'}, model={model_code or '?'}"
            unmatched.append((rel_display, reason))
            print(f"[{idx}/{len(pdfs)}] SKIP unmatched: {rel_display} ({reason})")
            continue

        if args.dry_run:
            size_mb = pdf_path.stat().st_size / 1024 / 1024
            print(f"[{idx}/{len(pdfs)}] MATCH {model_code:10s} | {brand:3s} | {size_mb:6.2f} MB | {rel_display}")
            imported += 1
            continue

        try:
            sha = compute_file_sha256(pdf_path)
            if repo.has_current_sha(model_code, brand, sha):
                skipped += 1
                print(f"[{idx}/{len(pdfs)}] SKIP already current: {model_code} ({brand}) <- {rel_display}")
                continue

            processed = process_brochure_pdf(pdf_path, upload_root, move_original=args.move)
            res = repo.add_version(
                model_code,
                brand=brand,
                view_pdf_path=processed["view_pdf_path"],
                original_pdf_path=processed["original_pdf_path"],
                preview_path=processed["preview_path"],
                original_filename=pdf_path.name,
                view_size_bytes=processed["view_size_bytes"],
                original_size_bytes=processed["original_size_bytes"],
                page_count=processed["page_count"],
                sha256_hex=processed["sha256"],
                change_notes=args.notes,
                uploaded_by="cli-import",
            )
            for old_orig in res["prunedOriginals"]:
                _try_unlink(upload_root, old_orig)

            orig_bytes_total += processed["original_size_bytes"]
            view_bytes_total += processed["view_size_bytes"]
            imported += 1
            print(
                f"[{idx}/{len(pdfs)}] OK {model_code:10s} ({brand}) v{res['brochure']['version']} | "
                f"orig={processed['original_size_bytes']/1024/1024:.2f} MB -> "
                f"view={processed['view_size_bytes']/1024/1024:.2f} MB ({processed['page_count']}p)"
            )
        except Exception as exc:
            errors.append((rel_display, str(exc)))
            print(f"[{idx}/{len(pdfs)}] ERROR {rel_display}: {exc}", file=sys.stderr)

    print("\n--- Summary ---")
    print(f"Imported: {imported} | Skipped (unchanged): {skipped} | Unmatched: {len(unmatched)} | Errors: {len(errors)}")
    if orig_bytes_total > 0:
        print(
            f"Original PDFs total: {orig_bytes_total/1024/1024:.2f} MB | "
            f"Fast Screen PDFs total: {view_bytes_total/1024/1024:.2f} MB"
        )
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
