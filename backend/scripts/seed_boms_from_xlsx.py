#!/usr/bin/env python3
"""Idempotent CLI seeder for HT Medical product BOMs, categorized raw materials, and missing spec backfill."""

from __future__ import annotations

import argparse
import re
import sqlite3
import sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import openpyxl

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.database import get_conn, init_db  # noqa: E402
from app.models.material_model import MaterialModel  # noqa: E402

# Verified mappings where the Excel BOM uses an older/alternate code for an existing Inspecto product
# (verified by product name, material type, and isocyanate/polyol weights).
EXCEL_ALIAS_MAP: Dict[str, str] = {
    "HT101KM": "HT101y(R)",   # Baby pillow - mickey (42g iso / 78g polyol)
    "HT105J": "HT104J(S)",    # Pregnancy Pillow J-shape (microfiber)
    "HT105U": "HT104U(S)",    # Pregnancy Pillow U-shape (microfiber)
    "HT110A": "HT701",        # Medical Mattress 10 CM (cold foam 3.4/6.8 kg, 113 cm zipper)
    "HT210": "HT17",          # Alpha Seat ("بواسير الفا (HT210)", 236g iso / 414g polyol)
    "HT231": "HT14(B)",       # Half Moon Bolster Pillow (99g iso / 186g polyol)
    "HT312": "HT305",         # Medium Backrest Memory Foam (236g iso / 414g polyol)
    "HTG213": "HTG213B",      # Fistula Seat U-shape Gel
    "HTGS1": "HTSG1",         # Sheet seat Gel ("مقعد جل خلوي")
}

# Fix known material-code typos in HT701 so each raw_materials.code maps 1-to-1 to a real material.
MATERIAL_CODE_FIXES_BY_NAME: Dict[str, str] = {
    "ايزو كولد داو": "FOM-GEN-008",
    "بوليول كولد داو": "FOM-GEN-009",
    "بكرة خيط 3 فتله النجمة - ابيض": "THR-WHT-001",
}

UNIT_MAP: Dict[str, str] = {
    "كجم": "kg",
    "متر": "m",
    "بالمتر": "m",
    "متر / قدم": "m",
    "قطعة": "pcs",
    "وحدة": "pcs",
    "بكرة": "roll",
    "فرخ": "sheet",
    "فرخ / لوح": "sheet",
    "جم / مل": "g",
    "جم / مرة": "g",
}

# Chemical code sets for backfilling foam weights (in grams) from BOM
ISO_FOAM_CODES = {"FOM-GEN-002", "FOM-GEN-006", "FOM-GEN-008"}
POLYOL_FOAM_CODES = {"FOM-GEN-003", "FOM-GEN-007", "FOM-GEN-009"}
GEL_CODES = {"FOM-GEN-001", "FOM-GEN-012", "FOM-GEN-013", "MAT-GEN-016"}
RELEASE_CODES = {"FOM-GEN-004", "FOM-GEN-005"}

# Deduplicated medical footwear catalog from Master_BOM (grouped across size variants)
SHOE_CATALOG: Dict[str, Tuple[str, str]] = {
    "HT801": ("Cast Sandal (Leather)", "صندل الجبس - جلد"),
    "HT810": ("Diabetic Sandal (HT811)", "صندل السكر (HT811)"),
    "HT812": ("Closed Diabetic Shoe", "حذاء سكر مغلق HT"),
    "HT813": ("Diabetic Clog (Sabot)", "صابوه سكر HT"),
    "HT814": ("Diabetic Slipper", "شبشب سكر HT"),
    "HTF810": ("Women's Diabetic Shoe", "حذاء قدم سكري حريمي"),
}

# Materials explicitly made for shoes even if also referenced in another BOM
SHOE_PRIMARY_CODES = {"FAB-BLK-002", "THR-BLK-002"}


def _clean_code(raw: str) -> str:
    return re.sub(r"[^A-Z0-9_-]", "", (raw or "").strip().upper())


def _base_product_code(raw: str) -> str:
    return re.sub(r"\s*\([^)]*\)\s*$", "", (raw or "").strip()).strip().upper()


