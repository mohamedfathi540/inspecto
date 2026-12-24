"""Idempotent Excel (.xlsm / .xlsx) Full-Spec & Embedded Photo Importer."""

import hashlib
import io
import os
import re
import uuid
import zipfile
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import openpyxl
from fastapi import HTTPException, Request
from PIL import Image, UnidentifiedImageError

from ..controllers.audit_log_controller import record_audit
from ..database import resolve_upload_dir
from ..helpers.audit_actions import AuditAction
from ..models.spec_model import SpecModel

SKIP_SHEETS = {"specs", "qc", "summary", "index", "template"}

PLACEHOLDER_RE = re.compile(r"^[\s0\-\–\—\.…_]+$")
ARABIC_CHAR_RE = re.compile(r"[\u0600-\u06FF]")
LATIN_CHAR_RE = re.compile(r"[A-Za-z]")


def _normalize_label(raw: Any) -> str:
    if raw is None:
        return ""
    text = str(raw).strip().lower()
    # Normalize common Arabic orthographic variants (أ إ آ -> ا, ة -> ه, ى -> ي)
    text = (
        text.replace("أ", "ا")
        .replace("إ", "ا")
        .replace("آ", "ا")
        .replace("ة", "ه")
        .replace("ى", "ي")
        .replace(":", "")
        .replace("：", "")
    )
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _clean_cell_value(val: Any) -> str:
    if val is None:
        return ""
    text = str(val).strip()
    if not text or PLACEHOLDER_RE.match(text):
        return ""
    if _normalize_label(text) in ("صوره المنتج", "product photo", "product image"):
        return ""
    return text


def _parse_float(val: str) -> Optional[float]:
    if not val:
        return None
    m = re.search(r"[-+]?\d+(?:\.\d+)?", val.replace(",", "."))
    if not m:
        return None
    try:
        num = float(m.group(0))
        return num if num != 0 else None
    except ValueError:
        return None


def _parse_int(val: str) -> Optional[int]:
    f = _parse_float(val)
    if f is None:
        return None
    iv = int(round(f))
    return iv if iv >= 1 else None


def _normalize_material(raw: str) -> str:
    low = (raw or "").strip().lower()
    if not low:
        return "Memory Foam"
    if "gel" in low or "جل" in low:
        return "GEL"
    if "micro" in low or "fiber" in low or "فايبر" in low or "مايكرو" in low:
        return "Micro Fiber"
    if "memory" in low or "ميموري" in low or "فيسكو" in low or "visco" in low:
        return "Memory Foam"
    if "foam" in low or "فوم" in low or "اسفنج" in low or "إسفنج" in low:
        return "Foam"
    return "Memory Foam"


def _split_bilingual_name(raw: str, fallback_code: str) -> Tuple[str, str]:
    clean = _clean_cell_value(raw)
    if not clean:
        return (fallback_code, "")

    # Split by newline or slash or pipe if both scripts exist
    parts = [p.strip() for p in re.split(r"[\n/|]+", clean) if p.strip()]
    en_parts: List[str] = []
    ar_parts: List[str] = []
    for p in parts:
        has_ar = bool(ARABIC_CHAR_RE.search(p))
        has_en = bool(LATIN_CHAR_RE.search(p))
        if has_ar and not has_en:
            ar_parts.append(p)
        elif has_en and not has_ar:
            en_parts.append(p)
        elif has_ar and has_en:
            # Separate dash-delimited bilingual segments like "Orthopedic Pillow - مخدة طبية"
            sub = [s.strip() for s in re.split(r"\s+[-–—]\s+", p) if s.strip()]
            if len(sub) >= 2:
                for s in sub:
                    if ARABIC_CHAR_RE.search(s) and not LATIN_CHAR_RE.search(s):
                        ar_parts.append(s)
                    else:
                        en_parts.append(s)
            else:
                # Separate Arabic and Latin runs within the same line (e.g., "Medical Mattress 10 CM   مرتبة طبية")
                ar_tokens = re.findall(r"[\u0600-\u06FF0-9\-\(\)]+", p)
                ar_only = " ".join(t for t in ar_tokens if ARABIC_CHAR_RE.search(t)).strip()
                en_only = re.sub(r"[\u0600-\u06FF]+", " ", p)
                en_only = re.sub(r"\s+", " ", en_only).strip(" -–—/")
                if en_only:
                    en_parts.append(en_only)
                if ar_only:
                    ar_parts.append(ar_only)

    name_en = " ".join(en_parts).strip() or clean
    name_ar = " ".join(ar_parts).strip()
    return (name_en[:160], name_ar[:200])


def _validate_zip_archive(raw_bytes: bytes) -> None:
    """Validate zip structure and prevent zip-slip path traversal before openpyxl parses XML."""
    try:
        with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
            for member in zf.namelist():
                norm = member.replace("\\", "/")
                if norm.startswith("/") or ".." in norm.split("/"):
                    raise HTTPException(status_code=400, detail="Unsafe archive entry detected in workbook")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=400, detail="File is not a valid Excel (.xlsm/.xlsx) archive")


