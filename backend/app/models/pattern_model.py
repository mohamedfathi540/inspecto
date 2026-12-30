"""SQLite repository for Product Fabric Cutting Patterns (SVG)."""

from __future__ import annotations

import re
import sqlite3
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from ..database import get_conn


def _clean_code(raw: str) -> str:
    return re.sub(r"[^A-Z0-9_-]", "", (raw or "").strip().upper())


def _row_to_pattern(r: sqlite3.Row) -> Dict[str, Any]:
    clean_path = str(r["file_path"] or "").lstrip("/")
    return {
        "id": int(r["id"]),
        "modelCode": r["model_code"],
        "title": r["title"],
        "partLabel": r["part_label"] or "الكسوة الخارجية",
        "svgUrl": f"/api/v1/media/{clean_path}",
        "originalFilename": r["original_filename"] or "",
        "fileSizeBytes": int(r["file_size_bytes"] or 0),
        "notes": r["notes"] or "",
        "uploadedBy": r["uploaded_by"] or "",
        "createdAt": r["created_at"] or "",
    }


class PatternModel:
    @classmethod
    def create_instance(cls) -> "PatternModel":
        return cls()

    def product_exists(self, model_code: str) -> bool:
        clean = _clean_code(model_code)
        if not clean:
            return False
        conn = get_conn()
        row = conn.execute("SELECT 1 FROM product_models WHERE code = ?", (clean,)).fetchone()
        conn.close()
        return row is not None

    def list_patterns(self, model_code: str) -> List[Dict[str, Any]]:
        clean = _clean_code(model_code)
        if not clean:
            return []
        conn = get_conn()
        rows = conn.execute(
            "SELECT * FROM product_patterns WHERE model_code = ? ORDER BY id DESC",
            (clean,),
        ).fetchall()
        conn.close()
        return [_row_to_pattern(r) for r in rows]

    def create_pattern(
        self,
        model_code: str,
        *,
        title: str,
        part_label: str,
        file_path: str,
        original_filename: str,
        file_size_bytes: int,
        notes: str = "",
        uploaded_by: str = "",
    ) -> Dict[str, Any]:
        clean = _clean_code(model_code)
        now_iso = datetime.now(timezone.utc).isoformat()
        conn = get_conn()
        try:
            cur = conn.execute(
                """
                INSERT INTO product_patterns (
                    model_code, title, part_label, file_path, original_filename,
                    file_size_bytes, notes, uploaded_by, created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    clean,
                    title.strip(),
                    (part_label or "الكسوة الخارجية").strip(),
                    file_path,
                    original_filename,
                    int(file_size_bytes),
                    (notes or "").strip(),
                    uploaded_by,
                    now_iso,
                ),
            )
            new_id = cur.lastrowid
            conn.commit()
            row = conn.execute("SELECT * FROM product_patterns WHERE id = ?", (new_id,)).fetchone()
            return _row_to_pattern(row)
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def delete_pattern(self, model_code: str, pattern_id: int) -> Optional[str]:
        clean = _clean_code(model_code)
        conn = get_conn()
        try:
            row = conn.execute(
                "SELECT file_path FROM product_patterns WHERE model_code = ? AND id = ?",
                (clean, int(pattern_id)),
            ).fetchone()
            if not row:
                return None
            old_path = row["file_path"]
            conn.execute(
                "DELETE FROM product_patterns WHERE model_code = ? AND id = ?",
                (clean, int(pattern_id)),
            )
            conn.commit()
            return old_path
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