def _normalize_unit(raw: Optional[str]) -> str:
    text = str(raw or "").strip()
    return UNIT_MAP.get(text, text or "pcs")


def _classify_row(
    mat_code: str,
    mat_name: str,
    semi: str,
    category: str,
    pkg_type: str,
) -> Tuple[str, str]:
    """Return (usage_stage, section_slug) for a Master_BOM row."""
    # 1. Foam piece / inner filling (foam, cooling gel, microfiber filling)
    if semi == "فوم" or category == "قسم الفوم" or mat_code == "MAT-GEN-003":
        return "Foam Piece", "foam_injection"

    # 2. Inner cover
    if semi == "كسوة داخلية" or mat_code == "FAB-WHT-001":
        return "Inner Cover", "sewing_line"

    # 3. Bag packing (sewn carry bag: PVC, lining, piping, handle, bag zipper/thread, plastic bag handle)
    if (
        semi == "شنطة تعبئة"
        or pkg_type == "شنطة تعبئة"
        or (semi == "العبوة" and category in ("قسم القص", "قسم الخياطة"))
    ):
        sec = "packaging_general" if category == "قسم التعبئة" else "sewing_line"
        return "Bag Packing", sec

    # 4. Outer cover (fabric, zipper, slider, thread, elastic, velcro, clips, sewn HT label)
    if semi == "كسوة" or (semi == "بدون" and category in ("قسم القص", "قسم الخياطة")):
        return "Outer Cover", "sewing_line"

    # 5. Primary packaging & brochures (cartons, cellophane/laminate bags, brochures, stickers)
    return "Packaging", "packaging_general"


def _classify_material_subcategory(
    mat_code: str,
    mat_name: str,
    section_slug: str,
    usage_stage: str,
) -> str:
    """Return an isolated, inspector-friendly sub_category within each of the 4 factory sections."""
    name = mat_name.strip()

    if section_slug == "foam_injection":
        if mat_code in GEL_CODES or "جل" in name or "سيلكون" in name:
            return "Cooling Gel"
        if mat_code in RELEASE_CODES or "عازلة" in name or "شمع" in name:
            return "Mold Release & Auxiliaries"
        if mat_code == "MAT-GEN-003" or "فايبر" in name:
            return "Microfiber Filling"
        return "Foam Chemicals (Iso & Polyol)"

    if section_slug == "sewing_line":
        if usage_stage == "Inner Cover" or mat_code == "FAB-WHT-001":
            return "Inner Cover — Fabrics"
        if usage_stage == "Bag Packing":
            if mat_code in ("FAB-BLK-007", "FAB-GEN-002") or "قماش" in name or "مشمع" in name:
                return "Bag Packing — Fabrics & PVC"
            return "Bag Packing — Handles, Piping & Trims"
        # Outer Cover
        if mat_code.startswith("LBL-") or mat_code.startswith("THR-") or "خيط" in name or "قطان" in name or "ليبول" in name:
            return "Outer Cover — Threads & Labels"
        if (
            mat_code.startswith("ZIP-")
            or "سوستة" in name
            or "جرار" in name
            or "استك" in name
            or "اسكوتش" in name
            or "كلبس" in name
            or "حبل" in name
        ):
            return "Outer Cover — Zippers & Trims"
        return "Outer Cover — Fabrics"

    if section_slug == "packaging_general":
        if usage_stage == "Bag Packing" or mat_code == "PKG-GEN-005" or "يد شفاف" in name:
            return "Bag Packing — Handles & Accessories"
        if "برشور" in name or mat_code.startswith("PER-"):
            return "Brochures & Inserts"
        if "علب" in name:
            return "Product Boxes & Cartons"
        if "كيس" in name or "اكياس" in name or "كياس" in name or "سلوفان" in name:
            return "Packing Bags & Cellophane"
        if "استيكر" in name or "ليبول" in name or mat_code.startswith("LBL-"):
            return "Labels & Stickers"
        return "General Packaging"

    # shoes_line
    return "Shoes Components"


