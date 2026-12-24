from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request

from ..controllers.auth_dependencies import get_current_user, require_permission
from ..controllers.material_controller import MaterialController
from ..helpers.permissions import Permission

from ..database import (
    delete_production_batch,
    get_active_production_batch,
    get_production_batch,
    get_production_batch_details,
    list_production_batches,
    set_active_production_batch,
    set_batch_archived,
    upsert_production_batch,
)
from ..schemas.material_schemas import (
    FactorySectionCreate,
    FactorySectionRecord,
    FactorySectionUpdate,
    MaterialExtendedCreate,
    MaterialExtendedRecord,
    MaterialExtendedUpdate,
)
from ..schemas.qc_schemas import (
    ProductionBatchCreate,
    ProductionBatchDetailResponse,
    ProductionBatchRecord,
    ProductionBatchUpdate,
)

router = APIRouter(
    prefix="/api",
    tags=["Raw Materials & Production Batches"],
    dependencies=[Depends(get_current_user)],
)


# -------------------- Factory Sections (4-Section Master) --------------------
@router.get(
    "/v1/factory-sections",
    response_model=List[FactorySectionRecord],
    dependencies=[Depends(require_permission(Permission.MATERIALS_VIEW))],
)
def api_list_factory_sections():
    return MaterialController().list_sections()


@router.post(
    "/v1/factory-sections",
    response_model=FactorySectionRecord,
    status_code=201,
    dependencies=[Depends(require_permission(Permission.SECTIONS_MANAGE))],
)
def api_create_factory_section(
    payload: FactorySectionCreate,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return MaterialController().create_section(payload, actor=current_user, request=request)


@router.put(
    "/v1/factory-sections/{slug}",
    response_model=FactorySectionRecord,
    dependencies=[Depends(require_permission(Permission.SECTIONS_MANAGE))],
)
def api_update_factory_section(
    slug: str,
    payload: FactorySectionUpdate,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return MaterialController().update_section(slug, payload, actor=current_user, request=request)


# -------------------- Raw Materials CRUD (Shared with Foam Line) --------------------
@router.get("/materials", response_model=List[MaterialExtendedRecord])
def api_list_materials(
    section: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    includeInactive: bool = Query(False),
):
    return MaterialController().list_materials(
        section=section,
        search=search,
        include_inactive=includeInactive,
    )


@router.post(
    "/materials",
    response_model=MaterialExtendedRecord,
    status_code=201,
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_create_material(
    payload: MaterialExtendedCreate,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return MaterialController().create_material(payload, actor=current_user, request=request)


@router.put(
    "/materials/{material_id}",
    response_model=MaterialExtendedRecord,
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_update_material(
    material_id: int,
    payload: MaterialExtendedUpdate,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return MaterialController().update_material(
        material_id, payload, actor=current_user, request=request
    )


@router.delete(
    "/materials/{material_id}",
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_delete_material(
    material_id: int,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return MaterialController().delete_material(material_id, actor=current_user, request=request)


# -------------------- Production Batches CRUD --------------------
@router.get("/batches", response_model=List[ProductionBatchRecord])
def api_list_batches():
    return list_production_batches()


@router.get("/batches/active", response_model=Optional[ProductionBatchRecord])
def api_get_active_batch():
    return get_active_production_batch()


@router.get("/batches/{production_number}/details", response_model=ProductionBatchDetailResponse)
def api_get_batch_details(production_number: str):
    details = get_production_batch_details(production_number)
    if not details:
        raise HTTPException(status_code=404, detail=f"Batch {production_number} not found")
    return details


@router.get("/batches/{production_number}", response_model=ProductionBatchRecord)
def api_get_batch(production_number: str):
    batch = get_production_batch(production_number)
    if not batch:
        raise HTTPException(status_code=404, detail=f"Batch {production_number} not found")
    return batch


@router.post(
    "/batches",
    response_model=ProductionBatchRecord,
    status_code=201,
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_create_batch(payload: ProductionBatchCreate):
    try:
        return upsert_production_batch(
            production_number=payload.productionNumber,
            material_category=payload.materialCategory,
            notes=payload.notes,
            materials=[m.model_dump() for m in payload.materials],
            is_active=payload.isActive,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.put(
    "/batches/{production_number}",
    response_model=ProductionBatchRecord,
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_update_batch(production_number: str, payload: ProductionBatchUpdate):
    try:
        return upsert_production_batch(
            production_number=production_number,
            material_category=payload.materialCategory,
            notes=payload.notes,
            materials=[m.model_dump() for m in payload.materials],
            is_active=payload.isActive,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post(
    "/batches/{production_number}/activate",
    response_model=ProductionBatchRecord,
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_activate_batch(production_number: str):
    batch = set_active_production_batch(production_number)
    if not batch:
        raise HTTPException(status_code=404, detail=f"Batch {production_number} not found")
    return batch


@router.post(
    "/batches/{production_number}/archive",
    response_model=ProductionBatchRecord,
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_archive_batch(production_number: str):
    batch = set_batch_archived(production_number, archived=True)
    if not batch:
        raise HTTPException(status_code=404, detail=f"Batch {production_number} not found")
    return batch


@router.post(
    "/batches/{production_number}/unarchive",
    response_model=ProductionBatchRecord,
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_unarchive_batch(production_number: str):
    batch = set_batch_archived(production_number, archived=False)
    if not batch:
        raise HTTPException(status_code=404, detail=f"Batch {production_number} not found")
    return batch


@router.delete(
    "/batches/{production_number}",
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_delete_batch(production_number: str):
    if not delete_production_batch(production_number):
        raise HTTPException(status_code=404, detail=f"Batch {production_number} not found")
    return {"deleted": production_number.upper()}