# Normalized label -> field key
LABEL_MAP: Dict[str, str] = {
    "اسم المنتج": "__product_name",
    "product name": "__product_name",
    "كود المنتج": "__model_code",
    "product code": "__model_code",
    "العلامه التجاريه": "__brand",
    "brand": "__brand",
    "نوع الخامه": "__material",
    "material": "__material",
    "وزن الايزوسيانيت": "isocyanateWeightG",
    "وزن الأيزوسيانيت": "isocyanateWeightG",
    "isocyanate weight": "isocyanateWeightG",
    "وزن البوليول": "polyolWeightG",
    "polyol weight": "polyolWeightG",
    "اجمالي وزن الخامه": "totalRawWeightG",
    "total raw weight": "totalRawWeightG",
    "نسبه الخلط": "mixingRatio",
    "mixing ratio": "mixingRatio",
    "جل تبريد": "coolingGel",
    "cooling gel": "coolingGel",
    "مكونات الكسوه الخارجيه": "outerCoverComponents",
    "تفاصيل الكسوه الخارجيه": "outerCoverDetails",
    "غلاف او كسوه داخلي": "hasInnerCover",
    "غلاف او كسوه داخلى": "hasInnerCover",
    "خواص الكسوه الداخليه": "innerCoverSpecs",
    "الابعاد": "dimensionsCm",
    "dimensions": "dimensionsCm",
    "عدد القطع في الكرتون": "__std_box_qty",
    "عدد القطع فى الكرتون": "__std_box_qty",
    "وزن المنتج": "netWeightSpec",
    "الوزن الصافي": "netWeightSpec",
    "الوزن الصافى": "netWeightSpec",
    "الوزن الاجمالي بالكسوه": "grossWeightSpec",
    "الوزن الاجمالي": "grossWeightSpec",
    "ابعاد الكرتونه": "cartonDimensionsCm",
    "التعبئه النهائيه": "cartonDimensionsCm",
    "الالوان المتاحه": "availableColors",
    "الانضغاط": "compressionSpec",
    "زمن الارتداد": "reboundTimeSpec",
    "كود الباركود (gs1)": "gs1Barcode",
    "كود الباركود": "gs1Barcode",
    "gs1 barcode": "gs1Barcode",
    "الوصف": "descriptionAr",
    "description": "descriptionEn",
    "الاستخدام": "intendedUseAr",
    "الاستخدام الاساسي": "intendedUseAr",
    "الاستخدام الاساسى": "intendedUseAr",
    "intended use": "intendedUseEn",
    "usage instructions": "intendedUseEn",
    "غير مناسب لـ": "contraindications",
    "غير مناسب ل": "contraindications",
    "contraindications": "contraindications",
    "الضمان": "warranty",
    "warranty": "warranty",
    "تصنيف الجهاز": "deviceClassification",
    "device classification": "deviceClassification",
    "التعبئه الاوليه": "primaryPackaging",
    "محتويات العلبه": "boxContents",
    "تعليمات الغسيل": "washingInstructions",
    "ملصقات وتعليمات التحذير ان وجدت": "warningLabels",
    "توافق المنتج مع المعايير": "standardsCompliance",
    "ملاحظات": "extraNotes",
    "notes": "extraNotes",
}


def _match_label_field(norm_label: str) -> Optional[str]:
    if not norm_label:
        return None
    if norm_label in LABEL_MAP:
        return LABEL_MAP[norm_label]
    for key, target in LABEL_MAP.items():
        if key in norm_label:
            return target
    return None


