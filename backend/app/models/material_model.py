"""SQLite Repository for 4-Section Factory Materials and Product BOM."""

import json
import re
import sqlite3
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from ..database import get_conn


def _clean_code(raw: str) -> str:
    return re.sub(r"[^A-Z0-9_-]", "", (raw or "").strip().upper())


def _clean_slug(raw: str) -> str:
    return re.sub(r"[^a-z0-9_-]", "", (raw or "").strip().lower())


def _parse_json(raw: Optional[str], fallback: Any) -> Any:
    if not raw:
        return fallback
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, type(fallback)) else fallback
    except Exception:
        return fallback


def _row_to_material(r: sqlite3.Row) -> Dict[str, Any]:
    keys = r.keys()
    photo_path = r["photo_path"] if "photo_path" in keys else None
    photo_url = f"/api/v1/media/{str(photo_path).lstrip('/')}" if photo_path else None
    return {
        "id": int(r["id"]),
        "code": r["code"],
        "name": r["name"],
        "category": r["category"] or "Both",
        "supplier": r["supplier"] or "",
        "unit": r["unit"] or "kg",
        "notes": r["notes"] or "",
        "sectionSlug": (r["section_slug"] if "section_slug" in keys and r["section_slug"] else "foam_injection"),
        "subCategory": (r["sub_category"] if "sub_category" in keys and r["sub_category"] else ""),
        "specs": _parse_json(r["specs_json"] if "specs_json" in keys else None, {}),
        "photoUrl": photo_url,
        "isActive": bool(r["is_active"]) if "is_active" in keys else True,
        "createdAt": r["created_at"],
        "updatedAt": (r["updated_at"] if "updated_at" in keys and r["updated_at"] else r["created_at"]),
    }


def _row_to_section(r: sqlite3.Row, count: int = 0) -> Dict[str, Any]:
    return {
        "slug": r["slug"],
        "nameEn": r["name_en"],
        "nameAr": r["name_ar"] or "",
        "description": r["description"] or "",
        "icon": r["icon"] or "Layers",
        "fieldSchema": _parse_json(r["field_schema_json"], []),
        "sortOrder": int(r["sort_order"]),
        "isActive": bool(r["is_active"]),
        "materialsCount": int(count),
    }


