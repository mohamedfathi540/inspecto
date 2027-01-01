#!/usr/bin/env python3
"""Resumable, low-RAM CLI bulk importer for HT & MAX brochure & box artwork PDF folders.

Supports folder structure:
  Brochures/
    HT/
      برشور/...   -> brand=HT,  doc_type=brochure
      كراتين/...  -> brand=HT,  doc_type=box
    MAX/
      برشور/...   -> brand=MAX, doc_type=brochure
      كراتين/...  -> brand=MAX, doc_type=box

Matching priority:
  1) Optional --map CSV (columns: pattern,model_codes)
  2) Known product-code & family rules (including Arabic/English HT & MAX names)
  3) Direct product model code in filename or parent folder name
  4) Normalized Arabic / English product name match against product_models

Features:
  - Processes one PDF at a time (constant low RAM).
  - Resumable / idempotent: skips files whose SHA-256 already matches the active version.
  - Option B storage: ~60KB WebP preview + ~1-2MB screen PDF + deduplicated print original.
  - Use --move to move originals instead of copying (saves disk space on 10GB+ folders).
  - Use --dry-run to preview all matches before writing anything.
"""

from __future__ import annotations

import argparse
import csv
import os
import re
import sys
from pathlib import Path
from typing import Dict, List, Optional, Tuple

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.database import get_conn, init_db, resolve_upload_dir  # noqa: E402
from app.helpers.brochure_optimizer import (  # noqa: E402
    compute_file_sha256,
    process_brochure_pdf,
)
from app.models.brochure_model import BrochureModel  # noqa: E402