def _classify_shoe_row(mat_code: str, mat_name: str, semi: str) -> Tuple[str, str]:
    """Return (usage_stage, sub_category) for a shoe BOM row."""
    name = mat_name.strip()
    if (
        semi == "العبوة"
        or mat_code.startswith("PKG-")
        or mat_code.startswith("LBL-")
        or mat_code in ("MAT-GEN-015", "MAT-HT-004", "FAB-BLK-007")
        or "علبة" in name
        or "ليبول" in name
        or "كارت" in name
        or "ورق زبدة" in name
    ):
        return "Packaging & Labels", "Shoes — Labels & Packaging"

    if (
        mat_code in ("FOM-BLK-001", "FOM-GEN-010", "FOM-GEN-011", "FOM-RED-001", "MAT-GEN-014")
        or "كولة" in name
        or "فنش" in name
        or "اسيتون" in name
    ):
        return "Adhesives & Finishing", "Shoes — Adhesives & Finishing"

    if (
        mat_code in ("MAT-HT-003", "MAT-GEN-008", "MAT-GEN-006", "MAT-GEN-007", "MAT-GEN-011", "MAT-GEN-013")
        or "نعل" in name
        or "بورى" in name
        or "بوري" in name
        or "باطس" in name
    ):
        return "Sole & Insole", "Shoes — Soles & Insoles"

    if (
        mat_code in ("FAB-BLK-016", "FAB-GRY-001", "MAT-GEN-009")
        or "اسفنج" in name
        or "سيليا" in name
        or "اسبن" in name
    ):
        return "Shoes Upper & Lining", "Shoes — Linings & Padding"

    if (
        mat_code.startswith("THR-")
        or mat_code in ("FAB-BLK-002", "FAB-BLK-008", "FAB-BLK-009", "FAB-BLK-013", "FAB-BLK-015", "FAB-GEN-007", "MAT-GEN-005", "MAT-GEN-010", "MAT-GEN-012")
        or "اسكوتش" in name
        or "خيط" in name
        or "مسمار" in name
        or "حلقة" in name
        or "بكر" in name
        or "كلبس" in name
        or "حبل" in name
    ):
        return "Fasteners & Stitching", "Shoes — Fasteners, Threads & Hardware"

    return "Shoes Upper & Lining", "Shoes — Uppers & Leathers"


def _upsert_material(
    conn: sqlite3.Connection,
    *,
    code: str,
    name: str,
    unit: str,
    section_slug: str,
    sub_category: str,
) -> Tuple[int, bool]:
    """Idempotently upsert a raw_materials record by code. Returns (id, created)."""
    cur = conn.cursor()
    row = cur.execute("SELECT id FROM raw_materials WHERE code = ?", (code,)).fetchone()
    now_iso = datetime.now(timezone.utc).isoformat()
    if row is not None:
        cur.execute(
            """
            UPDATE raw_materials
            SET name = ?, section_slug = ?, sub_category = ?, updated_at = ?
            WHERE id = ?
            """,
            (name, section_slug, sub_category, now_iso, int(row["id"])),
        )
        return int(row["id"]), False

    cur.execute(
        """
        INSERT INTO raw_materials (
            code, name, category, supplier, unit, notes,
            section_slug, sub_category, specs_json, photo_path, is_active, created_at, updated_at
        )
        VALUES (?, ?, 'Both', '', ?, '', ?, ?, '{}', NULL, 1, ?, ?)
        """,
        (code, name, unit, section_slug, sub_category, now_iso, now_iso),
    )
    return int(cur.lastrowid), True


def _qty_to_grams(qty: Optional[float], unit: str) -> Optional[float]:
    if qty is None:
        return None
    if unit == "kg":
        return round(qty * 1000.0, 2)
    if unit == "g":
        return round(qty, 2)
    return None


