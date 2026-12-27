"""Controller for Versioned Brand Brochures (HT & MAX) with streaming large-PDF upload."""

from __future__ import annotations

import os
import re
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, Request, UploadFile

from ..database import resolve_upload_dir
from ..helpers.audit_actions import AuditAction
from ..helpers.brochure_optimizer import process_brochure_pdf
from ..models.brochure_model import BrochureModel
from .audit_log_controller import record_audit

MAX_BROCHURE_UPLOAD_BYTES = 250 * 1024 * 1024  # 250 MB per single-product PDF upload
CHUNK_SIZE = 1024 * 1024  # 1 MB streaming chunks


def _sanitize_model_code(raw: str) -> str:
    clean = re.sub(r"[^A-Z0-9_-]", "", (raw or "").strip().upper())
    if not clean or len(clean) > 32:
        raise HTTPException(status_code=400, detail="Invalid product model code")
    return clean


def _try_unlink(rel_path: Optional[str]) -> None:
    if not rel_path:
        return
    try:
        upload_root = resolve_upload_dir()
        candidate = (upload_root / rel_path.lstrip("/")).resolve()
        if str(candidate).startswith(str(upload_root) + os.sep) and candidate.is_file():
            candidate.unlink()
    except Exception:
        pass


class BrochureController:
    def __init__(self) -> None:
        self.repo = BrochureModel.create_instance()

    def list_brochures(
        self,
        model_code: str,
        brand: Optional[str] = None,
        doc_type: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.product_exists(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")
        try:
            return self.repo.list_for_product(clean, brand=brand, doc_type=doc_type)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))

    async def upload_brochure(
        self,
        model_code: str,
        file: UploadFile,
        *,
        brand: str,
        doc_type: str = "brochure",
        change_notes: str = "",
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.product_exists(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")

        clean_brand = (brand or "").strip().upper()
        if clean_brand not in ("HT", "MAX"):
            raise HTTPException(status_code=400, detail="Brand must be 'HT' or 'MAX'")

        clean_doc_type = (doc_type or "brochure").strip().lower()
        if clean_doc_type not in ("brochure", "box"):
            raise HTTPException(status_code=400, detail="docType must be 'brochure' or 'box'")

        filename = (file.filename or "brochure.pdf").strip()
        if not filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail="Only PDF brochure files (.pdf) are supported")

        upload_root = resolve_upload_dir()
        tmp_dir = upload_root / "brochures" / "_tmp"
        tmp_dir.mkdir(parents=True, exist_ok=True)
        tmp_fd, tmp_name = tempfile.mkstemp(prefix="brochure_", suffix=".pdf", dir=str(tmp_dir))
        tmp_path = Path(tmp_name)

        total_read = 0
        try:
            with os.fdopen(tmp_fd, "wb") as out_f:
                while True:
                    chunk = await file.read(CHUNK_SIZE)
                    if not chunk:
                        break
                    total_read += len(chunk)
                    if total_read > MAX_BROCHURE_UPLOAD_BYTES:
                        raise HTTPException(
                            status_code=413,
                            detail="Brochure PDF exceeds 250 MB browser limit. Use the server folder CLI importer for larger files.",
                        )
                    out_f.write(chunk)

            if total_read == 0:
                raise HTTPException(status_code=400, detail="Uploaded PDF file is empty")

            try:
                processed = process_brochure_pdf(tmp_path, upload_root, move_original=True)
            except ValueError as exc:
                raise HTTPException(status_code=400, detail=str(exc))
            except Exception:
                raise HTTPException(status_code=400, detail="Invalid or corrupted PDF file")

            res = self.repo.add_version(
                clean,
                brand=clean_brand,
                doc_type=clean_doc_type,
                view_pdf_path=processed["view_pdf_path"],
                original_pdf_path=processed["original_pdf_path"],
                preview_path=processed["preview_path"],
                original_filename=filename,
                view_size_bytes=processed["view_size_bytes"],
                original_size_bytes=processed["original_size_bytes"],
                page_count=processed["page_count"],
                sha256_hex=processed["sha256"],
                change_notes=change_notes,
                uploaded_by=str(actor.get("username") or ""),
            )

            for old_path in res["prunedOriginals"]:
                _try_unlink(old_path)

            brochure = res["brochure"]
            record_audit(
                actor=actor,
                action=AuditAction.SPEC_UPDATED,
                entity_type="product_brochure",
                entity_id=f"{clean}:{clean_brand}:v{brochure['version']}",
                details={
                    "modelCode": clean,
                    "brand": clean_brand,
                    "version": brochure["version"],
                    "originalSizeBytes": brochure["originalSizeBytes"],
                    "viewSizeBytes": brochure["viewSizeBytes"],
                    "changeNotes": change_notes,
                },
                request=request,
            )
            return brochure
        finally:
            if tmp_path.exists():
                try:
                    tmp_path.unlink()
                except OSError:
                    pass

    def restore_version(
        self,
        model_code: str,
        brochure_id: int,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        restored = self.repo.restore_version(clean, brochure_id)
        if not restored:
            raise HTTPException(status_code=404, detail="Brochure version not found")
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="product_brochure_restore",
            entity_id=f"{clean}:{brochure_id}",
            details={"modelCode": clean, "brand": restored["brand"], "version": restored["version"]},
            request=request,
        )
        return restored

    def delete_version(
        self,
        model_code: str,
        brochure_id: int,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        res = self.repo.delete_version(clean, brochure_id)
        if not res:
            raise HTTPException(status_code=404, detail="Brochure version not found")
        for p in res["unreferencedFiles"]:
            _try_unlink(p)
        record_audit(
            actor=actor,
            action=AuditAction.PHOTO_DELETED,
            entity_type="product_brochure",
            entity_id=f"{clean}:{brochure_id}",
            details={"modelCode": clean, "brochureId": brochure_id},
            request=request,
        )
        return {"deleted": True, "brochureId": brochure_id}
