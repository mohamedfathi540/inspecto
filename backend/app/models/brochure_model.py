"""SQLite Repository for Versioned Brand Brochures (HT & MAX) with Option-B storage cleanup."""

from __future__ import annotations

import re
import sqlite3
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from ..database import get_conn


def _clean_model_code(raw: str) -> str:
    return re.sub(r"[^A-Z0-9_-]", "", (raw or "").strip().upper())


def _clean_brand(raw: str) -> str:
    b = (raw or "").strip().upper()
    if b not in ("HT", "MAX"):
        raise ValueError("Brand must be 'HT' or 'MAX'")
    return b


def _clean_doc_type(raw: Optional[str]) -> str:
    d = (raw or "brochure").strip().lower()
    if d not in ("brochure", "box"):
        raise ValueError("docType must be 'brochure' or 'box'")
    return d


def _media_url(file_path: Optional[str]) -> Optional[str]:
    if not file_path:
        return None
    clean = str(file_path).lstrip("/")
    return f"/api/v1/media/{clean}"


def _row_to_brochure(row: sqlite3.Row) -> Dict[str, Any]:
    keys = row.keys()
    return {
        "id": int(row["id"]),
        "modelCode": row["model_code"],
        "brand": row["brand"],
        "docType": (row["doc_type"] if "doc_type" in keys and row["doc_type"] else "brochure"),
        "version": int(row["version"]),
        "isCurrent": bool(row["is_current"]),
        "viewPdfUrl": _media_url(row["view_pdf_path"]) or "",
        "originalPdfUrl": _media_url(row["original_pdf_path"]),
        "previewUrl": _media_url(row["preview_path"]),
        "originalFilename": row["original_filename"] or "",
        "viewSizeBytes": int(row["view_size_bytes"] or 0),
        "originalSizeBytes": int(row["original_size_bytes"] or 0),
        "pageCount": int(row["page_count"] or 1),
        "changeNotes": row["change_notes"] or "",
        "uploadedBy": row["uploaded_by"] or "",
        "createdAt": row["created_at"],
    }