def _backfill_missing_specs(
    conn: sqlite3.Connection,
    model_code: str,
    agg_items: List[Dict[str, Any]],
) -> int:
    """Fill ONLY missing/empty fields in product_specifications from the product's BOM."""
    cur = conn.cursor()
    row = cur.execute(
        "SELECT * FROM product_specifications WHERE model_code = ?",
        (model_code,),
    ).fetchone()

    now_iso = datetime.now(timezone.utc).isoformat()
    if row is None:
        cur.execute(
            "INSERT INTO product_specifications (model_code, updated_at) VALUES (?, ?)",
            (model_code, now_iso),
        )
        row = cur.execute(
            "SELECT * FROM product_specifications WHERE model_code = ?",
            (model_code,),
        ).fetchone()

    existing = dict(row)

    # Extract derived values from BOM items
    iso_g = 0.0
    poly_g = 0.0
    gel_parts: List[str] = []
    outer_cover_parts: List[str] = []
    inner_cover_parts: List[str] = []
    bag_materials: List[str] = []
    bag_details_parts: List[str] = []
    packaging_parts: List[str] = []
    has_pvc_bag = False
    has_box_handle = False
    has_box = False

    for item in agg_items:
        code = item["code"]
        name = item["name"]
        stage = item["usage_stage"]
        qty = item["qty"]
        unit = item["unit"]
        qty_str = f"{qty:g} {unit}" if qty is not None else unit

        if stage == "Foam Piece":
            g_val = _qty_to_grams(qty, unit)
            if code in ISO_FOAM_CODES and g_val is not None:
                iso_g += g_val
            elif code in POLYOL_FOAM_CODES and g_val is not None:
                poly_g += g_val
            elif code in GEL_CODES or "جل" in name:
                gel_parts.append(f"{name} ({qty_str})")
        elif stage == "Outer Cover":
            outer_cover_parts.append(f"{name} ({qty_str})")
        elif stage == "Inner Cover":
            inner_cover_parts.append(f"{name} ({qty_str})")
        elif stage == "Bag Packing":
            bag_details_parts.append(f"{name} ({qty_str})")
            if code in ("FAB-GEN-002", "FAB-BLK-007") or "مشمع" in name or "قماش شنط" in name:
                has_pvc_bag = True
                bag_materials.append(name)
            elif code == "PKG-GEN-005":
                has_box_handle = True
        elif stage == "Packaging":
            packaging_parts.append(f"{name} ({qty_str})")
            if "علب" in name:
                has_box = True

    updates: Dict[str, Any] = {}

    def _is_empty(val: Any) -> bool:
        return val is None or str(val).strip() == ""

    # 1. Core & Foam weights
    if _is_empty(existing.get("isocyanate_weight_g")) and iso_g > 0:
        updates["isocyanate_weight_g"] = round(iso_g, 2)
    if _is_empty(existing.get("polyol_weight_g")) and poly_g > 0:
        updates["polyol_weight_g"] = round(poly_g, 2)

    final_iso = updates.get("isocyanate_weight_g", existing.get("isocyanate_weight_g"))
    final_poly = updates.get("polyol_weight_g", existing.get("polyol_weight_g"))
    if _is_empty(existing.get("total_raw_weight_g")) and final_iso and final_poly:
        updates["total_raw_weight_g"] = round(float(final_iso) + float(final_poly), 2)
    if _is_empty(existing.get("mixing_ratio")) and final_iso and final_poly and float(final_poly) > 0:
        ratio = round(float(final_iso) / float(final_poly), 4)
        updates["mixing_ratio"] = f"{ratio} ({float(final_iso):g}g : {float(final_poly):g}g)"

    if _is_empty(existing.get("cooling_gel")):
        if gel_parts:
            updates["cooling_gel"] = "Yes — " + " + ".join(gel_parts)
        else:
            updates["cooling_gel"] = "No"

    # 2. Outer Cover & Inner Cover
    if _is_empty(existing.get("outer_cover_components")) and outer_cover_parts:
        updates["outer_cover_components"] = " + ".join(outer_cover_parts)
    if _is_empty(existing.get("has_inner_cover")):
        updates["has_inner_cover"] = "Yes" if inner_cover_parts else "No"
    if _is_empty(existing.get("inner_cover_specs")) and inner_cover_parts:
        updates["inner_cover_specs"] = " + ".join(inner_cover_parts)

    # 3. Packing & Bag
    if _is_empty(existing.get("bag_type")):
        if has_pvc_bag:
            updates["bag_type"] = "PVC Carry Bag (شنطة تعبئة PVC)"
        elif has_box and has_box_handle:
            updates["bag_type"] = "Product Box with Plastic Handle (علبة بيد بلاستيك)"
        elif has_box:
            updates["bag_type"] = "Product Box / Cellophane (علبة + سلوفان)"
        elif packaging_parts:
            updates["bag_type"] = "Cellophane / Packing Bag (كيس تعبئة)"

    if _is_empty(existing.get("bag_material")):
        if bag_materials:
            updates["bag_material"] = " + ".join(bag_materials)
        elif has_box_handle:
            updates["bag_material"] = "يد شفاف بلاستيك - علب وسادة"
        elif packaging_parts:
            updates["bag_material"] = " + ".join(
                p.split(" (")[0] for p in packaging_parts if "برشور" not in p
            )

    if _is_empty(existing.get("bag_details")):
        detail_lines = bag_details_parts + packaging_parts
        if detail_lines:
            updates["bag_details"] = " | ".join(detail_lines)

    if not updates:
        return 0

    updates["updated_at"] = now_iso
    set_clause = ", ".join(f"{k} = ?" for k in updates.keys())
    cur.execute(
        f"UPDATE product_specifications SET {set_clause} WHERE model_code = ?",
        (*updates.values(), model_code),
    )
    return len(updates) - 1  # exclude updated_at


