"""API Router for Incoming Material Inspection (IQC)."""

from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import StreamingResponse

from ..controllers.auth_dependencies import get_current_user, require_permission
from ..controllers.iqc_controller import IQCController
from ..helpers.permissions import Permission
from ..schemas.iqc_schemas import (
    IQCInspectionCreate,
    IQCInspectionResponse,
    IQCMaterialSummary,
    IQCTemplateResponse,
    IQCTemplateUpsert,
)

router = APIRouter(
    prefix="/api/v1/iqc",
    tags=["Incoming Material Inspection (IQC)"],
    dependencies=[Depends(get_current_user)],
)

ctrl = IQCController()


@router.get(
    "/materials",
    response_model=List[IQCMaterialSummary],
    dependencies=[Depends(require_permission(Permission.IQC_VIEW))],
)
def list_iqc_materials(
    section: Optional[str] = Query(None),
    sub_category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    return ctrl.list_materials(section_slug=section, sub_category=sub_category, search=search)


@router.get(
    "/materials/{material_id}/template",
    response_model=IQCTemplateResponse,
    dependencies=[Depends(require_permission(Permission.IQC_VIEW))],
)
def get_material_iqc_template(material_id: int):
    return ctrl.get_template(material_id)


@router.put(
    "/materials/{material_id}/template",
    response_model=IQCTemplateResponse,
    dependencies=[Depends(require_permission(Permission.IQC_MANAGE))],
)
def upsert_material_iqc_template(
    material_id: int,
    payload: IQCTemplateUpsert,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return ctrl.upsert_template(material_id, payload.model_dump(), actor=current_user, request=request)


@router.post(
    "/materials/{material_id}/template/generate-default",
    response_model=IQCTemplateResponse,
    dependencies=[Depends(require_permission(Permission.IQC_MANAGE))],
)
def generate_default_material_iqc_template(
    material_id: int,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return ctrl.generate_default_template(material_id, actor=current_user, request=request)


@router.post(
    "/templates/generate-missing",
    dependencies=[Depends(require_permission(Permission.IQC_MANAGE))],
)
def generate_missing_iqc_templates(
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return ctrl.generate_all_missing(actor=current_user, request=request)


@router.get(
    "/materials/{material_id}/checklist.xlsx",
    dependencies=[Depends(require_permission(Permission.IQC_VIEW))],
)
def export_material_checklist_xlsx(
    material_id: int,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    buf, filename = ctrl.build_checklist_xlsx(material_id, actor=current_user, request=request)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get(
    "/inspections",
    response_model=List[IQCInspectionResponse],
    dependencies=[Depends(require_permission(Permission.IQC_VIEW))],
)
def list_incoming_inspections(
    material_id: Optional[int] = Query(None),
    section: Optional[str] = Query(None),
    decision: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    return ctrl.list_inspections(
        material_id=material_id,
        section_slug=section,
        decision=decision,
        search=search,
    )


@router.get(
    "/inspections/export.xlsx",
    dependencies=[Depends(require_permission(Permission.IQC_VIEW))],
)
def export_incoming_inspections_xlsx(
    request: Request,
    material_id: Optional[int] = Query(None),
    section: Optional[str] = Query(None),
    decision: Optional[str] = Query(None),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    buf, filename = ctrl.build_inspections_log_xlsx(
        actor=current_user,
        material_id=material_id,
        section_slug=section,
        decision=decision,
        request=request,
    )
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get(
    "/inspections/{inspection_id}",
    response_model=IQCInspectionResponse,
    dependencies=[Depends(require_permission(Permission.IQC_VIEW))],
)
def get_incoming_inspection(inspection_id: int):
    return ctrl.get_inspection(inspection_id)


@router.post(
    "/inspections",
    response_model=IQCInspectionResponse,
    dependencies=[Depends(require_permission(Permission.IQC_MANAGE))],
)
def create_incoming_inspection(
    payload: IQCInspectionCreate,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return ctrl.create_inspection(payload.model_dump(), actor=current_user, request=request)


@router.delete(
    "/inspections/{inspection_id}",
    dependencies=[Depends(require_permission(Permission.IQC_MANAGE))],
)
def delete_incoming_inspection(
    inspection_id: int,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return ctrl.delete_inspection(inspection_id, actor=current_user, request=request)
