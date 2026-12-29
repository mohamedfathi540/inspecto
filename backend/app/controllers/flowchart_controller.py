"""Controller for Product Part Process Flowcharts and Step Photos."""

from __future__ import annotations

import io
import os
import re
import shutil
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, Request, UploadFile
from PIL import Image, UnidentifiedImageError

from ..config import get_settings
from ..database import resolve_upload_dir
from ..helpers.audit_actions import AuditAction
from ..helpers.image_optimizer import optimize_product_image
from ..models.flowchart_model import FlowchartModel
from ..schemas.spec_schemas import (
    FlowchartCopyRequest,
    FlowchartPartCreate,
    FlowchartPartUpdate,
    FlowchartReorderRequest,
    FlowchartStepCreate,
    FlowchartStepUpdate,
)
from .audit_log_controller import record_audit

ALLOWED_IMAGE_MIMES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP"}


def _sanitize_model_code(raw: str) -> str:
    clean = re.sub(r"[^A-Z0-9_-]", "", (raw or "").strip().upper())
    if not clean or len(clean) > 32:
        raise HTTPException(status_code=400, detail="Invalid product model code")
    return clean


def _safe_resolve_under_uploads(rel_path: str) -> Path:
    upload_root = resolve_upload_dir()
    candidate = (upload_root / rel_path.lstrip("/")).resolve()
    root_str = str(upload_root) + os.sep
    if not str(candidate).startswith(root_str):
        raise HTTPException(status_code=400, detail="Invalid file path")
    return candidate


def _try_unlink(rel_path: Optional[str]) -> None:
    if not rel_path:
        return
    try:
        p = _safe_resolve_under_uploads(rel_path)
        if p.is_file():
            p.unlink()
    except Exception:
        pass