def _norm_text(raw: str) -> str:
    """Normalize Arabic/English text (strip zero-width chars, unify alef/yaa/taa, collapse spaces)."""
    s = raw.replace("\u200b", "").replace("\u200c", "").replace("\u200d", "").replace("\ufeff", "")
    s = s.lower()
    # Unify Arabic variants
    for src, dst in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ى", "ي"), ("ة", "ه")):
        s = s.replace(src, dst)
    s = re.sub(r"[_\-\.]+", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


# Typo / family code corrections found in print filenames
CODE_FAMILY_FIXES: List[Tuple[str, List[str]]] = [
    (r"\bhtg2130\b", ["HTG213"]),
    (r"\bht2130\b", ["HT213"]),
    (r"\bht2032\b", ["HT203"]),
    (r"\bhtg101\b(?!\s*[lm])", ["HTG101L", "HTG101M"]),
    (r"\bht101\b(?!\s*[lmsky])", ["HT101L", "HT101M", "HT101S"]),
]

# Explicit Arabic/English filename & MAX product-name rules (ordered from most specific to general)
NAME_RULES: List[Tuple[List[str], List[str]]] = [
    # Specific overrides for ambiguous / short filenames
    (["^l$"], ["RC901"]),
    (["^s$"], ["RC902"]),
    (["^2$"], ["RC901", "RC902"]),
    (["مقعد شيت مربع كبير جل", "ht215"], ["HTG215"]),
    (["مقعد شيت مربع كبير", "جل"], ["HTG215"]),
    (["مقعد مربع جل"], ["HTG215"]),
    (["شيت مربع جيل"], ["HTG215"]),
    (["شيت مربع كبير"], ["HT215XL"]),
    (["square sheet foam xl"], ["HT205XL"]),
    (["square sheet memory foam"], ["HT215"]),
    (["square sheet foam"], ["HT205"]),
    # Pillows (HT & MAX)
    (["anti wrinkle"], ["HT106"]),
    (["مخده اطفال ميكي", "ميكي ماوس"], ["HT101KM"]),
    (["mickey mouse baby pillow"], ["HT101KM"]),
    (["مخده ميكي"], ["HT101KM"]),
    (["مخده اطفال"], ["HT101K"]),
    (["سرير اطفال"], ["HT107"]),
    (["children slope pillow"], ["HT103K"]),
    (["senior slope pillow"], ["HT103"]),
    (["classic gel memory foam"], ["HTG102"]),
    (["مخده كلاسيك جيل"], ["HTG102"]),
    (["مخده كلاسك جيل"], ["HTG102"]),
    (["classic memory foam pillow"], ["HT102"]),
    (["مخده كلاسيك"], ["HT102"]),
    (["مخده كونتور جيل"], ["HTG101L", "HTG101M"]),
    (["مخده طبيه جيل"], ["HTG101L", "HTG101M"]),
    (["مخده طبيه"], ["HT101L", "HT101M", "HT101S"]),
    (["memory foam pillow"], ["HT101L", "HT101M", "HT101S"]),
    (["foam pillow"], ["HTMC"]),
    (["مخده مطوره جيل"], ["HTG104"]),
    (["مخده مطوره"], ["HT104"]),
    (["advanced neck pillow"], ["HT402"]),
    (["رقبه سفر مرتفعه"], ["HT402"]),
    (["neck pillow"], ["HT401"]),
    (["رقبه سفر"], ["HT401"]),
    # Supports & Backrests (HT & MAX)
    (["cushion rotary"], ["HT207"]),
    (["وساده دواره"], ["HT207"]),
    (["فاصل بين الركبتين", "جديد"], ["HT502"]),
    (["فاصل بين الركبتين", "قلب"], ["HT502"]),
    (["مخدع سياره"], ["HT306"]),
    (["مسند يد سياره"], ["HT307"]),
    (["lumbar back support memory foam l"], ["HT303"]),
    (["lumbar back support memory foam m"], ["HT312"]),
    (["lumbar back support memory foam s"], ["HT350"]),
    (["lumbar back support foam l"], ["HT304"]),
    (["lumbar back support foam m"], ["HT302"]),
    (["lumbar back support foam s"], ["HT301"]),
    (["مقعد نصف دائري"], ["HT231"]),
    # Seats (HT & MAX)
    (["مقعد الجل"], ["HTGS1"]),
    (["advanced donut cushion memory foam"], ["HT202"]),
    (["مقعد بواسير حديث"], ["HT202"]),
    (["alpha hemorrhoids seat"], ["HT210"]),
    (["coccyx seat"], ["HT204"]),
    (["donut cushion memory foam"], ["HT211L"]),
    (["مقعد بواسير ميموري"], ["HT211L"]),
    (["donut cushion foam"], ["HT201L", "HT201S"]),
    (["مقعد بواسير فوم"], ["HT201L", "HT201S"]),
    (["advanced memory gel seat"], ["HTG209"]),
    (["مقعد ناسور جل"], ["HTG213"]),
    (["advanced fistula u seat"], ["HT209"]),
    (["مقعد ناسور مطور"], ["HT209"]),
    (["fistula u seat memory foam"], ["HT213"]),
    (["مقعد ناسور يو ميموري"], ["HT213"]),
    (["fistula u seat foam"], ["HT203"]),
    (["مقعد ناسور يو فوم"], ["HT203"]),
    (["seat and armrest memory foam"], ["HT216"]),
    (["seat and armrest foam"], ["HT206"]),
    (["مريحه"], ["HT208"]),
    (["oval seat foam"], ["RC901", "RC902"]),
    (["مقعد بيضاوي"], ["RC901", "RC902"]),
    (["pillow after surgery"], ["HT230"]),
    # Shoes (MAX)
    (["gypsum sandal"], ["HT801"]),
    (["علبه حذء السكر"], ["HT810", "HT812", "HT813", "HT814", "HTF810"]),
    (["علبه حذاء"], ["HT810", "HT812", "HT813", "HT814", "HTF810"]),
    # Bedding / Linens (HT & MAX)
    (["بطانيه سرير"], ["HT1010"]),
    (["شرشف سرير مع مطاط"], ["HT949"]),
    (["شرشف سرير مستشفي"], ["HT950"]),
    (["شرشفه السرير 150"], ["HT950"]),
    (["كل المقاسات شرشفه السرير"], ["HT949"]),
    (["غطاء واقي المرتبه"], ["HT111S", "HT111M", "HT111L"]),
    (["واقي مرتبه مضاد للماء 90"], ["HT111S"]),
    (["واقي مرتبه مضاد للماء 100"], ["HT111M"]),
    (["واقي مرتبه مضاد للماء 120"], ["HT111L"]),
]


def _detect_brand_and_doctype(pdf_path: Path, root: Path) -> Tuple[Optional[str], str]:
    rel_parts = list(pdf_path.relative_to(root).parts[:-1])
    brand: Optional[str] = None
    doc_type = "brochure"

    for part in rel_parts:
        up = part.upper().strip()
        norm = _norm_text(part)
        if up in ("HT", "HT MEDICAL", "HT_MEDICAL", "HT-MEDICAL"):
            brand = "HT"
        elif up in ("MAX", "MAX MEDICAL", "MAX_MEDICAL", "MAX-MEDICAL"):
            brand = "MAX"
        if "كراتين" in norm or "كرتون" in norm or "علب" in norm or up in ("BOX", "BOXES", "CARTONS"):
            doc_type = "box"
        elif "برشور" in norm or "بروشور" in norm or up in ("BROCHURE", "BROCHURES"):
            doc_type = "brochure"

    if not brand:
        stem = pdf_path.stem.upper()
        if re.search(r"(^|[_\-\s(])MAX($|[_\-\s)])", stem):
            brand = "MAX"
        elif re.search(r"(^|[_\-\s(])HT($|[_\-\s)])", stem):
            brand = "HT"

    return brand, doc_type


def _is_skipped_auxiliary_path(pdf_path: Path, root: Path) -> Optional[str]:
    rel_parts = [p.lower() for p in pdf_path.relative_to(root).parts[:-1]]
    if "ai" in rel_parts:
        return "AI source backup folder"
    if "mix" in rel_parts:
        return "Multi-product mix box"
    return None


def _load_custom_map(map_path: Optional[Path]) -> List[Tuple[str, List[str]]]:
    if not map_path:
        return []
    rows: List[Tuple[str, List[str]]] = []
    with map_path.open("r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for r in reader:
            pat = _norm_text(r.get("pattern") or r.get("source") or "")
            codes = [c.strip().upper() for c in (r.get("model_codes") or r.get("model_code") or "").split(",") if c.strip()]
            if pat and codes:
                rows.append((pat, codes))
    return rows


def _detect_target_models(
    pdf_path: Path,
    known_codes_desc: List[str],
    known_set: set[str],
    custom_map: List[Tuple[str, List[str]]],
) -> List[str]:
    stem_norm = _norm_text(pdf_path.stem)
    parent_norm = _norm_text(pdf_path.parent.name)
    combined_norm = f"{stem_norm} {parent_norm}"

    # 1. Custom CSV map
    for pat, codes in custom_map:
        if pat in combined_norm:
            valid = [c for c in codes if c in known_set]
            if valid:
                return valid

    # 2. Known typo & special override: "شيت مربع ... جل ... HT215" -> HTG215
    if ("جل" in stem_norm or "جيل" in stem_norm) and "ht215" in stem_norm and "HTG215" in known_set:
        return ["HTG215"]

    # 3. Typo & family code rules (HTG2130, HT2130, HT2032, HT101, HTG101)
    for rx, codes in CODE_FAMILY_FIXES:
        if re.search(rx, combined_norm, flags=re.IGNORECASE):
            valid = [c for c in codes if c in known_set]
            if valid:
                return valid

    # 4. Direct product model code in filename or parent folder (longest code first — most authoritative!)
    for text_src in (pdf_path.stem.upper(), pdf_path.parent.name.upper()):
        tokens = [
            re.sub(r"[^A-Z0-9_-]", "", tok)
            for tok in re.split(r"[\s_\-()]+", text_src)
            if tok
        ]
        for code in known_codes_desc:
            if code in tokens:
                return [code]
        compact = re.sub(r"[^A-Z0-9]", "", text_src)
        for code in known_codes_desc:
            if code in compact:
                return [code]

    # 5. Arabic / English name rules (for MAX and code-less HT files)
    for keywords, codes in NAME_RULES:
        matched = True
        for kw in keywords:
            if kw.startswith("^") and kw.endswith("$"):
                if not re.match(kw, stem_norm):
                    matched = False
                    break
            elif kw not in stem_norm:
                matched = False
                break
        if matched:
            valid = [c for c in codes if c in known_set]
            if valid:
                return valid

    # 6. Fallback: NAME_RULES against parent folder name too
    for keywords, codes in NAME_RULES:
        if all(not kw.startswith("^") and kw in combined_norm for kw in keywords):
            valid = [c for c in codes if c in known_set]
            if valid:
                return valid

    return []


def _priority_score(pdf_path: Path) -> Tuple[int, int, str]:
    """Prefer final print versions ('طباعة'/'طباعه') and newer/larger files when duplicates exist."""
    n = _norm_text(pdf_path.stem)
    is_print = 1 if ("طباعه" in n or "op 2" in n or "جديد" in n) else 0
    is_ai_ext = 0 if ".ai" in pdf_path.name.lower() else 1
    return (is_print, is_ai_ext, pdf_path.name)


def _try_unlink(upload_root: Path, rel_path: str) -> None:
    try:
        p = (upload_root / rel_path.lstrip("/")).resolve()
        if str(p).startswith(str(upload_root) + os.sep) and p.is_file():
            p.unlink()
    except OSError:
        pass


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Resumable bulk importer for HT & MAX brochure & box artwork PDFs."
    )
    parser.add_argument("folder", type=Path, help="Root Brochures folder containing HT/ & MAX/")
    parser.add_argument("--map", type=Path, default=None, help="Optional CSV mapping file")
    parser.add_argument(
        "--move",
        action="store_true",
        help="Move original PDFs into Inspecto uploads instead of copying",
    )
    parser.add_argument(
        "--notes",
        default="Imported from Brochures library",
        help="Change notes recorded on imported versions",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview all matches without modifying disk or DB",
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
    known_set = set(known_codes)
    conn.close()

    custom_map = _load_custom_map(args.map)

    pdfs = sorted(
        [p for p in folder.rglob("*") if p.is_file() and p.suffix.lower() == ".pdf" and not p.name.startswith("._")]
    )
    if not pdfs:
        print(f"No .pdf files found in {folder}")
        return 0

    # Deduplicate when multiple draft/print PDFs map to the same (model_code, brand, doc_type)
    selected_targets: Dict[Tuple[str, str, str], Path] = {}
    unmatched: List[Tuple[str, str]] = []
    skipped_aux: List[Tuple[str, str]] = []

    for pdf_path in pdfs:
        rel_display = str(pdf_path.relative_to(folder))
        aux_reason = _is_skipped_auxiliary_path(pdf_path, folder)
        if aux_reason:
            skipped_aux.append((rel_display, aux_reason))
            continue

        brand, doc_type = _detect_brand_and_doctype(pdf_path, folder)
        models = _detect_target_models(pdf_path, known_codes, known_set, custom_map)

        if not brand or not models:
            unmatched.append((rel_display, f"brand={brand or '?'}, doc={doc_type}"))
            continue

        for mcode in models:
            key = (mcode, brand, doc_type)
            if key not in selected_targets or _priority_score(pdf_path) > _priority_score(selected_targets[key]):
                selected_targets[key] = pdf_path

    # Group selected targets by unique PDF path so each PDF is processed/compressed ONCE even if shared across models
    by_pdf: Dict[Path, List[Tuple[str, str, str]]] = {}
    for key, pdf_path in sorted(selected_targets.items()):
        by_pdf.setdefault(pdf_path, []).append(key)

    print(
        f"Scanned {len(pdfs)} PDFs -> {len(by_pdf)} unique matched PDFs covering "
        f"{len(selected_targets)} (product, brand, type) slots | "
        f"aux skipped: {len(skipped_aux)} | unmatched: {len(unmatched)}"
    )

    if args.dry_run:
        print("\n=== MATCHED ===")
        for pdf_path, keys in sorted(by_pdf.items(), key=lambda kv: str(kv[0])):
            rel = str(pdf_path.relative_to(folder))
            targets_str = ", ".join(f"{m}:{b}:{d}" for m, b, d in keys)
            print(f"  {rel}  ==>  [{targets_str}]")
        if unmatched:
            print(f"\n=== UNMATCHED ({len(unmatched)}) ===")
            for rel, reason in unmatched:
                print(f"  {rel} ({reason})")
        return 0

    repo = BrochureModel.create_instance()
    imported_links = 0
    skipped_existing = 0
    errors: List[Tuple[str, str]] = []
    orig_bytes_unique = 0
    view_bytes_unique = 0

    for idx, (pdf_path, keys) in enumerate(sorted(by_pdf.items(), key=lambda kv: str(kv[0])), 1):
        rel_display = str(pdf_path.relative_to(folder))
        try:
            sha = compute_file_sha256(pdf_path)
            pending_keys = [
                (m, b, d) for (m, b, d) in keys if not repo.has_current_sha(m, b, sha, doc_type=d)
            ]
            if not pending_keys:
                skipped_existing += len(keys)
                print(f"[{idx}/{len(by_pdf)}] SKIP already current: {rel_display}")
                continue

            processed = process_brochure_pdf(pdf_path, upload_root, move_original=args.move)
            orig_bytes_unique += processed["original_size_bytes"]
            view_bytes_unique += processed["view_size_bytes"]

            for mcode, brand, doc_type in pending_keys:
                res = repo.add_version(
                    mcode,
                    brand=brand,
                    doc_type=doc_type,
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
                imported_links += 1

            targets_str = ", ".join(f"{m}:{b}:{d}" for m, b, d in pending_keys)
            print(
                f"[{idx}/{len(by_pdf)}] OK [{targets_str}] | "
                f"orig={processed['original_size_bytes']/1024/1024:.2f} MB -> "
                f"view={processed['view_size_bytes']/1024/1024:.2f} MB"
            )
        except Exception as exc:
            errors.append((rel_display, str(exc)))
            print(f"[{idx}/{len(by_pdf)}] ERROR {rel_display}: {exc}", file=sys.stderr)

    print("\n--- Import Summary ---")
    print(
        f"Imported links: {imported_links} | Skipped (unchanged): {skipped_existing} | "
        f"Unmatched: {len(unmatched)} | Errors: {len(errors)}"
    )
    if orig_bytes_unique > 0:
        print(
            f"Unique Print Originals: {orig_bytes_unique/1024/1024:.2f} MB | "
            f"Compressed Screen PDFs: {view_bytes_unique/1024/1024:.2f} MB"
        )
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