class BrochureModel:
    @classmethod
    def create_instance(cls) -> "BrochureModel":
        return cls()

    def product_exists(self, model_code: str) -> bool:
        clean = _clean_model_code(model_code)
        if not clean:
            return False
        conn = get_conn()
        row = conn.execute("SELECT 1 FROM product_models WHERE code = ?", (clean,)).fetchone()
        conn.close()
        return row is not None

    def list_for_product(
        self,
        model_code: str,
        brand: Optional[str] = None,
        doc_type: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        clean = _clean_model_code(model_code)
        clauses = ["model_code = ?"]
        params: List[Any] = [clean]
        if brand:
            clauses.append("brand = ?")
            params.append(_clean_brand(brand))
        if doc_type:
            clauses.append("COALESCE(doc_type, 'brochure') = ?")
            params.append(_clean_doc_type(doc_type))
        conn = get_conn()
        rows = conn.execute(
            f"""
            SELECT * FROM product_brochures
            WHERE {' AND '.join(clauses)}
            ORDER BY doc_type ASC, brand ASC, is_current DESC, version DESC, id DESC
            """,
            params,
        ).fetchall()
        conn.close()
        return [_row_to_brochure(r) for r in rows]

    def has_current_sha(
        self, model_code: str, brand: str, sha256_hex: str, doc_type: str = "brochure"
    ) -> bool:
        clean = _clean_model_code(model_code)
        b = _clean_brand(brand)
        d = _clean_doc_type(doc_type)
        conn = get_conn()
        row = conn.execute(
            """
            SELECT 1 FROM product_brochures
            WHERE model_code = ? AND brand = ? AND COALESCE(doc_type, 'brochure') = ?
              AND is_current = 1 AND sha256 = ?
            LIMIT 1
            """,
            (clean, b, d, sha256_hex),
        ).fetchone()
        conn.close()
        return row is not None

    def add_version(
        self,
        model_code: str,
        *,
        brand: str,
        doc_type: str = "brochure",
        view_pdf_path: str,
        original_pdf_path: Optional[str],
        preview_path: Optional[str],
        original_filename: str,
        view_size_bytes: int,
        original_size_bytes: int,
        page_count: int,
        sha256_hex: str,
        change_notes: str = "",
        uploaded_by: str = "",
    ) -> Dict[str, Any]:
        """Insert new current version and return {'brochure': ..., 'prunedOriginals': [...]} (Option B)."""
        clean = _clean_model_code(model_code)
        b = _clean_brand(brand)
        d = _clean_doc_type(doc_type)
        now_iso = datetime.now(timezone.utc).isoformat()
        conn = get_conn()
        pruned_candidates: List[str] = []
        try:
            cur = conn.cursor()
            max_ver = cur.execute(
                """
                SELECT COALESCE(MAX(version), 0) FROM product_brochures
                WHERE model_code = ? AND brand = ? AND COALESCE(doc_type, 'brochure') = ?
                """,
                (clean, b, d),
            ).fetchone()[0]
            next_ver = int(max_ver) + 1

            # Option B: archive previous active version(s) and detach their print original
            prev_rows = cur.execute(
                """
                SELECT id, original_pdf_path FROM product_brochures
                WHERE model_code = ? AND brand = ? AND COALESCE(doc_type, 'brochure') = ? AND is_current = 1
                """,
                (clean, b, d),
            ).fetchall()
            for pr in prev_rows:
                if pr["original_pdf_path"]:
                    pruned_candidates.append(pr["original_pdf_path"])

            cur.execute(
                """
                UPDATE product_brochures
                SET is_current = 0, original_pdf_path = NULL
                WHERE model_code = ? AND brand = ? AND COALESCE(doc_type, 'brochure') = ? AND is_current = 1
                """,
                (clean, b, d),
            )

            cur.execute(
                """
                INSERT INTO product_brochures (
                    model_code, brand, doc_type, version, is_current,
                    view_pdf_path, original_pdf_path, preview_path,
                    original_filename, view_size_bytes, original_size_bytes,
                    page_count, sha256, change_notes, uploaded_by, created_at
                )
                VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    clean,
                    b,
                    d,
                    next_ver,
                    view_pdf_path,
                    original_pdf_path,
                    preview_path,
                    original_filename.strip(),
                    int(view_size_bytes),
                    int(original_size_bytes),
                    int(page_count),
                    sha256_hex,
                    change_notes.strip(),
                    uploaded_by,
                    now_iso,
                ),
            )
            new_id = cur.lastrowid

            # Only prune print originals that are no longer referenced by ANY row
            pruned_to_unlink: List[str] = []
            for path in set(pruned_candidates):
                still_used = cur.execute(
                    "SELECT 1 FROM product_brochures WHERE original_pdf_path = ? LIMIT 1",
                    (path,),
                ).fetchone()
                if not still_used:
                    pruned_to_unlink.append(path)

            conn.commit()
            row = cur.execute("SELECT * FROM product_brochures WHERE id = ?", (new_id,)).fetchone()
            return {"brochure": _row_to_brochure(row), "prunedOriginals": pruned_to_unlink}
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def restore_version(self, model_code: str, brochure_id: int) -> Optional[Dict[str, Any]]:
        clean = _clean_model_code(model_code)
        conn = get_conn()
        try:
            cur = conn.cursor()
            target = cur.execute(
                "SELECT * FROM product_brochures WHERE model_code = ? AND id = ?",
                (clean, int(brochure_id)),
            ).fetchone()
            if not target:
                return None
            brand = target["brand"]
            doc_type = target["doc_type"] if "doc_type" in target.keys() and target["doc_type"] else "brochure"
            cur.execute(
                "UPDATE product_brochures SET is_current = 0 WHERE model_code = ? AND brand = ? AND COALESCE(doc_type, 'brochure') = ?",
                (clean, brand, doc_type),
            )
            cur.execute(
                "UPDATE product_brochures SET is_current = 1 WHERE id = ?",
                (int(brochure_id),),
            )
            conn.commit()
            row = cur.execute(
                "SELECT * FROM product_brochures WHERE id = ?", (int(brochure_id),)
            ).fetchone()
            return _row_to_brochure(row)
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def delete_version(self, model_code: str, brochure_id: int) -> Optional[Dict[str, Any]]:
        clean = _clean_model_code(model_code)
        conn = get_conn()
        try:
            cur = conn.cursor()
            target = cur.execute(
                "SELECT * FROM product_brochures WHERE model_code = ? AND id = ?",
                (clean, int(brochure_id)),
            ).fetchone()
            if not target:
                return None

            brand = target["brand"]
            doc_type = target["doc_type"] if "doc_type" in target.keys() and target["doc_type"] else "brochure"
            was_current = bool(target["is_current"])
            paths_to_check = [
                ("view_pdf_path", target["view_pdf_path"]),
                ("original_pdf_path", target["original_pdf_path"]),
                ("preview_path", target["preview_path"]),
            ]

            cur.execute("DELETE FROM product_brochures WHERE id = ?", (int(brochure_id),))

            if was_current:
                latest = cur.execute(
                    """
                    SELECT id FROM product_brochures
                    WHERE model_code = ? AND brand = ? AND COALESCE(doc_type, 'brochure') = ?
                    ORDER BY version DESC, id DESC LIMIT 1
                    """,
                    (clean, brand, doc_type),
                ).fetchone()
                if latest:
                    cur.execute(
                        "UPDATE product_brochures SET is_current = 1 WHERE id = ?",
                        (int(latest["id"]),),
                    )

            unreferenced: List[str] = []
            for col, p in paths_to_check:
                if not p:
                    continue
                ref = cur.execute(
                    f"SELECT 1 FROM product_brochures WHERE {col} = ? LIMIT 1", (p,)
                ).fetchone()
                if not ref:
                    unreferenced.append(p)

            conn.commit()
            return {"deleted": True, "unreferencedFiles": unreferenced}
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