class SpecImportService:
    def __init__(self) -> None:
        self.repo = SpecModel.create_instance()

    def _extract_sheet_images(self, ws: Any, model_code: str, uploaded_by: str) -> int:
        images = getattr(ws, "_images", None) or []
        if not images:
            return 0

        upload_root = resolve_upload_dir()
        root_str = str(upload_root) + os.sep
        imported = 0

        for img_obj in images:
            try:
                raw_img = img_obj._data()
            except Exception:
                continue
            if not raw_img:
                continue

            # Validate & normalize image format using Pillow
            try:
                with Image.open(io.BytesIO(raw_img)) as pil_img:
                    fmt = (pil_img.format or "PNG").upper()
                    if fmt == "JPEG":
                        ext = ".jpg"
                        out_bytes = raw_img
                    elif fmt == "PNG":
                        ext = ".png"
                        out_bytes = raw_img
                    elif fmt == "WEBP":
                        ext = ".webp"
                        out_bytes = raw_img
                    else:
                        buf = io.BytesIO()
                        pil_img.convert("RGB").save(buf, format="PNG")
                        out_bytes = buf.getvalue()
                        ext = ".png"
            except (UnidentifiedImageError, Exception):
                continue

            sha256_hex = hashlib.sha256(out_bytes).hexdigest()
            if self.repo.has_photo_sha256(model_code, sha256_hex):
                continue

            filename = f"{uuid.uuid4().hex}{ext}"
            rel_path = f"products/{model_code}/{filename}"
            target_path = (upload_root / rel_path).resolve()
            if not str(target_path).startswith(root_str):
                continue
            target_path.parent.mkdir(parents=True, exist_ok=True)
            target_path.write_bytes(out_bytes)

            is_first = not self.repo.has_any_photo(model_code)
            self.repo.add_photo(
                model_code=model_code,
                file_path=rel_path,
                caption="",
                is_primary=is_first,
                uploaded_by=uploaded_by,
                sha256_hex=sha256_hex,
            )
            imported += 1

        return imported

    def import_workbook_bytes(
        self,
        *,
        raw_bytes: bytes,
        category_slug: str,
        actor: Optional[Dict[str, Any]] = None,
        request: Optional[Request] = None,
        source_filename: str = "",
    ) -> Dict[str, Any]:
        cat = (category_slug or "").strip().lower()
        if not self.repo.category_exists(cat):
            raise HTTPException(status_code=400, detail=f"Unknown category '{category_slug}'")

        _validate_zip_archive(raw_bytes)

        # keep_vba=False strips any active macro content while parsing cells and embedded images
        try:
            wb = openpyxl.load_workbook(io.BytesIO(raw_bytes), data_only=True, keep_vba=False)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Failed to parse Excel workbook: {exc}")

        models_created = 0
        models_updated = 0
        specs_upserted = 0
        photos_imported = 0
        warnings: List[str] = []
        uploaded_by = str((actor or {}).get("username") or "xlsm-import")

        for sheet_name in wb.sheetnames:
            if sheet_name.strip().lower() in SKIP_SHEETS:
                continue
            ws = wb[sheet_name]

            parsed_meta: Dict[str, Any] = {}
            spec_data: Dict[str, Any] = {}

            for row in ws.iter_rows(min_col=1, max_col=2, values_only=True):
                label_raw = row[0] if len(row) > 0 else None
                val_raw = row[1] if len(row) > 1 else None
                norm_label = _normalize_label(label_raw)
                field_key = _match_label_field(norm_label)
                if not field_key:
                    continue
                val_clean = _clean_cell_value(val_raw)
                if not val_clean:
                    continue

                if field_key.startswith("__"):
                    parsed_meta[field_key] = val_clean
                elif field_key in ("isocyanateWeightG", "polyolWeightG", "totalRawWeightG"):
                    num = _parse_float(val_clean)
                    if num is not None:
                        spec_data[field_key] = num
                else:
                    spec_data[field_key] = val_clean

            raw_code = parsed_meta.get("__model_code") or sheet_name
            model_code = re.sub(r"[^A-Z0-9_-]", "", str(raw_code).strip().upper())
            if not model_code or len(model_code) < 2:
                warnings.append(f"Skipped sheet '{sheet_name}': could not determine valid model code")
                continue

            name_en, name_ar = _split_bilingual_name(
                parsed_meta.get("__product_name", ""), fallback_code=model_code
            )
            material = _normalize_material(parsed_meta.get("__material", ""))
            brand = parsed_meta.get("__brand") or "HT Medical"
            std_box_qty = _parse_int(parsed_meta.get("__std_box_qty", ""))

            existed = self.repo.get_product_full_detail(model_code) is not None
            self.repo.upsert_product_and_spec(
                model_code,
                material=material,
                name_en=name_en,
                name_ar=name_ar,
                std_box_qty=std_box_qty,
                category_slug=cat,
                brand=brand,
                is_active=True,
                spec_data=spec_data,
                preserve_existing_on_empty=True,
            )
            if existed:
                models_updated += 1
            else:
                models_created += 1
            specs_upserted += 1

            photos_imported += self._extract_sheet_images(ws, model_code, uploaded_by)

        wb.close()

        summary = {
            "categorySlug": cat,
            "modelsCreated": models_created,
            "modelsUpdated": models_updated,
            "specsUpserted": specs_upserted,
            "photosImported": photos_imported,
            "warnings": warnings,
        }

        if actor is not None:
            record_audit(
                actor=actor,
                action=AuditAction.SPEC_IMPORTED,
                entity_type="product_spec_import",
                entity_id=cat,
                details={
                    "filename": source_filename,
                    "modelsCreated": models_created,
                    "modelsUpdated": models_updated,
                    "photosImported": photos_imported,
                },
                request=request,
            )

        return summary

    def import_workbook_path(self, file_path: Path, category_slug: str) -> Dict[str, Any]:
        raw_bytes = file_path.read_bytes()
        return self.import_workbook_bytes(
            raw_bytes=raw_bytes,
            category_slug=category_slug,
            actor=None,
            request=None,
            source_filename=file_path.name,
        )
