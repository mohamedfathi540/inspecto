"""SQLite Repository for Product Categories, Full Specifications, and Photos."""

import json
import re
import sqlite3
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from ..database import get_conn


def _clean_model_code(raw: str) -> str:
    return re.sub(r"[^A-Z0-9_-]", "", (raw or "").strip().upper())


def _parse_json_dict(raw: Optional[str]) -> Dict[str, Any]:
    if not raw:
        return {}
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, dict) else {}
    except Exception:
        return {}


def _media_url(file_path: Optional[str]) -> Optional[str]:
    if not file_path:
        return None
    clean = str(file_path).lstrip("/")
    return f"/api/v1/media/{clean}"


def _row_to_photo(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": int(row["id"]),
        "modelCode": row["model_code"],
        "url": _media_url(row["file_path"]) or "",
        "caption": row["caption"] or "",
        "isPrimary": bool(row["is_primary"]),
        "sortOrder": int(row["sort_order"]),
        "uploadedBy": row["uploaded_by"] or "",
        "createdAt": row["created_at"],
    }


def _row_to_spec(row: Optional[sqlite3.Row]) -> Dict[str, Any]:
    if row is None:
        return {
            "isocyanateWeightG": None,
            "polyolWeightG": None,
            "totalRawWeightG": None,
            "mixingRatio": "",
            "coolingGel": "",
            "outerCoverComponents": "",
            "outerCoverDetails": "",
            "hasInnerCover": "",
            "innerCoverSpecs": "",
            "dimensionsCm": "",
            "cartonDimensionsCm": "",
            "netWeightSpec": "",
            "grossWeightSpec": "",
            "availableColors": "",
            "compressionSpec": "",
            "reboundTimeSpec": "",
            "gs1Barcode": "",
            "descriptionAr": "",
            "descriptionEn": "",
            "intendedUseAr": "",
            "intendedUseEn": "",
            "contraindications": "",
            "warranty": "",
            "deviceClassification": "",
            "standardsCompliance": "",
            "primaryPackaging": "",
            "boxContents": "",
            "bagType": "",
            "bagDimensionsCm": "",
            "bagMaterial": "",
            "bagDetails": "",
            "washingInstructions": "",
            "warningLabels": "",
            "extraNotes": "",
            "customFields": {},
            "updatedAt": None,
        }
    return {
        "isocyanateWeightG": row["isocyanate_weight_g"],
        "polyolWeightG": row["polyol_weight_g"],
        "totalRawWeightG": row["total_raw_weight_g"],
        "mixingRatio": row["mixing_ratio"] or "",
        "coolingGel": row["cooling_gel"] or "",
        "outerCoverComponents": row["outer_cover_components"] or "",
        "outerCoverDetails": row["outer_cover_details"] or "",
        "hasInnerCover": row["has_inner_cover"] or "",
        "innerCoverSpecs": row["inner_cover_specs"] or "",
        "dimensionsCm": row["dimensions_cm"] or "",
        "cartonDimensionsCm": row["carton_dimensions_cm"] or "",
        "netWeightSpec": row["net_weight_spec"] or "",
        "grossWeightSpec": row["gross_weight_spec"] or "",
        "availableColors": row["available_colors"] or "",
        "compressionSpec": row["compression_spec"] or "",
        "reboundTimeSpec": row["rebound_time_spec"] or "",
        "gs1Barcode": row["gs1_barcode"] or "",
        "descriptionAr": row["description_ar"] or "",
        "descriptionEn": row["description_en"] or "",
        "intendedUseAr": row["intended_use_ar"] or "",
        "intendedUseEn": row["intended_use_en"] or "",
        "contraindications": row["contraindications"] or "",
        "warranty": row["warranty"] or "",
        "deviceClassification": row["device_classification"] or "",
        "standardsCompliance": row["standards_compliance"] or "",
        "primaryPackaging": row["primary_packaging"] or "",
        "boxContents": row["box_contents"] or "",
        "bagType": (row["bag_type"] if "bag_type" in row.keys() and row["bag_type"] else ""),
        "bagDimensionsCm": (row["bag_dimensions_cm"] if "bag_dimensions_cm" in row.keys() and row["bag_dimensions_cm"] else ""),
        "bagMaterial": (row["bag_material"] if "bag_material" in row.keys() and row["bag_material"] else ""),
        "bagDetails": (row["bag_details"] if "bag_details" in row.keys() and row["bag_details"] else ""),
        "washingInstructions": row["washing_instructions"] or "",
        "warningLabels": row["warning_labels"] or "",
        "extraNotes": row["extra_notes"] or "",
        "customFields": _parse_json_dict(row["custom_fields_json"]),
        "updatedAt": row["updated_at"],
    }


