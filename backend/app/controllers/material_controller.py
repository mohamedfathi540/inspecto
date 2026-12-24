"""Controller for 4-Section Factory Materials, Sections, and Product BOM."""

from typing import Any, Dict, List, Optional
from fastapi import HTTPException, Request

from ..helpers.audit_actions import AuditAction
from ..models.material_model import MaterialModel
from ..schemas.material_schemas import (
    FactorySectionCreate,
    FactorySectionUpdate,
    MaterialExtendedCreate,
    MaterialExtendedUpdate,
)
from .audit_log_controller import record_audit


class MaterialController:
    def __init__(self) -> None:
        self.repo = MaterialModel.create_instance()

    # -------------------- Sections --------------------
    def list_sections(self) -> List[Dict[str, Any]]:
        return self.repo.list_sections_with_counts()

    def create_section(
        self,
        payload: FactorySectionCreate,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        if self.repo.get_section(payload.slug):
            raise HTTPException(status_code=409, detail=f"Section '{payload.slug}' already exists")
        created = self.repo.upsert_section(
            slug=payload.slug,
            name_en=payload.nameEn,
            name_ar=payload.nameAr,
            description=payload.description,
            icon=payload.icon,
            field_schema=[f.model_dump() for f in payload.fieldSchema],
            sort_order=payload.sortOrder,
            is_active=payload.isActive,
        )
        record_audit(
            actor=actor,
            action=AuditAction.SECTION_CREATED,
            entity_type="factory_section",
            entity_id=created["slug"],
            details={"nameEn": created["nameEn"], "fieldsCount": len(created["fieldSchema"])},
            request=request,
        )
        return created

    def update_section(
        self,
        slug: str,
        payload: FactorySectionUpdate,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        if not self.repo.get_section(slug):
            raise HTTPException(status_code=404, detail=f"Section '{slug}' not found")
        updated = self.repo.upsert_section(
            slug=slug,
            name_en=payload.nameEn,
            name_ar=payload.nameAr,
            description=payload.description,
            icon=payload.icon,
            field_schema=[f.model_dump() for f in payload.fieldSchema],
            sort_order=payload.sortOrder,
            is_active=payload.isActive,
        )
        record_audit(
            actor=actor,
            action=AuditAction.SECTION_UPDATED,
            entity_type="factory_section",
            entity_id=updated["slug"],
            details={"nameEn": updated["nameEn"], "fieldsCount": len(updated["fieldSchema"])},
            request=request,
        )
        return updated

    # -------------------- Materials --------------------
    def list_materials(
        self,
        section: Optional[str] = None,
        search: Optional[str] = None,
        include_inactive: bool = False,
    ) -> List[Dict[str, Any]]:
        return self.repo.list_materials(
            section_slug=section,
            search=search,
            include_inactive=include_inactive,
        )

    def create_material(
        self,
        payload: MaterialExtendedCreate,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        if not self.repo.get_section(payload.sectionSlug):
            raise HTTPException(status_code=400, detail=f"Unknown factory section '{payload.sectionSlug}'")
        try:
            created = self.repo.create_material(
                code=payload.code,
                name=payload.name,
                category=payload.category,
                supplier=payload.supplier,
                unit=payload.unit,
                notes=payload.notes,
                section_slug=payload.sectionSlug,
                sub_category=payload.subCategory,
                specs=payload.specs,
                is_active=payload.isActive,
            )
        except ValueError as exc:
            raise HTTPException(status_code=409, detail=str(exc))

        record_audit(
            actor=actor,
            action=AuditAction.MATERIAL_CREATED,
            entity_type="raw_material",
            entity_id=str(created["id"]),
            details={
                "code": created["code"],
                "name": created["name"],
                "sectionSlug": created["sectionSlug"],
            },
            request=request,
        )
        return created

    def update_material(
        self,
        material_id: int,
        payload: MaterialExtendedUpdate,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        if not self.repo.get_section(payload.sectionSlug):
            raise HTTPException(status_code=400, detail=f"Unknown factory section '{payload.sectionSlug}'")
        try:
            updated = self.repo.update_material(
                material_id,
                code=payload.code,
                name=payload.name,
                category=payload.category,
                supplier=payload.supplier,
                unit=payload.unit,
                notes=payload.notes,
                section_slug=payload.sectionSlug,
                sub_category=payload.subCategory,
                specs=payload.specs,
                is_active=payload.isActive,
            )
        except ValueError as exc:
            raise HTTPException(status_code=409, detail=str(exc))
        if not updated:
            raise HTTPException(status_code=404, detail=f"Raw material {material_id} not found")

        record_audit(
            actor=actor,
            action=AuditAction.MATERIAL_UPDATED,
            entity_type="raw_material",
            entity_id=str(material_id),
            details={
                "code": updated["code"],
                "name": updated["name"],
                "sectionSlug": updated["sectionSlug"],
            },
            request=request,
        )
        return updated

    def delete_material(
        self,
        material_id: int,
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        existing = self.repo.get_material(material_id)
        if not existing:
            raise HTTPException(status_code=404, detail=f"Raw material {material_id} not found")
        if self.repo.is_referenced_by_batches(material_id):
            raise HTTPException(
                status_code=409,
                detail="Cannot delete material because it is referenced by one or more production batches. Deactivate it instead.",
            )
        self.repo.delete_material(material_id)
        record_audit(
            actor=actor,
            action=AuditAction.MATERIAL_DELETED,
            entity_type="raw_material",
            entity_id=str(material_id),
            details={"code": existing["code"], "sectionSlug": existing["sectionSlug"]},
            request=request,
        )
        return {"deleted": material_id}

    # -------------------- Product BOM --------------------
    def list_product_bom(self, model_code: str) -> List[Dict[str, Any]]:
        return self.repo.list_product_bom(model_code)

    def replace_product_bom(
        self,
        model_code: str,
        items: List[Dict[str, Any]],
        *,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> List[Dict[str, Any]]:
        try:
            bom = self.repo.replace_product_bom(model_code, items)
        except LookupError as exc:
            raise HTTPException(status_code=404, detail=str(exc))

        record_audit(
            actor=actor,
            action=AuditAction.BOM_UPDATED,
            entity_type="product_bom",
            entity_id=model_code.strip().upper(),
            details={"itemsCount": len(bom)},
            request=request,
        )
        return bom