def seed_boms(xlsx_path: Path, dry_run: bool = False) -> Dict[str, Any]:
    init_db()
    wb = openpyxl.load_workbook(xlsx_path, data_only=True)
    if "Master_BOM" not in wb.sheetnames:
        raise ValueError(f"Sheet 'Master_BOM' not found in {xlsx_path}")

    ws = wb["Master_BOM"]
    excel_prods: Dict[str, List[Tuple[Any, ...]]] = defaultdict(list)
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not row[0]:
            continue
        excel_prods[str(row[0]).strip()].append(row)

    by_base: Dict[str, List[str]] = defaultdict(list)
    for ex_code in excel_prods:
        by_base[_base_product_code(ex_code)].append(ex_code)

    conn = get_conn()
    db_models = [
        r["code"]
        for r in conn.execute("SELECT code FROM product_models ORDER BY code").fetchall()
    ]

    # Pick one color variant per Inspecto product (preferring the base code without color suffix)
    matched: Dict[str, str] = {}
    unmatched_db: List[str] = []
    for db_code in db_models:
        if db_code in by_base:
            variants = sorted(
                by_base[db_code],
                key=lambda x: (0 if x.upper() == db_code else 1, x),
            )
            matched[db_code] = variants[0]
        elif db_code in EXCEL_ALIAS_MAP and EXCEL_ALIAS_MAP[db_code] in excel_prods:
            matched[db_code] = EXCEL_ALIAS_MAP[db_code]
        else:
            unmatched_db.append(db_code)

    materials_created = 0
    materials_updated = 0
    total_links = 0
    specs_fields_filled = 0
    products_specs_updated = 0
    stage_counts: Dict[str, int] = defaultdict(int)
    subcategory_counts: Dict[Tuple[str, str], int] = defaultdict(int)

    mat_model = MaterialModel.create_instance()
    seen_mat_codes: Dict[str, int] = {}

    try:
        # Also categorize any pre-existing uncategorized foam materials (e.g. '3000' Polyol 3000)
        if not dry_run:
            conn.execute(
                """
                UPDATE raw_materials
                SET sub_category = 'Foam Chemicals (Iso & Polyol)'
                WHERE section_slug = 'foam_injection' AND (sub_category IS NULL OR TRIM(sub_category) = '')
                """
            )

        for db_code, ex_code in sorted(matched.items()):
            rows = excel_prods[ex_code]

            # Aggregate rows by (clean_mat_code, usage_stage) so duplicate sewing/thread lines sum cleanly
            agg: Dict[Tuple[str, str], Dict[str, Any]] = {}
            for r in rows:
                raw_mat_code = str(r[5] or "").strip()
                mat_name = str(r[6] or "").strip()
                if not raw_mat_code or not mat_name:
                    continue

                fixed_code = MATERIAL_CODE_FIXES_BY_NAME.get(mat_name, raw_mat_code)
                clean_mat_code = _clean_code(fixed_code)
                if not clean_mat_code:
                    continue

                semi = str(r[7] or "").strip()
                cat = str(r[8] or "").strip()
                unit = _normalize_unit(r[9])
                qty_raw = r[10]
                qty = float(qty_raw) if qty_raw is not None and str(qty_raw).strip() != "" else None
                notes_parts = [p for p in [str(r[14] or "").strip()] if p]
                pkg_type = str(r[15] or "").strip()

                usage_stage, section_slug = _classify_row(
                    clean_mat_code, mat_name, semi, cat, pkg_type
                )
                sub_category = _classify_material_subcategory(
                    clean_mat_code, mat_name, section_slug, usage_stage
                )

                key = (clean_mat_code, usage_stage)
                if key not in agg:
                    agg[key] = {
                        "code": clean_mat_code,
                        "name": mat_name,
                        "unit": unit,
                        "section_slug": section_slug,
                        "sub_category": sub_category,
                        "usage_stage": usage_stage,
                        "qty": qty,
                        "notes": notes_parts,
                    }
                else:
                    if qty is not None:
                        prev = agg[key]["qty"] or 0.0
                        agg[key]["qty"] = round(prev + qty, 6)
                    for np in notes_parts:
                        if np not in agg[key]["notes"]:
                            agg[key]["notes"].append(np)

            bom_items: List[Dict[str, Any]] = []
            for item in agg.values():
                if not dry_run:
                    if item["code"] not in seen_mat_codes:
                        mat_id, created = _upsert_material(
                            conn,
                            code=item["code"],
                            name=item["name"],
                            unit=item["unit"],
                            section_slug=item["section_slug"],
                            sub_category=item["sub_category"],
                        )
                        seen_mat_codes[item["code"]] = mat_id
                        subcategory_counts[(item["section_slug"], item["sub_category"])] += 1
                        if created:
                            materials_created += 1
                        else:
                            materials_updated += 1
                    mat_id = seen_mat_codes[item["code"]]
                else:
                    mat_id = 0

                qty_val = round(item["qty"], 6) if item["qty"] is not None else None
                bom_items.append(
                    {
                        "materialId": mat_id,
                        "usageStage": item["usage_stage"],
                        "qtyPerUnit": qty_val,
                        "unit": item["unit"],
                        "notes": "; ".join(item["notes"]),
                    }
                )
                stage_counts[item["usage_stage"]] += 1

            if not dry_run:
                filled = _backfill_missing_specs(conn, db_code, list(agg.values()))
                if filled > 0:
                    products_specs_updated += 1
                    specs_fields_filled += filled
                conn.commit()
                mat_model.replace_product_bom(db_code, bom_items)

            total_links += len(bom_items)

        # ---- Shoes Section: deduplicate size variants, create products, pull all shoe materials ----
        shoe_variants_by_base: Dict[str, List[str]] = defaultdict(list)
        for ex_code, ex_rows in excel_prods.items():
            base = _base_product_code(ex_code)
            if base in SHOE_CATALOG or any(str(r[8] or "").strip() == "قسم الأحذية" for r in ex_rows):
                shoe_variants_by_base[base].append(ex_code)

        shoes_seeded = 0
        shoe_links_total = 0
        now_iso = datetime.now(timezone.utc).isoformat()

        for base_code in sorted(shoe_variants_by_base.keys()):
            variants = sorted(shoe_variants_by_base[base_code])
            rep_code = variants[0]
            rep_rows = excel_prods[rep_code]

            # Collect unique sizes & colors across all variants of this shoe model
            sizes = sorted(
                {
                    str(excel_prods[v][0][4] or "").strip()
                    for v in variants
                    if str(excel_prods[v][0][4] or "").strip() not in ("", "بدون")
                },
                key=lambda s: (0, int(s)) if s.isdigit() else (1, s),
            )
            colors = sorted(
                {
                    str(excel_prods[v][0][3] or "").strip()
                    for v in variants
                    if str(excel_prods[v][0][3] or "").strip() not in ("", "بدون")
                }
            )

            default_en, default_ar = SHOE_CATALOG.get(
                base_code, (base_code, str(rep_rows[0][1] or "").strip())
            )

            agg_shoe: Dict[Tuple[str, str], Dict[str, Any]] = {}
            for r in rep_rows:
                raw_mat_code = str(r[5] or "").strip()
                mat_name = str(r[6] or "").strip()
                if not raw_mat_code or not mat_name:
                    continue
                clean_mat_code = _clean_code(raw_mat_code)
                if not clean_mat_code:
                    continue
                semi = str(r[7] or "").strip()
                unit = _normalize_unit(r[9])
                qty_raw = r[10]
                qty = float(qty_raw) if qty_raw is not None and str(qty_raw).strip() != "" else None
                notes_parts = [p for p in [str(r[14] or "").strip()] if p]

                usage_stage, sub_category = _classify_shoe_row(clean_mat_code, mat_name, semi)
                key = (clean_mat_code, usage_stage)
                if key not in agg_shoe:
                    agg_shoe[key] = {
                        "code": clean_mat_code,
                        "name": mat_name,
                        "unit": unit,
                        "section_slug": "shoes_line",
                        "sub_category": sub_category,
                        "usage_stage": usage_stage,
                        "qty": qty,
                        "notes": notes_parts,
                    }
                else:
                    if qty is not None:
                        prev = agg_shoe[key]["qty"] or 0.0
                        agg_shoe[key]["qty"] = round(prev + qty, 6)

            if not dry_run:
                conn.execute(
                    """
                    INSERT INTO product_models (code, material, name_en, name_ar, std_box_qty, category_slug, brand, is_active)
                    VALUES (?, 'Leather / Footwear', ?, ?, NULL, 'shoes', 'HT Medical', 1)
                    ON CONFLICT(code) DO UPDATE SET
                        name_en = excluded.name_en,
                        name_ar = excluded.name_ar,
                        category_slug = 'shoes',
                        is_active = 1
                    """,
                    (base_code, default_en, default_ar),
                )

                upper_items = [
                    i["name"] for i in agg_shoe.values() if i["usage_stage"] == "Shoes Upper & Lining"
                ]
                sole_items = [
                    i["name"] for i in agg_shoe.values() if i["usage_stage"] == "Sole & Insole"
                ]
                pkg_items = [
                    i["name"] for i in agg_shoe.values() if i["usage_stage"] == "Packaging & Labels"
                ]
                sizes_text = f"Sizes: {', '.join(sizes)}" if sizes else ""

                conn.execute(
                    """
                    INSERT INTO product_specifications (
                        model_code, outer_cover_components, outer_cover_details,
                        available_colors, primary_packaging, extra_notes, updated_at
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(model_code) DO UPDATE SET
                        outer_cover_components = CASE WHEN TRIM(outer_cover_components) = '' THEN excluded.outer_cover_components ELSE outer_cover_components END,
                        outer_cover_details = CASE WHEN TRIM(outer_cover_details) = '' THEN excluded.outer_cover_details ELSE outer_cover_details END,
                        available_colors = CASE WHEN TRIM(available_colors) = '' THEN excluded.available_colors ELSE available_colors END,
                        primary_packaging = CASE WHEN TRIM(primary_packaging) = '' THEN excluded.primary_packaging ELSE primary_packaging END,
                        extra_notes = CASE WHEN TRIM(extra_notes) = '' THEN excluded.extra_notes ELSE extra_notes END,
                        updated_at = excluded.updated_at
                    """,
                    (
                        base_code,
                        " + ".join(upper_items),
                        "Sole & Insole: " + " + ".join(sole_items) if sole_items else "",
                        " - ".join(colors),
                        " + ".join(pkg_items),
                        sizes_text,
                        now_iso,
                    ),
                )

            shoe_bom_items: List[Dict[str, Any]] = []
            for item in agg_shoe.values():
                if not dry_run:
                    # Put all shoe-exclusive materials (plus SHOE_PRIMARY_CODES) into shoes_line;
                    # preserve already-seeded sewing_line trims so we don't move shared pillow/seat trims out of sewing_line.
                    if item["code"] not in seen_mat_codes or item["code"] in SHOE_PRIMARY_CODES:
                        mat_id, created = _upsert_material(
                            conn,
                            code=item["code"],
                            name=item["name"],
                            unit=item["unit"],
                            section_slug="shoes_line",
                            sub_category=item["sub_category"],
                        )
                        seen_mat_codes[item["code"]] = mat_id
                        subcategory_counts[("shoes_line", item["sub_category"])] += 1
                        if created:
                            materials_created += 1
                        else:
                            materials_updated += 1
                    mat_id = seen_mat_codes[item["code"]]
                else:
                    mat_id = 0

                qty_val = round(item["qty"], 6) if item["qty"] is not None else None
                shoe_bom_items.append(
                    {
                        "materialId": mat_id,
                        "usageStage": item["usage_stage"],
                        "qtyPerUnit": qty_val,
                        "unit": item["unit"],
                        "notes": "; ".join(item["notes"]),
                    }
                )
                stage_counts[item["usage_stage"]] += 1

            if not dry_run:
                conn.commit()
                mat_model.replace_product_bom(base_code, shoe_bom_items)

            shoes_seeded += 1
            shoe_links_total += len(shoe_bom_items)
            total_links += len(shoe_bom_items)
    finally:
        conn.close()

    return {
        "matchedCount": len(matched),
        "shoesSeeded": shoes_seeded,
        "shoeBomLinks": shoe_links_total,
        "totalDbProducts": len(db_models),
        "unmatchedDbProducts": unmatched_db,
        "materialsCreated": materials_created,
        "materialsUpdated": materials_updated,
        "totalBomLinks": total_links,
        "stageCounts": dict(stage_counts),
        "subcategoryCounts": {f"{k[0]} :: {k[1]}": v for k, v in sorted(subcategory_counts.items())},
        "productsSpecsUpdated": products_specs_updated,
        "specsFieldsFilled": specs_fields_filled,
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Idempotently import HT Medical product BOMs, categorized materials, and backfill missing specs."
    )
    parser.add_argument(
        "xlsx_path",
        nargs="?",
        type=Path,
        default=BACKEND_ROOT.parent / "HT Medical M.BOM Semi.xlsx",
        help="Path to HT Medical M.BOM Semi.xlsx",
    )
    parser.add_argument("--dry-run", action="store_true", help="Parse and report without writing to DB")
    args = parser.parse_args()

    xlsx_path: Path = args.xlsx_path.expanduser().resolve()
    if not xlsx_path.exists():
        print(f"Error: file not found: {xlsx_path}", file=sys.stderr)
        return 1

    res = seed_boms(xlsx_path, dry_run=args.dry_run)
    print(f"Matched Inspecto products: {res['matchedCount']} / {res['totalDbProducts']}")
    print(
        f"Materials created: {res['materialsCreated']} | updated: {res['materialsUpdated']}"
    )
    print(f"Total BOM links written: {res['totalBomLinks']}")
    print(f"Specs backfilled: {res['specsFieldsFilled']} fields across {res['productsSpecsUpdated']} products")
    print(f"Links by stage: {res['stageCounts']}")
    print("Materials by section :: sub_category:")
    for k, v in res["subcategoryCounts"].items():
        print(f"  {k}: {v}")
    print(f"Unmatched Inspecto products ({len(res['unmatchedDbProducts'])}): {res['unmatchedDbProducts']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
