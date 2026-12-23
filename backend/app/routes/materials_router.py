from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException

from ..controllers.auth_dependencies import get_current_user, require_permission
from ..helpers.permissions import Permission

from ..database import (
    create_raw_material,
    delete_production_batch,
    delete_raw_material,
    get_active_production_batch,
    get_production_batch,
    get_production_batch_details,
    list_production_batches,
    list_raw_materials,
    set_active_production_batch,
    set_batch_archived,
    update_raw_material,
    upsert_production_batch,
)
from ..schemas.qc_schemas import (
    ProductionBatchCreate,
    ProductionBatchDetailResponse,
    ProductionBatchRecord,
    ProductionBatchUpdate,
    RawMaterialCreate,
    RawMaterialRecord,
    RawMaterialUpdate,
)

router = APIRouter(
    prefix="/api",
    tags=["Raw Materials & Production Batches"],
    dependencies=[Depends(get_current_user)],
)


# -------------------- Raw Materials CRUD --------------------
@router.get("/materials", response_model=List[RawMaterialRecord])
def api_list_materials():
    return list_raw_materials()


@router.post(
    "/materials",
    response_model=RawMaterialRecord,
    status_code=201,
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_create_material(payload: RawMaterialCreate):
    try:
        return create_raw_material(
            code=payload.code,
            name=payload.name,
            category=payload.category,
            supplier=payload.supplier,
            unit=payload.unit,
            notes=payload.notes,
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc))


@router.put(
    "/materials/{material_id}",
    response_model=RawMaterialRecord,
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_update_material(material_id: int, payload: RawMaterialUpdate):
    try:
        updated = update_raw_material(
            material_id=material_id,
            code=payload.code,
            name=payload.name,
            category=payload.category,
            supplier=payload.supplier,
            unit=payload.unit,
            notes=payload.notes,
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc))
    if not updated:
        raise HTTPException(status_code=404, detail=f"Raw material {material_id} not found")
    return updated


@router.delete(
    "/materials/{material_id}",
    dependencies=[Depends(require_permission(Permission.MATERIALS_MANAGE))],
)
def api_delete_material(material_id: int):
    if not delete_raw_material(material_id):
        raise HTTPException(status_code=404, detail=f"Raw material {material_id} not found")
    return {"deleted": material_id}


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