class MaterialModel:
    """Repository for factory_sections, raw_materials (shared), and product_material_links."""

    @classmethod
    def create_instance(cls) -> "MaterialModel":
        return cls()

    # -------------------- Factory Sections --------------------
    def list_sections_with_counts(self) -> List[Dict[str, Any]]:
        conn = get_conn()
        rows = conn.execute(
            """
            SELECT s.*, COUNT(m.id) AS materials_count
            FROM factory_sections s
            LEFT JOIN raw_materials m
              ON m.section_slug = s.slug AND COALESCE(m.is_active, 1) = 1
            GROUP BY s.slug
            ORDER BY s.sort_order ASC, s.name_en ASC
            """
        ).fetchall()
        conn.close()
        return [_row_to_section(r, int(r["materials_count"])) for r in rows]

    def get_section(self, slug: str) -> Optional[Dict[str, Any]]:
        clean = _clean_slug(slug)
        if not clean:
            return None
        conn = get_conn()
        row = conn.execute(
            """
            SELECT s.*, COUNT(m.id) AS materials_count
            FROM factory_sections s
            LEFT JOIN raw_materials m
              ON m.section_slug = s.slug AND COALESCE(m.is_active, 1) = 1
            WHERE s.slug = ?
            GROUP BY s.slug
            """,
            (clean,),
        ).fetchone()
        conn.close()
        return _row_to_section(row, int(row["materials_count"])) if row else None

    def upsert_section(
        self,
        *,
        slug: str,
        name_en: str,
        name_ar: str = "",
        description: str = "",
        icon: str = "Layers",
        field_schema: Optional[List[Dict[str, Any]]] = None,
        sort_order: int = 10,
        is_active: bool = True,
    ) -> Dict[str, Any]:
        clean = _clean_slug(slug)
        if not clean:
            raise ValueError("Invalid section slug")
        schema_json = json.dumps(field_schema or [], ensure_ascii=False)
        conn = get_conn()
        try:
            conn.execute(
                """
                INSERT INTO factory_sections (
                    slug, name_en, name_ar, description, icon, field_schema_json, sort_order, is_active
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(slug) DO UPDATE SET
                    name_en = excluded.name_en,
                    name_ar = excluded.name_ar,
                    description = excluded.description,
                    icon = excluded.icon,
                    field_schema_json = excluded.field_schema_json,
                    sort_order = excluded.sort_order,
                    is_active = excluded.is_active
                """,
                (
                    clean,
                    name_en.strip(),
                    name_ar.strip(),
                    description.strip(),
                    icon.strip() or "Layers",
                    schema_json,
                    int(sort_order),
                    1 if is_active else 0,
                ),
            )
            conn.commit()
        finally:
            conn.close()
        return self.get_section(clean)  # type: ignore[return-value]

    # -------------------- Raw Materials (Shared 4-Section) --------------------
    def list_materials(
        self,
        section_slug: Optional[str] = None,
        search: Optional[str] = None,
        include_inactive: bool = False,
    ) -> List[Dict[str, Any]]:
        clauses: List[str] = []
        params: List[Any] = []

        if section_slug and section_slug.lower() != "all":
            clauses.append("section_slug = ?")
            params.append(_clean_slug(section_slug))

        if not include_inactive:
            clauses.append("COALESCE(is_active, 1) = 1")

        if search and search.strip():
            like = f"%{search.strip()}%"
            clauses.append(
                "(code LIKE ? OR name LIKE ? OR supplier LIKE ? OR sub_category LIKE ? OR category LIKE ? OR notes LIKE ?)"
            )
            params.extend([like, like, like, like, like, like])

        where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        conn = get_conn()
        rows = conn.execute(
            f"SELECT * FROM raw_materials {where_sql} ORDER BY section_slug, category, name, code",
            params,
        ).fetchall()
        conn.close()
        return [_row_to_material(r) for r in rows]

    def get_material(self, material_id: int) -> Optional[Dict[str, Any]]:
        conn = get_conn()
        row = conn.execute("SELECT * FROM raw_materials WHERE id = ?", (int(material_id),)).fetchone()
        conn.close()
        return _row_to_material(row) if row else None

    def create_material(
        self,
        *,
        code: str,
        name: str,
        category: str = "Both",
        supplier: str = "",
        unit: str = "kg",
        notes: str = "",
        section_slug: str = "foam_injection",
        sub_category: str = "",
        specs: Optional[Dict[str, Any]] = None,
        photo_path: Optional[str] = None,
        is_active: bool = True,
    ) -> Dict[str, Any]:
        clean_code = _clean_code(code)
        if not clean_code:
            raise ValueError("Material code must contain alphanumeric characters")
        clean_section = _clean_slug(section_slug) or "foam_injection"
        now_iso = datetime.now(timezone.utc).isoformat()
        specs_json = json.dumps(specs or {}, ensure_ascii=False)
        conn = get_conn()
        try:
            cur = conn.cursor()
            cur.execute(
                """
                INSERT INTO raw_materials (
                    code, name, category, supplier, unit, notes,
                    section_slug, sub_category, specs_json, photo_path, is_active, created_at, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    clean_code,
                    name.strip(),
                    (category or "Both").strip(),
                    supplier.strip(),
                    unit.strip() or "kg",
                    notes.strip(),
                    clean_section,
                    sub_category.strip(),
                    specs_json,
                    photo_path,
                    1 if is_active else 0,
                    now_iso,
                    now_iso,
                ),
            )
            new_id = cur.lastrowid
            conn.commit()
            row = cur.execute("SELECT * FROM raw_materials WHERE id = ?", (new_id,)).fetchone()
            return _row_to_material(row)
        except sqlite3.IntegrityError:
            conn.rollback()
            raise ValueError(f"Raw material code '{clean_code}' already exists")
        finally:
            conn.close()

    def update_material(
        self,
        material_id: int,
        *,
        code: str,
        name: str,
        category: str = "Both",
        supplier: str = "",
        unit: str = "kg",
        notes: str = "",
        section_slug: str = "foam_injection",
        sub_category: str = "",
        specs: Optional[Dict[str, Any]] = None,
        photo_path: Optional[str] = None,
        is_active: bool = True,
    ) -> Optional[Dict[str, Any]]:
        clean_code = _clean_code(code)
        if not clean_code:
            raise ValueError("Material code must contain alphanumeric characters")
        clean_section = _clean_slug(section_slug) or "foam_injection"
        now_iso = datetime.now(timezone.utc).isoformat()
        specs_json = json.dumps(specs or {}, ensure_ascii=False)
        conn = get_conn()
        try:
            cur = conn.cursor()
            cur.execute(
                """
                UPDATE raw_materials
                SET code = ?, name = ?, category = ?, supplier = ?, unit = ?, notes = ?,
                    section_slug = ?, sub_category = ?, specs_json = ?, photo_path = COALESCE(?, photo_path),
                    is_active = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    clean_code,
                    name.strip(),
                    (category or "Both").strip(),
                    supplier.strip(),
                    unit.strip() or "kg",
                    notes.strip(),
                    clean_section,
                    sub_category.strip(),
                    specs_json,
                    photo_path,
                    1 if is_active else 0,
                    now_iso,
                    int(material_id),
                ),
            )
            if cur.rowcount == 0:
                conn.rollback()
                return None
            conn.commit()
            row = cur.execute("SELECT * FROM raw_materials WHERE id = ?", (int(material_id),)).fetchone()
            return _row_to_material(row)
        except sqlite3.IntegrityError:
            conn.rollback()
            raise ValueError(f"Raw material code '{clean_code}' already exists")
        finally:
            conn.close()

    def is_referenced_by_batches(self, material_id: int) -> bool:
        conn = get_conn()
        row = conn.execute(
            "SELECT 1 FROM batch_materials WHERE material_id = ? LIMIT 1",
            (int(material_id),),
        ).fetchone()
        conn.close()
        return row is not None

    def delete_material(self, material_id: int) -> bool:
        conn = get_conn()
        cur = conn.execute("DELETE FROM raw_materials WHERE id = ?", (int(material_id),))
        conn.commit()
        deleted = cur.rowcount > 0
        conn.close()
        return deleted

    # -------------------- Product BOM Links --------------------
    def list_product_bom(self, model_code: str) -> List[Dict[str, Any]]:
        clean = _clean_code(model_code)
        conn = get_conn()
        rows = conn.execute(
            """
            SELECT l.id, l.model_code, l.material_id, l.usage_stage, l.qty_per_unit, l.unit, l.notes,
                   rm.code AS material_code, rm.name AS material_name, rm.section_slug, rm.supplier
            FROM product_material_links l
            JOIN raw_materials rm ON rm.id = l.material_id
            WHERE l.model_code = ?
            ORDER BY l.usage_stage ASC, rm.name ASC
            """,
            (clean,),
        ).fetchall()
        conn.close()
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

    def replace_product_bom(self, model_code: str, items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        clean = _clean_code(model_code)
        conn = get_conn()
        try:
            cur = conn.cursor()
            exists = cur.execute("SELECT 1 FROM product_models WHERE code = ?", (clean,)).fetchone()
            if not exists:
                raise LookupError(f"Product {clean} not found")
            cur.execute("DELETE FROM product_material_links WHERE model_code = ?", (clean,))
            for item in items:
                mat_id = int(item["materialId"])
                mat_row = cur.execute("SELECT unit, section_slug FROM raw_materials WHERE id = ?", (mat_id,)).fetchone()
                if not mat_row:
                    continue
                stage = str(item.get("usageStage") or mat_row["section_slug"] or "").strip()
                unit = str(item.get("unit") or mat_row["unit"] or "").strip()
                qty = item.get("qtyPerUnit")
                notes = str(item.get("notes") or "").strip()
                cur.execute(
                    """
                    INSERT OR REPLACE INTO product_material_links (
                        model_code, material_id, usage_stage, qty_per_unit, unit, notes
                    )
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (clean, mat_id, stage, qty, unit, notes),
                )
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
        return self.list_product_bom(clean)