class FlowchartController:
    def __init__(self) -> None:
        self.repo = FlowchartModel.create_instance()

    def list_steps(
        self, model_code: str, part_slug: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.product_exists(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")
        return self.repo.list_steps(clean, part_slug=part_slug)

    def create_step(
        self,
        model_code: str,
        payload: FlowchartStepCreate,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.product_exists(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")
        step = self.repo.create_step(
            clean,
            part_slug=payload.partSlug,
            title=payload.title,
            description=payload.description,
            node_type=payload.nodeType,
            qc_criteria=payload.qcCriteria,
            step_order=payload.stepOrder,
            created_by=str(actor.get("username") or ""),
        )
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="flowchart_step",
            entity_id=f"{clean}:{step['id']}",
            details={"modelCode": clean, "partSlug": step["partSlug"], "title": step["title"]},
            request=request,
        )
        return step

    def update_step(
        self,
        model_code: str,
        step_id: int,
        payload: FlowchartStepUpdate,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        updated = self.repo.update_step(
            clean,
            step_id,
            part_slug=payload.partSlug,
            title=payload.title,
            description=payload.description,
            node_type=payload.nodeType,
            qc_criteria=payload.qcCriteria,
            step_order=payload.stepOrder,
        )
        if not updated:
            raise HTTPException(status_code=404, detail="Flowchart step not found")
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="flowchart_step",
            entity_id=f"{clean}:{step_id}",
            details={"modelCode": clean, "partSlug": updated["partSlug"], "title": updated["title"]},
            request=request,
        )
        return updated

    def delete_step(
        self,
        model_code: str,
        step_id: int,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        res = self.repo.delete_step(clean, step_id)
        if not res:
            raise HTTPException(status_code=404, detail="Flowchart step not found")
        _try_unlink(res.get("oldPhotoPath"))
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="flowchart_step",
            entity_id=f"{clean}:{step_id}",
            details={"modelCode": clean, "deleted": True},
            request=request,
        )
        return {"deleted": True, "stepId": step_id}

    async def upload_step_photo(
        self,
        model_code: str,
        step_id: int,
        file: UploadFile,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.get_step(clean, step_id):
            raise HTTPException(status_code=404, detail="Flowchart step not found")

        content_type = (file.content_type or "").lower().strip()
        if content_type not in ALLOWED_IMAGE_MIMES:
            raise HTTPException(
                status_code=400,
                detail="Unsupported image format. Allowed: JPEG, PNG, WEBP.",
            )

        max_bytes = get_settings().MAX_UPLOAD_MB * 1024 * 1024
        raw_bytes = await file.read(max_bytes + 1)
        if len(raw_bytes) == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty")
        if len(raw_bytes) > max_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"Image exceeds maximum size of {get_settings().MAX_UPLOAD_MB} MB",
            )

        try:
            with Image.open(io.BytesIO(raw_bytes)) as img:
                detected_fmt = (img.format or "").upper()
                img.verify()
        except (UnidentifiedImageError, Exception):
            raise HTTPException(status_code=400, detail="Invalid or corrupted image file")

        if detected_fmt not in ALLOWED_PIL_FORMATS:
            raise HTTPException(
                status_code=400,
                detail="Image content must be JPEG, PNG, or WEBP",
            )

        out_bytes, out_ext = optimize_product_image(raw_bytes)
        filename = f"{uuid.uuid4().hex}{out_ext}"
        rel_path = f"flowcharts/{clean}/{filename}"
        target_path = _safe_resolve_under_uploads(rel_path)
        target_path.parent.mkdir(parents=True, exist_ok=True)
        target_path.write_bytes(out_bytes)

        res = self.repo.set_step_photo(clean, step_id, rel_path)
        if not res:
            _try_unlink(rel_path)
            raise HTTPException(status_code=404, detail="Flowchart step not found")

        _try_unlink(res.get("oldPhotoPath"))
        record_audit(
            actor=actor,
            action=AuditAction.PHOTO_UPLOADED,
            entity_type="flowchart_step_photo",
            entity_id=f"{clean}:{step_id}",
            details={"modelCode": clean, "stepId": step_id},
            request=request,
        )
        return res["step"]

    def delete_step_photo(
        self,
        model_code: str,
        step_id: int,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        res = self.repo.set_step_photo(clean, step_id, None)
        if not res:
            raise HTTPException(status_code=404, detail="Flowchart step not found")
        _try_unlink(res.get("oldPhotoPath"))
        record_audit(
            actor=actor,
            action=AuditAction.PHOTO_DELETED,
            entity_type="flowchart_step_photo",
            entity_id=f"{clean}:{step_id}",
            details={"modelCode": clean, "stepId": step_id},
            request=request,
        )
        return res["step"]

    def reorder_steps(
        self,
        model_code: str,
        payload: FlowchartReorderRequest,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> List[Dict[str, Any]]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.product_exists(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")
        steps = self.repo.reorder_steps(clean, payload.partSlug, payload.stepIds)
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="flowchart_reorder",
            entity_id=f"{clean}:{payload.partSlug}",
            details={"modelCode": clean, "partSlug": payload.partSlug, "stepIds": payload.stepIds},
            request=request,
        )
        return steps

    def list_sources(self) -> List[Dict[str, Any]]:
        return self.repo.list_products_with_flowcharts()

    def copy_from_product(
        self,
        target_model_code: str,
        payload: FlowchartCopyRequest,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> List[Dict[str, Any]]:
        target = _sanitize_model_code(target_model_code)
        source = _sanitize_model_code(payload.sourceModelCode)
        if target == source:
            raise HTTPException(status_code=400, detail="Source and target product cannot be the same")
        if not self.repo.product_exists(target):
            raise HTTPException(status_code=404, detail=f"Product {target} not found")
        if not self.repo.product_exists(source):
            raise HTTPException(status_code=404, detail=f"Source product {source} not found")

        src_steps = self.repo.list_raw_steps(source, part_slug=payload.partSlug)
        if not src_steps:
            raise HTTPException(status_code=404, detail=f"No flowchart steps found on {source}")

        if payload.replaceExisting:
            old_photos = self.repo.clear_steps(target, part_slug=payload.partSlug)
            for p in old_photos:
                _try_unlink(p)

        username = str(actor.get("username") or "")
        for st in src_steps:
            created = self.repo.create_step(
                target,
                part_slug=st["part_slug"],
                title=st["title"],
                description=st["description"] or "",
                node_type=st["node_type"] or "process",
                qc_criteria=st["qc_criteria"] or "",
                created_by=username,
            )
            src_photo = st.get("photo_path")
            if src_photo:
                try:
                    src_file = _safe_resolve_under_uploads(src_photo)
                    if src_file.is_file():
                        ext = src_file.suffix.lower() or ".webp"
                        new_rel = f"flowcharts/{target}/{uuid.uuid4().hex}{ext}"
                        dst_file = _safe_resolve_under_uploads(new_rel)
                        dst_file.parent.mkdir(parents=True, exist_ok=True)
                        shutil.copy2(src_file, dst_file)
                        self.repo.set_step_photo(target, created["id"], new_rel)
                except Exception:
                    pass

        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="flowchart_copy",
            entity_id=f"{source}->{target}",
            details={
                "sourceModelCode": source,
                "targetModelCode": target,
                "partSlug": payload.partSlug,
                "copiedCount": len(src_steps),
            },
            request=request,
        )
        return self.repo.list_steps(target, part_slug=payload.partSlug)

    # ── Custom & Renamed Flowchart Parts ────────────────────────────────────

    def list_parts(self, model_code: str) -> List[Dict[str, Any]]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.product_exists(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")
        return self.repo.list_parts(clean)

    def create_part(
        self,
        model_code: str,
        payload: FlowchartPartCreate,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.product_exists(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")
        new_slug = f"custom_{uuid.uuid4().hex[:8]}"
        part = self.repo.upsert_part(
            clean,
            new_slug,
            label_ar=payload.labelAr,
            label_en=payload.labelEn or payload.labelAr,
            is_custom=True,
        )
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="flowchart_part",
            entity_id=f"{clean}:{new_slug}",
            details={"modelCode": clean, "partSlug": new_slug, "labelAr": part["labelAr"]},
            request=request,
        )
        return part

    def rename_part(
        self,
        model_code: str,
        part_slug: str,
        payload: FlowchartPartUpdate,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.product_exists(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")
        clean_part = re.sub(r"[^a-z0-9_-]", "", (part_slug or "").strip().lower())
        if not clean_part:
            raise HTTPException(status_code=400, detail="Invalid flowchart part slug")
        is_custom = clean_part.startswith("custom_")
        part = self.repo.upsert_part(
            clean,
            clean_part,
            label_ar=payload.labelAr,
            label_en=payload.labelEn or payload.labelAr,
            is_custom=is_custom,
        )
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="flowchart_part",
            entity_id=f"{clean}:{clean_part}",
            details={"modelCode": clean, "partSlug": clean_part, "labelAr": part["labelAr"]},
            request=request,
        )
        return part

    def delete_part(
        self,
        model_code: str,
        part_slug: str,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.product_exists(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")
        clean_part = re.sub(r"[^a-z0-9_-]", "", (part_slug or "").strip().lower())
        if not clean_part.startswith("custom_"):
            raise HTTPException(status_code=400, detail="Only custom flowcharts can be deleted")
        old_photos = self.repo.delete_part(clean, clean_part)
        for p in old_photos:
            _try_unlink(p)
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="flowchart_part",
            entity_id=f"{clean}:{clean_part}",
            details={"modelCode": clean, "partSlug": clean_part, "deleted": True},
            request=request,
        )
        return {"deleted": True, "partSlug": clean_part}
