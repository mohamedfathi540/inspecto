"""Controller for Product Categories, Full Specifications, and Safe Photo Uploads."""

import hashlib
import io
import os
import re
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, Request, UploadFile
from PIL import Image, UnidentifiedImageError

from ..config import get_settings
from ..database import resolve_upload_dir
from ..helpers.audit_actions import AuditAction
from ..helpers.image_optimizer import optimize_product_image
from ..models.spec_model import SpecModel
from ..schemas.spec_schemas import ProductCreateWithSpecRequest
from .audit_log_controller import record_audit

ALLOWED_IMAGE_MIMES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

PIL_FORMAT_TO_EXT = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp",
}


def _sanitize_model_code(raw: str) -> str:
    cleaned = re.sub(r"[^A-Z0-9_-]", "", (raw or "").strip().upper())
    if not cleaned or cleaned != (raw or "").strip().upper():
        raise HTTPException(status_code=400, detail="Invalid model code format")
    return cleaned


def _safe_resolve_under_uploads(rel_path: str) -> Path:
    upload_root = resolve_upload_dir()
    normalized = rel_path.replace("\\", "/").lstrip("/")
    if ".." in normalized.split("/"):
        raise HTTPException(status_code=400, detail="Invalid file path")
    candidate = (upload_root / normalized).resolve()
    root_str = str(upload_root) + os.sep
    if not str(candidate).startswith(root_str):
        raise HTTPException(status_code=400, detail="Invalid file path")
    return candidate


class SpecController:
    def __init__(self) -> None:
        self.repo = SpecModel.create_instance()

    def list_categories(self) -> List[Dict[str, Any]]:
        return self.repo.list_categories_with_counts()

    def list_products(
        self,
        category: Optional[str] = None,
        material: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        return self.repo.list_products(category_slug=category, material=material, search=search)

    def get_product_detail(self, model_code: str) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        detail = self.repo.get_product_full_detail(clean)
        if not detail:
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")
        return detail

    def upsert_product_spec(
        self,
        model_code: str,
        payload: ProductCreateWithSpecRequest,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        if payload.categorySlug and not self.repo.category_exists(payload.categorySlug):
            raise HTTPException(status_code=400, detail=f"Unknown category '{payload.categorySlug}'")

        updated = self.repo.upsert_product_and_spec(
            clean,
            material=payload.material,
            name_en=payload.nameEn,
            name_ar=payload.nameAr,
            std_box_qty=payload.stdBoxQty,
            category_slug=payload.categorySlug,
            brand=payload.brand,
            is_active=payload.isActive,
            spec_data=payload.spec.model_dump(),
        )
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="product_spec",
            entity_id=clean,
            details={
                "categorySlug": updated.get("categorySlug"),
                "material": updated.get("material"),
                "nameEn": updated.get("nameEn"),
            },
            request=request,
        )
        return updated

    async def upload_photo(
        self,
        model_code: str,
        file: UploadFile,
        *,
        caption: str = "",
        is_primary: bool = False,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.get_product_full_detail(clean):
            raise HTTPException(status_code=404, detail=f"Product {clean} not found")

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

        # Verify magic bytes and image integrity via Pillow
        # TODO(security): Integrate antivirus/malware scanning for uploaded files in production.
        try:
            with Image.open(io.BytesIO(raw_bytes)) as img:
                detected_fmt = (img.format or "").upper()
                img.verify()
        except (UnidentifiedImageError, Exception):
            raise HTTPException(status_code=400, detail="Invalid or corrupted image file")

        ext = PIL_FORMAT_TO_EXT.get(detected_fmt)
        if not ext:
            raise HTTPException(
                status_code=400,
                detail="Image content must be JPEG, PNG, or WEBP",
            )

        out_bytes, out_ext = optimize_product_image(raw_bytes)
        sha256_hex = hashlib.sha256(out_bytes).hexdigest()
        filename = f"{uuid.uuid4().hex}{out_ext}"
        rel_path = f"products/{clean}/{filename}"
        target_path = _safe_resolve_under_uploads(rel_path)
        target_path.parent.mkdir(parents=True, exist_ok=True)
        target_path.write_bytes(out_bytes)

        photo = self.repo.add_photo(
            model_code=clean,
            file_path=rel_path,
            caption=caption,
            is_primary=is_primary,
            uploaded_by=str(actor.get("username") or ""),
            sha256_hex=sha256_hex,
        )
        record_audit(
            actor=actor,
            action=AuditAction.PHOTO_UPLOADED,
            entity_type="product_photo",
            entity_id=f"{clean}:{photo['id']}",
            details={"modelCode": clean, "photoId": photo["id"], "caption": caption, "isPrimary": photo["isPrimary"]},
            request=request,
        )
        return photo

    def set_primary_photo(
        self,
        model_code: str,
        photo_id: int,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        if not self.repo.set_primary_photo(clean, photo_id):
            raise HTTPException(status_code=404, detail="Photo not found")
        record_audit(
            actor=actor,
            action=AuditAction.SPEC_UPDATED,
            entity_type="product_photo",
            entity_id=f"{clean}:{photo_id}",
            details={"modelCode": clean, "primaryPhotoId": photo_id},
            request=request,
        )
        return {"modelCode": clean, "primaryPhotoId": photo_id}

    def delete_photo(
        self,
        model_code: str,
        photo_id: int,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        clean = _sanitize_model_code(model_code)
        rel_path = self.repo.delete_photo(clean, photo_id)
        if not rel_path:
            raise HTTPException(status_code=404, detail="Photo not found")

        try:
            disk_path = _safe_resolve_under_uploads(rel_path)
            if disk_path.exists() and disk_path.is_file():
                disk_path.unlink()
        except Exception:
            pass

        record_audit(
            actor=actor,
            action=AuditAction.PHOTO_DELETED,
            entity_type="product_photo",
            entity_id=f"{clean}:{photo_id}",
            details={"modelCode": clean, "photoId": photo_id},
            request=request,
        )
        return {"deleted": photo_id, "modelCode": clean}
