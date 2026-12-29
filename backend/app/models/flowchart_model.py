"""SQLite Repository for Product Part Process Flowcharts (with step photos)."""

from __future__ import annotations

import re
import sqlite3
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from ..database import get_conn


def _clean_model_code(raw: str) -> str:
    return re.sub(r"[^A-Z0-9_-]", "", (raw or "").strip().upper())


def _clean_part_slug(raw: str) -> str:
    return re.sub(r"[^a-z0-9_-]", "", (raw or "").strip().lower())


def _media_url(file_path: Optional[str]) -> Optional[str]:
    if not file_path:
        return None
    clean = str(file_path).lstrip("/")
    return f"/api/v1/media/{clean}"


def _row_to_step(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": int(row["id"]),
        "modelCode": row["model_code"],
        "partSlug": row["part_slug"],
        "stepOrder": int(row["step_order"]),
        "title": row["title"],
        "description": row["description"] or "",
        "nodeType": row["node_type"] or "process",
        "qcCriteria": row["qc_criteria"] or "",
        "photoUrl": _media_url(row["photo_path"]),
        "createdBy": row["created_by"] or "",
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


class FlowchartModel:
    """Repository for product_flowchart_steps."""

    @classmethod
    def create_instance(cls) -> "FlowchartModel":
        return cls()

    def product_exists(self, model_code: str) -> bool:
        clean = _clean_model_code(model_code)
        if not clean:
            return False
        conn = get_conn()
        row = conn.execute("SELECT 1 FROM product_models WHERE code = ?", (clean,)).fetchone()
        conn.close()
        return row is not None

    def list_steps(self, model_code: str, part_slug: Optional[str] = None) -> List[Dict[str, Any]]:
        clean = _clean_model_code(model_code)
        if not clean:
            return []
        conn = get_conn()
        if part_slug and part_slug.strip().lower() != "all":
            clean_part = _clean_part_slug(part_slug)
            rows = conn.execute(
                """
                SELECT * FROM product_flowchart_steps
                WHERE model_code = ? AND part_slug = ?
                ORDER BY step_order ASC, id ASC
                """,
                (clean, clean_part),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT * FROM product_flowchart_steps
                WHERE model_code = ?
                ORDER BY part_slug ASC, step_order ASC, id ASC
                """,
                (clean,),
            ).fetchall()
        conn.close()
        return [_row_to_step(r) for r in rows]

    def get_step(self, model_code: str, step_id: int) -> Optional[Dict[str, Any]]:
        clean = _clean_model_code(model_code)
        conn = get_conn()
        row = conn.execute(
            "SELECT * FROM product_flowchart_steps WHERE model_code = ? AND id = ?",
            (clean, int(step_id)),
        ).fetchone()
        conn.close()
        return _row_to_step(row) if row else None

    def create_step(
        self,
        model_code: str,
        *,
        part_slug: str,
        title: str,
        description: str = "",
        node_type: str = "process",
        qc_criteria: str = "",
        step_order: Optional[int] = None,
        created_by: str = "",
    ) -> Dict[str, Any]:
        clean = _clean_model_code(model_code)
        clean_part = _clean_part_slug(part_slug)
        if not clean or not clean_part:
            raise ValueError("Invalid model code or part slug")

        now_iso = datetime.now(timezone.utc).isoformat()
        conn = get_conn()
        try:
            cur = conn.cursor()
            if step_order is None:
                max_row = cur.execute(
                    "SELECT COALESCE(MAX(step_order), 0) FROM product_flowchart_steps WHERE model_code = ? AND part_slug = ?",
                    (clean, clean_part),
                ).fetchone()
                next_order = int(max_row[0]) + 1
            else:
                next_order = max(1, int(step_order))

            cur.execute(
                """
                INSERT INTO product_flowchart_steps (
                    model_code, part_slug, step_order, title, description,
                    node_type, qc_criteria, photo_path, created_by, created_at, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)
                """,
                (
                    clean,
                    clean_part,
                    next_order,
                    title.strip(),
                    description.strip(),
                    node_type.strip() or "process",
                    qc_criteria.strip(),
                    created_by,
                    now_iso,
                    now_iso,
                ),
            )
            new_id = cur.lastrowid
            conn.commit()
            row = cur.execute(
                "SELECT * FROM product_flowchart_steps WHERE id = ?", (new_id,)
            ).fetchone()
            return _row_to_step(row)
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def update_step(
        self,
        model_code: str,
        step_id: int,
        *,
        part_slug: Optional[str] = None,
        title: str,
        description: str = "",
        node_type: str = "process",
        qc_criteria: str = "",
        step_order: Optional[int] = None,
    ) -> Optional[Dict[str, Any]]:
        clean = _clean_model_code(model_code)
        now_iso = datetime.now(timezone.utc).isoformat()
        conn = get_conn()
        try:
            cur = conn.cursor()
            existing = cur.execute(
                "SELECT * FROM product_flowchart_steps WHERE model_code = ? AND id = ?",
                (clean, int(step_id)),
            ).fetchone()
            if not existing:
                return None

            final_part = _clean_part_slug(part_slug) if part_slug else existing["part_slug"]
            final_order = int(step_order) if step_order is not None else int(existing["step_order"])

            cur.execute(
                """
                UPDATE product_flowchart_steps
                SET part_slug = ?, step_order = ?, title = ?, description = ?,
                    node_type = ?, qc_criteria = ?, updated_at = ?
                WHERE model_code = ? AND id = ?
                """,
                (
                    final_part,
                    max(1, final_order),
                    title.strip(),
                    description.strip(),
                    node_type.strip() or "process",
                    qc_criteria.strip(),
                    now_iso,
                    clean,
                    int(step_id),
                ),
            )
            conn.commit()
            row = cur.execute(
                "SELECT * FROM product_flowchart_steps WHERE id = ?", (int(step_id),)
            ).fetchone()
            return _row_to_step(row)
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def set_step_photo(
        self,
        model_code: str,
        step_id: int,
        new_photo_path: Optional[str],
    ) -> Optional[Dict[str, Any]]:
        """Update step photo_path and return {'step': ..., 'oldPhotoPath': ...}."""
        clean = _clean_model_code(model_code)
        now_iso = datetime.now(timezone.utc).isoformat()
        conn = get_conn()
        try:
            cur = conn.cursor()
            existing = cur.execute(
                "SELECT photo_path FROM product_flowchart_steps WHERE model_code = ? AND id = ?",
                (clean, int(step_id)),
            ).fetchone()
            if not existing:
                return None
            old_path = existing["photo_path"]
            cur.execute(
                """
                UPDATE product_flowchart_steps
                SET photo_path = ?, updated_at = ?
                WHERE model_code = ? AND id = ?
                """,
                (new_photo_path, now_iso, clean, int(step_id)),
            )
            conn.commit()
            row = cur.execute(
                "SELECT * FROM product_flowchart_steps WHERE id = ?", (int(step_id),)
            ).fetchone()
            return {"step": _row_to_step(row), "oldPhotoPath": old_path}
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def delete_step(self, model_code: str, step_id: int) -> Optional[Dict[str, Any]]:
        clean = _clean_model_code(model_code)
        conn = get_conn()
        try:
            cur = conn.cursor()
            row = cur.execute(
                "SELECT part_slug, photo_path FROM product_flowchart_steps WHERE model_code = ? AND id = ?",
                (clean, int(step_id)),
            ).fetchone()
            if not row:
                return None
            part_slug = row["part_slug"]
            old_photo = row["photo_path"]
            cur.execute(
                "DELETE FROM product_flowchart_steps WHERE model_code = ? AND id = ?",
                (clean, int(step_id)),
            )
            # Re-sequence remaining steps cleanly
            remaining = cur.execute(
                """
                SELECT id FROM product_flowchart_steps
                WHERE model_code = ? AND part_slug = ?
                ORDER BY step_order ASC, id ASC
                """,
                (clean, part_slug),
            ).fetchall()
            for idx, r in enumerate(remaining, 1):
                cur.execute(
                    "UPDATE product_flowchart_steps SET step_order = ? WHERE id = ?",
                    (idx, int(r["id"])),
                )
            conn.commit()
            return {"deleted": True, "oldPhotoPath": old_photo}
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def reorder_steps(
        self, model_code: str, part_slug: str, step_ids: List[int]
    ) -> List[Dict[str, Any]]:
        clean = _clean_model_code(model_code)
        clean_part = _clean_part_slug(part_slug)
        now_iso = datetime.now(timezone.utc).isoformat()
        conn = get_conn()
        try:
            cur = conn.cursor()
            for idx, sid in enumerate(step_ids, 1):
                cur.execute(
                    """
                    UPDATE product_flowchart_steps
                    SET step_order = ?, updated_at = ?
                    WHERE model_code = ? AND part_slug = ? AND id = ?
                    """,
                    (idx, now_iso, clean, clean_part, int(sid)),
                )
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
        return self.list_steps(clean, clean_part)

    def list_products_with_flowcharts(self) -> List[Dict[str, Any]]:
        conn = get_conn()
        rows = conn.execute(
            """
            SELECT f.model_code, m.name_en, COALESCE(m.name_ar, '') AS name_ar,
                   COUNT(f.id) AS total_steps,
                   GROUP_CONCAT(DISTINCT f.part_slug) AS parts_csv
            FROM product_flowchart_steps f
            JOIN product_models m ON m.code = f.model_code
            GROUP BY f.model_code
            ORDER BY f.model_code ASC
            """
        ).fetchall()
        conn.close()
        return [
            {
                "modelCode": r["model_code"],
                "nameEn": r["name_en"],
                "nameAr": r["name_ar"] or "",
                "totalSteps": int(r["total_steps"]),
                "parts": sorted((r["parts_csv"] or "").split(",")) if r["parts_csv"] else [],
            }
            for r in rows
        ]

    def list_raw_steps(
        self, model_code: str, part_slug: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        clean = _clean_model_code(model_code)
        conn = get_conn()
        if part_slug:
            clean_part = _clean_part_slug(part_slug)
            rows = conn.execute(
                """
                SELECT * FROM product_flowchart_steps
                WHERE model_code = ? AND part_slug = ?
                ORDER BY step_order ASC, id ASC
                """,
                (clean, clean_part),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT * FROM product_flowchart_steps
                WHERE model_code = ?
                ORDER BY part_slug ASC, step_order ASC, id ASC
                """,
                (clean,),
            ).fetchall()
        conn.close()
        return [dict(r) for r in rows]

    def clear_steps(self, model_code: str, part_slug: Optional[str] = None) -> List[str]:
        clean = _clean_model_code(model_code)
        conn = get_conn()
        old_photos: List[str] = []
        try:
            cur = conn.cursor()
            if part_slug:
                clean_part = _clean_part_slug(part_slug)
                rows = cur.execute(
                    "SELECT photo_path FROM product_flowchart_steps WHERE model_code = ? AND part_slug = ? AND photo_path IS NOT NULL",
                    (clean, clean_part),
                ).fetchall()
                old_photos = [r["photo_path"] for r in rows if r["photo_path"]]
                cur.execute(
                    "DELETE FROM product_flowchart_steps WHERE model_code = ? AND part_slug = ?",
                    (clean, clean_part),
                )
            else:
                rows = cur.execute(
                    "SELECT photo_path FROM product_flowchart_steps WHERE model_code = ? AND photo_path IS NOT NULL",
                    (clean,),
                ).fetchall()
                old_photos = [r["photo_path"] for r in rows if r["photo_path"]]
                cur.execute(
                    "DELETE FROM product_flowchart_steps WHERE model_code = ?",
                    (clean,),
                )
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
        return old_photos

    # ── Custom & Renamed Flowchart Parts ────────────────────────────────────

    def list_parts(self, model_code: str) -> List[Dict[str, Any]]:
        clean = _clean_model_code(model_code)
        if not clean:
            return []
        conn = get_conn()
        rows = conn.execute(
            """
            SELECT * FROM product_flowchart_parts
            WHERE model_code = ?
            ORDER BY sort_order ASC, part_slug ASC
            """,
            (clean,),
        ).fetchall()
        conn.close()
        return [
            {
                "modelCode": r["model_code"],
                "partSlug": r["part_slug"],
                "labelAr": r["label_ar"],
                "labelEn": r["label_en"] or r["label_ar"],
                "sortOrder": int(r["sort_order"] or 100),
                "isCustom": bool(r["is_custom"]),
                "updatedAt": r["updated_at"] or "",
            }
            for r in rows
        ]

    def upsert_part(
        self,
        model_code: str,
        part_slug: str,
        *,
        label_ar: str,
        label_en: str = "",
        is_custom: bool = False,
        sort_order: Optional[int] = None,
    ) -> Dict[str, Any]:
        clean = _clean_model_code(model_code)
        clean_part = _clean_part_slug(part_slug)
        if not clean or not clean_part:
            raise ValueError("Invalid model code or part slug")
        now_iso = datetime.now(timezone.utc).isoformat()
        final_ar = label_ar.strip()
        final_en = (label_en or "").strip() or final_ar
        conn = get_conn()
        try:
            cur = conn.cursor()
            if sort_order is None:
                existing = cur.execute(
                    "SELECT sort_order, is_custom FROM product_flowchart_parts WHERE model_code = ? AND part_slug = ?",
                    (clean, clean_part),
                ).fetchone()
                if existing:
                    final_order = int(existing["sort_order"])
                    final_custom = int(existing["is_custom"])
                else:
                    max_row = cur.execute(
                        "SELECT COALESCE(MAX(sort_order), 100) FROM product_flowchart_parts WHERE model_code = ?",
                        (clean,),
                    ).fetchone()
                    final_order = int(max_row[0]) + 1
                    final_custom = 1 if is_custom else 0
            else:
                final_order = int(sort_order)
                final_custom = 1 if is_custom else 0

            cur.execute(
                """
                INSERT INTO product_flowchart_parts (
                    model_code, part_slug, label_ar, label_en, sort_order, is_custom, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(model_code, part_slug) DO UPDATE SET
                    label_ar = excluded.label_ar,
                    label_en = excluded.label_en,
                    updated_at = excluded.updated_at
                """,
                (clean, clean_part, final_ar, final_en, final_order, final_custom, now_iso),
            )
            conn.commit()
            r = cur.execute(
                "SELECT * FROM product_flowchart_parts WHERE model_code = ? AND part_slug = ?",
                (clean, clean_part),
            ).fetchone()
            return {
                "modelCode": r["model_code"],
                "partSlug": r["part_slug"],
                "labelAr": r["label_ar"],
                "labelEn": r["label_en"] or r["label_ar"],
                "sortOrder": int(r["sort_order"] or 100),
                "isCustom": bool(r["is_custom"]),
                "updatedAt": r["updated_at"] or "",
            }
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def delete_part(self, model_code: str, part_slug: str) -> List[str]:
        """Delete custom part metadata and any steps belonging to that part; returns old step photo paths."""
        old_photos = self.clear_steps(model_code, part_slug=part_slug)
        clean = _clean_model_code(model_code)
        clean_part = _clean_part_slug(part_slug)
        conn = get_conn()
        try:
            conn.execute(
                "DELETE FROM product_flowchart_parts WHERE model_code = ? AND part_slug = ?",
                (clean, clean_part),
            )
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
        return old_photos
