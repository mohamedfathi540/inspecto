"""Controller for Product Fabric Cutting Patterns (SVG upload, sanitization & cleanup)."""

from __future__ import annotations

import os
import re
import uuid
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, Request, UploadFile

from ..config import get_settings
from ..database import resolve_upload_dir
from ..helpers.audit_actions import AuditAction
from ..models.pattern_model import PatternModel
from .audit_log_controller import record_audit

FORBIDDEN_SVG_TAGS = {"script", "foreignobject", "iframe", "object", "embed", "applet"}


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


def _local_tag_name(tag: str) -> str:
    if "}" in tag:
        return tag.split("}", 1)[1].lower()
    return tag.lower()


def sanitize_svg_bytes(raw_bytes: bytes) -> bytes:
    """Validate that raw_bytes is well-formed SVG XML and strip dangerous tags/attributes."""
    try:
        text = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        try:
            text = raw_bytes.decode("latin-1")
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid SVG text encoding")

    # Strip any DOCTYPE / ENTITY declarations to prevent XXE / billion laughs
    text = re.sub(r"<!DOCTYPE[^>]*>", "", text, flags=re.IGNORECASE | re.DOTALL)
    text = re.sub(r"<!ENTITY[^>]*>", "", text, flags=re.IGNORECASE | re.DOTALL)

    try:
        root = ET.fromstring(text.encode("utf-8"))
    except ET.ParseError:
        raise HTTPException(status_code=400, detail="Invalid or corrupted SVG file")

    if _local_tag_name(root.tag) != "svg":
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid SVG document")

    def _clean_elem(elem: ET.Element) -> None:
        # Remove dangerous child elements
        for child in list(elem):
            if _local_tag_name(child.tag) in FORBIDDEN_SVG_TAGS:
                elem.remove(child)
            else:
                _clean_elem(child)
        # Remove inline event handlers (on*) and javascript: URIs
        for attr_name in list(elem.attrib.keys()):
            local_attr = _local_tag_name(attr_name)
            val = (elem.attrib.get(attr_name) or "").strip()
            if local_attr.startswith("on") or "javascript:" in val.lower():
                del elem.attrib[attr_name]

    _clean_elem(root)
    return ET.tostring(root, encoding="utf-8", xml_declaration=True)


class PatternController:
    def __init__(self) -> None:
        self.repo = PatternModel.create_instance()

    def list_patterns(self, model_code: str) -> List[Dict[str, Any]]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.product_exists(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")
        return self.repo.list_patterns(clean)

    async def upload_pattern(
        self,
        model_code: str,
        *,
        file: UploadFile,
        title: str,
        part_label: str = "الكسوة الخارجية",
        notes: str = "",
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.product_exists(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")

        orig_name = (file.filename or "pattern.svg").strip()
        if not orig_name.lower().endswith(".svg") and (file.content_type or "").lower() != "image/svg+xml":
            raise HTTPException(status_code=400, detail="Only .svg pattern files are allowed")

        max_bytes = max(get_settings().MAX_UPLOAD_MB, 20) * 1024 * 1024
        raw_bytes = await file.read(max_bytes + 1)
        if len(raw_bytes) == 0:
            raise HTTPException(status_code=400, detail="Uploaded SVG file is empty")
        if len(raw_bytes) > max_bytes:
            raise HTTPException(status_code=413, detail="SVG file exceeds maximum allowed size")

        safe_svg = sanitize_svg_bytes(raw_bytes)

        rel_path = f"patterns/{clean}/{uuid.uuid4().hex}.svg"
        target_path = _safe_resolve_under_uploads(rel_path)
        target_path.parent.mkdir(parents=True, exist_ok=True)
        target_path.write_bytes(safe_svg)

        final_title = (title or "").strip() or Path(orig_name).stem
        record = self.repo.create_pattern(
            clean,
            title=final_title,
            part_label=part_label or "الكسوة الخارجية",
            file_path=rel_path,
            original_filename=orig_name,
            file_size_bytes=len(safe_svg),
            notes=notes,
            uploaded_by=str(actor.get("full_name") or actor.get("username") or ""),
        )
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="product_pattern",
            entity_id=f"{clean}:{record['id']}",
            details={"modelCode": clean, "title": final_title, "filename": orig_name},
            request=request,
        )
        return record

    def delete_pattern(
        self,
        model_code: str,
        pattern_id: int,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        old_path = self.repo.delete_pattern(clean, pattern_id)
        if old_path is None:
            raise HTTPException(status_code=404, detail="Pattern not found")
        try:
            p = _safe_resolve_under_uploads(old_path)
            if p.is_file():
                p.unlink()
        except Exception:
            pass
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="product_pattern",
            entity_id=f"{clean}:{pattern_id}",
            details={"modelCode": clean, "deleted": True},
            request=request,
        )
        return {"deleted": True, "id": pattern_id}