def _fetch_bom_for_model(conn: sqlite3.Connection, model_code: str) -> List[Dict[str, Any]]:
    rows = conn.execute(
        """
        SELECT l.id, l.model_code, l.material_id, l.usage_stage, l.qty_per_unit, l.unit, l.notes,
               rm.code AS material_code, rm.name AS material_name, rm.section_slug, rm.supplier
        FROM product_material_links l
        JOIN raw_materials rm ON rm.id = l.material_id
        WHERE l.model_code = ?
        ORDER BY l.usage_stage ASC, rm.name ASC
        """,
        (model_code,),
    ).fetchall()
    return [
        {
            "id": int(r["id"]),
            "modelCode": r["model_code"],
            "materialId": int(r["material_id"]),
            "materialCode": r["material_code"],
            "materialName": r["material_name"],
            "sectionSlug": r["section_slug"] or "foam_injection",
            "supplier": r["supplier"] or "",
            "usageStage": r["usage_stage"] or "",
            "qtyPerUnit": r["qty_per_unit"],
            "unit": r["unit"] or "",
            "notes": r["notes"] or "",
        }
        for r in rows
    ]


class SpecModel:
    """Repository for product_categories, product_specifications, and product_photos."""

    @classmethod
    def create_instance(cls) -> "SpecModel":
        return cls()

    def category_exists(self, slug: str) -> bool:
        conn = get_conn()
        row = conn.execute("SELECT 1 FROM product_categories WHERE slug = ?", (slug,)).fetchone()
        conn.close()
        return row is not None

    def list_categories_with_counts(self) -> List[Dict[str, Any]]:
        conn = get_conn()
        rows = conn.execute(
            """
            SELECT c.slug, c.name_en, c.name_ar, c.description, c.cover_photo, c.sort_order,
                   COUNT(m.code) AS models_count
            FROM product_categories c
            LEFT JOIN product_models m ON m.category_slug = c.slug AND COALESCE(m.is_active, 1) = 1
            GROUP BY c.slug
            ORDER BY c.sort_order ASC, c.name_en ASC
            """
        ).fetchall()
        conn.close()
        return [
            {
                "slug": r["slug"],
                "nameEn": r["name_en"],
                "nameAr": r["name_ar"],
                "description": r["description"] or "",
                "coverPhoto": _media_url(r["cover_photo"]),
                "sortOrder": int(r["sort_order"]),
                "modelsCount": int(r["models_count"]),
            }
            for r in rows
        ]

    def list_products(
        self,
        category_slug: Optional[str] = None,
        material: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        clauses: List[str] = []
        params: List[Any] = []

        if category_slug and category_slug.lower() != "all":
            if category_slug == "uncategorized":
                clauses.append("m.category_slug IS NULL")
            else:
                clauses.append("m.category_slug = ?")
                params.append(category_slug.strip().lower())

        if material and material.lower() != "all":
            clauses.append("LOWER(m.material) = LOWER(?)")
            params.append(material.strip())

        if search and search.strip():
            like = f"%{search.strip()}%"
            clauses.append("(m.code LIKE ? OR m.name_en LIKE ? OR m.name_ar LIKE ? OR m.material LIKE ?)")
            params.extend([like, like, like, like])

        where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        conn = get_conn()
        rows = conn.execute(
            f"""
            SELECT
                m.code,
                m.category_slug,
                m.material,
                COALESCE(m.brand, 'HT Medical') AS brand,
                m.name_en,
                m.name_ar,
                m.std_box_qty,
                CASE WHEN s.model_code IS NOT NULL THEN 1 ELSE 0 END AS has_full_spec,
                COALESCE(s.dimensions_cm, '') AS dimensions_cm,
                COALESCE(s.net_weight_spec, '') AS net_weight_spec,
                (
                    SELECT p.file_path
                    FROM product_photos p
                    WHERE p.model_code = m.code
                    ORDER BY p.is_primary DESC, p.sort_order ASC, p.id ASC
                    LIMIT 1
                ) AS primary_photo_path,
                (
                    SELECT GROUP_CONCAT(DISTINCT b.brand)
                    FROM product_brochures b
                    WHERE b.model_code = m.code AND b.is_current = 1
                ) AS brochure_brands_csv
            FROM product_models m
            LEFT JOIN product_specifications s ON s.model_code = m.code
            {where_sql}
            ORDER BY m.code ASC
            """,
            params,
        ).fetchall()
        conn.close()
        return [
            {
                "code": r["code"],
                "categorySlug": r["category_slug"],
                "material": r["material"],
                "brand": r["brand"],
                "nameEn": r["name_en"],
                "nameAr": r["name_ar"] or "",
                "stdBoxQty": int(r["std_box_qty"]) if r["std_box_qty"] is not None else None,
                "primaryPhotoUrl": _media_url(r["primary_photo_path"]),
                "hasFullSpec": bool(r["has_full_spec"]),
                "dimensionsCm": r["dimensions_cm"] or "",
                "netWeightSpec": r["net_weight_spec"] or "",
                "brochureBrands": sorted(r["brochure_brands_csv"].split(",")) if r["brochure_brands_csv"] else [],
            }
            for r in rows
        ]

    def get_product_full_detail(self, model_code: str) -> Optional[Dict[str, Any]]:
        clean = _clean_model_code(model_code)
        if not clean:
            return None
        conn = get_conn()
        model_row = conn.execute("SELECT * FROM product_models WHERE code = ?", (clean,)).fetchone()
        if not model_row:
            conn.close()
            return None
        spec_row = conn.execute(
            "SELECT * FROM product_specifications WHERE model_code = ?", (clean,)
        ).fetchone()
        photo_rows = conn.execute(
            """
            SELECT * FROM product_photos
            WHERE model_code = ?
            ORDER BY is_primary DESC, sort_order ASC, id ASC
            """,
            (clean,),
        ).fetchall()
        bom_items = _fetch_bom_for_model(conn, clean)
        conn.close()

        keys = model_row.keys()
        return {
            "code": model_row["code"],
            "categorySlug": model_row["category_slug"] if "category_slug" in keys else None,
            "material": model_row["material"],
            "brand": (model_row["brand"] if "brand" in keys and model_row["brand"] else "HT Medical"),
            "nameEn": model_row["name_en"],
            "nameAr": model_row["name_ar"] or "",
            "stdBoxQty": int(model_row["std_box_qty"]) if model_row["std_box_qty"] is not None else None,
            "isActive": bool(model_row["is_active"]) if "is_active" in keys else True,
            "spec": _row_to_spec(spec_row),
            "photos": [_row_to_photo(p) for p in photo_rows],
            "materials": bom_items,
        }

    def upsert_product_and_spec(
        self,
        model_code: str,
        *,
        material: str,
        name_en: str,
        name_ar: str = "",
        std_box_qty: Optional[int] = None,
        category_slug: Optional[str] = None,
        brand: str = "HT Medical",
        is_active: bool = True,
        spec_data: Optional[Dict[str, Any]] = None,
        preserve_existing_on_empty: bool = False,
    ) -> Dict[str, Any]:
        clean = _clean_model_code(model_code)
        if not clean:
            raise ValueError("Model code must contain alphanumeric characters")

        now_iso = datetime.now(timezone.utc).isoformat()
        conn = get_conn()
        try:
            cur = conn.cursor()
            existing_model = cur.execute(
                "SELECT * FROM product_models WHERE code = ?", (clean,)
            ).fetchone()

            if existing_model and preserve_existing_on_empty:
                final_material = material or existing_model["material"]
                final_name_en = name_en.strip() if name_en and name_en.strip() else existing_model["name_en"]
                final_name_ar = name_ar.strip() if name_ar and name_ar.strip() else (existing_model["name_ar"] or "")
                final_std_qty = std_box_qty if std_box_qty is not None else existing_model["std_box_qty"]
                final_cat = category_slug or existing_model["category_slug"]
                final_brand = brand.strip() if brand and brand.strip() else (existing_model["brand"] or "HT Medical")
            else:
                final_material = material
                final_name_en = name_en.strip()
                final_name_ar = name_ar.strip()
                final_std_qty = std_box_qty
                final_cat = category_slug
                final_brand = (brand or "HT Medical").strip() or "HT Medical"

            cur.execute(
                """
                INSERT INTO product_models (code, material, name_en, name_ar, std_box_qty, category_slug, brand, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(code) DO UPDATE SET
                    material = excluded.material,
                    name_en = excluded.name_en,
                    name_ar = excluded.name_ar,
                    std_box_qty = excluded.std_box_qty,
                    category_slug = excluded.category_slug,
                    brand = excluded.brand,
                    is_active = excluded.is_active
                """,
                (
                    clean,
                    final_material,
                    final_name_en,
                    final_name_ar,
                    final_std_qty,
                    final_cat,
                    final_brand,
                    1 if is_active else 0,
                ),
            )

            existing_spec_row = cur.execute(
                "SELECT * FROM product_specifications WHERE model_code = ?", (clean,)
            ).fetchone()
            existing_spec = _row_to_spec(existing_spec_row) if existing_spec_row else _row_to_spec(None)
            incoming = spec_data or {}

            def _pick_num(key: str) -> Optional[float]:
                val = incoming.get(key)
                if val is None and preserve_existing_on_empty:
                    return existing_spec.get(key)
                return val

            def _pick_str(key: str) -> str:
                val = incoming.get(key)
                text = str(val).strip() if val is not None else ""
                if not text and preserve_existing_on_empty:
                    return str(existing_spec.get(key) or "")
                return text

            merged_custom = dict(existing_spec.get("customFields") or {}) if preserve_existing_on_empty else {}
            if isinstance(incoming.get("customFields"), dict):
                merged_custom.update(incoming["customFields"])

            cur.execute(
                """
                INSERT INTO product_specifications (
                    model_code,
                    isocyanate_weight_g, polyol_weight_g, total_raw_weight_g, mixing_ratio, cooling_gel,
                    outer_cover_components, outer_cover_details, has_inner_cover, inner_cover_specs,
                    dimensions_cm, carton_dimensions_cm, net_weight_spec, gross_weight_spec,
                    available_colors, compression_spec, rebound_time_spec, gs1_barcode,
                    description_ar, description_en, intended_use_ar, intended_use_en,
                    contraindications, warranty, device_classification, standards_compliance,
                    primary_packaging, box_contents, bag_type, bag_dimensions_cm, bag_material, bag_details,
                    washing_instructions, warning_labels,
                    extra_notes, custom_fields_json, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(model_code) DO UPDATE SET
                    isocyanate_weight_g = excluded.isocyanate_weight_g,
                    polyol_weight_g = excluded.polyol_weight_g,
                    total_raw_weight_g = excluded.total_raw_weight_g,
                    mixing_ratio = excluded.mixing_ratio,
                    cooling_gel = excluded.cooling_gel,
                    outer_cover_components = excluded.outer_cover_components,
                    outer_cover_details = excluded.outer_cover_details,
                    has_inner_cover = excluded.has_inner_cover,
                    inner_cover_specs = excluded.inner_cover_specs,
                    dimensions_cm = excluded.dimensions_cm,
                    carton_dimensions_cm = excluded.carton_dimensions_cm,
                    net_weight_spec = excluded.net_weight_spec,
                    gross_weight_spec = excluded.gross_weight_spec,
                    available_colors = excluded.available_colors,
                    compression_spec = excluded.compression_spec,
                    rebound_time_spec = excluded.rebound_time_spec,
                    gs1_barcode = excluded.gs1_barcode,
                    description_ar = excluded.description_ar,
                    description_en = excluded.description_en,
                    intended_use_ar = excluded.intended_use_ar,
                    intended_use_en = excluded.intended_use_en,
                    contraindications = excluded.contraindications,
                    warranty = excluded.warranty,
                    device_classification = excluded.device_classification,
                    standards_compliance = excluded.standards_compliance,
                    primary_packaging = excluded.primary_packaging,
                    box_contents = excluded.box_contents,
                    bag_type = excluded.bag_type,
                    bag_dimensions_cm = excluded.bag_dimensions_cm,
                    bag_material = excluded.bag_material,
                    bag_details = excluded.bag_details,
                    washing_instructions = excluded.washing_instructions,
                    warning_labels = excluded.warning_labels,
                    extra_notes = excluded.extra_notes,
                    custom_fields_json = excluded.custom_fields_json,
                    updated_at = excluded.updated_at
                """,
                (
                    clean,
                    _pick_num("isocyanateWeightG"),
                    _pick_num("polyolWeightG"),
                    _pick_num("totalRawWeightG"),
                    _pick_str("mixingRatio"),
                    _pick_str("coolingGel"),
                    _pick_str("outerCoverComponents"),
                    _pick_str("outerCoverDetails"),
                    _pick_str("hasInnerCover"),
                    _pick_str("innerCoverSpecs"),
                    _pick_str("dimensionsCm"),
                    _pick_str("cartonDimensionsCm"),
                    _pick_str("netWeightSpec"),
                    _pick_str("grossWeightSpec"),
                    _pick_str("availableColors"),
                    _pick_str("compressionSpec"),
                    _pick_str("reboundTimeSpec"),
                    _pick_str("gs1Barcode"),
                    _pick_str("descriptionAr"),
                    _pick_str("descriptionEn"),
                    _pick_str("intendedUseAr"),
                    _pick_str("intendedUseEn"),
                    _pick_str("contraindications"),
                    _pick_str("warranty"),
                    _pick_str("deviceClassification"),
                    _pick_str("standardsCompliance"),
                    _pick_str("primaryPackaging"),
                    _pick_str("boxContents"),
                    _pick_str("bagType"),
                    _pick_str("bagDimensionsCm"),
                    _pick_str("bagMaterial"),
                    _pick_str("bagDetails"),
                    _pick_str("washingInstructions"),
                    _pick_str("warningLabels"),
                    _pick_str("extraNotes"),
                    json.dumps(merged_custom, ensure_ascii=False),
                    now_iso,
                ),
            )
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

        return self.get_product_full_detail(clean)  # type: ignore[return-value]

    def has_photo_sha256(self, model_code: str, sha256_hex: str) -> bool:
        clean = _clean_model_code(model_code)
        conn = get_conn()
        row = conn.execute(
            "SELECT 1 FROM product_photos WHERE model_code = ? AND sha256 = ? LIMIT 1",
            (clean, sha256_hex),
        ).fetchone()
        conn.close()
        return row is not None

    def has_any_photo(self, model_code: str) -> bool:
        clean = _clean_model_code(model_code)
        conn = get_conn()
        row = conn.execute(
            "SELECT 1 FROM product_photos WHERE model_code = ? LIMIT 1",
            (clean,),
        ).fetchone()
        conn.close()
        return row is not None

    def add_photo(
        self,
        model_code: str,
        file_path: str,
        caption: str = "",
        is_primary: bool = False,
        uploaded_by: str = "",
        sha256_hex: str = "",
    ) -> Dict[str, Any]:
        clean = _clean_model_code(model_code)
        now_iso = datetime.now(timezone.utc).isoformat()
        conn = get_conn()
        try:
            cur = conn.cursor()
            existing_count = cur.execute(
                "SELECT COUNT(*) FROM product_photos WHERE model_code = ?", (clean,)
            ).fetchone()[0]
            make_primary = is_primary or existing_count == 0
            if make_primary:
                cur.execute(
                    "UPDATE product_photos SET is_primary = 0 WHERE model_code = ?", (clean,)
                )
            cur.execute(
                """
                INSERT INTO product_photos (
                    model_code, file_path, caption, is_primary, sort_order, uploaded_by, sha256, created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    clean,
                    file_path,
                    caption.strip(),
                    1 if make_primary else 0,
                    int(existing_count),
                    uploaded_by,
                    sha256_hex,
                    now_iso,
                ),
            )
            new_id = cur.lastrowid
            conn.commit()
            row = cur.execute("SELECT * FROM product_photos WHERE id = ?", (new_id,)).fetchone()
            return _row_to_photo(row)
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def set_primary_photo(self, model_code: str, photo_id: int) -> bool:
        clean = _clean_model_code(model_code)
        conn = get_conn()
        try:
            cur = conn.cursor()
            exists = cur.execute(
                "SELECT 1 FROM product_photos WHERE id = ? AND model_code = ?",
                (int(photo_id), clean),
            ).fetchone()
            if not exists:
                return False
            cur.execute("UPDATE product_photos SET is_primary = 0 WHERE model_code = ?", (clean,))
            cur.execute(
                "UPDATE product_photos SET is_primary = 1 WHERE id = ? AND model_code = ?",
                (int(photo_id), clean),
            )
            conn.commit()
            return True
        finally:
            conn.close()

    def delete_photo(self, model_code: str, photo_id: int) -> Optional[str]:
        clean = _clean_model_code(model_code)
        conn = get_conn()
        try:
            cur = conn.cursor()
            row = cur.execute(
                "SELECT file_path, is_primary FROM product_photos WHERE id = ? AND model_code = ?",
                (int(photo_id), clean),
            ).fetchone()
            if not row:
                return None
            file_path = row["file_path"]
            was_primary = bool(row["is_primary"])
            cur.execute("DELETE FROM product_photos WHERE id = ?", (int(photo_id),))
            if was_primary:
                next_row = cur.execute(
                    "SELECT id FROM product_photos WHERE model_code = ? ORDER BY sort_order ASC, id ASC LIMIT 1",
                    (clean,),
                ).fetchone()
                if next_row:
                    cur.execute(
                        "UPDATE product_photos SET is_primary = 1 WHERE id = ?",
                        (int(next_row["id"]),),
                    )
            conn.commit()
            return file_path
        finally:
            conn.close()
