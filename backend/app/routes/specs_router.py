"""Router for Product Categories, Full Specifications, Photos, BOM, and XLSM Import."""

from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile

from ..controllers.auth_dependencies import get_current_user, require_permission
from ..controllers.brochure_controller import BrochureController
from ..controllers.flowchart_controller import FlowchartController
from ..controllers.material_controller import MaterialController
from ..controllers.pattern_controller import PatternController
from ..controllers.spec_controller import SpecController
from ..helpers.permissions import Permission
from ..schemas.material_schemas import ProductBomItem, ProductBomLinkUpsert
from ..schemas.spec_schemas import (
    FlowchartCopyRequest,
    FlowchartPartCreate,
    FlowchartPartRecord,
    FlowchartPartUpdate,
    FlowchartReorderRequest,
    FlowchartSourceSummary,
    FlowchartStepCreate,
    FlowchartStepRecord,
    FlowchartStepUpdate,
    ProductBrochureRecord,
    ProductCategoryRecord,
    ProductCreateWithSpecRequest,
    ProductFullDetailResponse,
    ProductPatternRecord,
    ProductPhotoRecord,
    ProductSummaryCard,
    SpecImportSummary,
)
from ..services.spec_import_service import SpecImportService

router = APIRouter(
    prefix="/api/v1/specs",
    tags=["Product Specifications"],
    dependencies=[Depends(get_current_user)],
)


@router.get(
    "/categories",
    response_model=List[ProductCategoryRecord],
    dependencies=[Depends(require_permission(Permission.SPECS_VIEW))],
)
def api_list_categories():
    return SpecController().list_categories()


@router.get(
    "/products",
    response_model=List[ProductSummaryCard],
    dependencies=[Depends(require_permission(Permission.SPECS_VIEW))],
)
def api_list_spec_products(
    category: Optional[str] = Query(None),
    material: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    return SpecController().list_products(category=category, material=material, search=search)


@router.get(
    "/products/{model_code}",
    response_model=ProductFullDetailResponse,
    dependencies=[Depends(require_permission(Permission.SPECS_VIEW))],
)
def api_get_product_full_detail(model_code: str):
    return SpecController().get_product_detail(model_code)


@router.put(
    "/products/{model_code}",
    response_model=ProductFullDetailResponse,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_upsert_product_spec(
    model_code: str,
    payload: ProductCreateWithSpecRequest,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return SpecController().upsert_product_spec(
        model_code, payload, actor=current_user, request=request
    )


@router.post(
    "/products/{model_code}/photos",
    response_model=ProductPhotoRecord,
    status_code=201,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
async def api_upload_product_photo(
    model_code: str,
    request: Request,
    file: UploadFile = File(...),
    caption: str = Form(""),
    isPrimary: bool = Form(False),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return await SpecController().upload_photo(
        model_code,
        file,
        caption=caption,
        is_primary=isPrimary,
        actor=current_user,
        request=request,
    )


@router.patch(
    "/products/{model_code}/photos/{photo_id}/primary",
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_set_primary_photo(
    model_code: str,
    photo_id: int,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return SpecController().set_primary_photo(
        model_code, photo_id, actor=current_user, request=request
    )


@router.delete(
    "/products/{model_code}/photos/{photo_id}",
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_delete_product_photo(
    model_code: str,
    photo_id: int,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return SpecController().delete_photo(
        model_code, photo_id, actor=current_user, request=request
    )


@router.get(
    "/products/{model_code}/bom",
    response_model=List[ProductBomItem],
    dependencies=[Depends(require_permission(Permission.SPECS_VIEW))],
)
def api_get_product_bom(model_code: str):
    return MaterialController().list_product_bom(model_code)


@router.put(
    "/products/{model_code}/bom",
    response_model=List[ProductBomItem],
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_update_product_bom(
    model_code: str,
    items: List[ProductBomLinkUpsert],
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return MaterialController().replace_product_bom(
        model_code,
        [i.model_dump() for i in items],
        actor=current_user,
        request=request,
    )


@router.post(
    "/import-xlsm",
    response_model=SpecImportSummary,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
async def api_import_xlsm(
    request: Request,
    category_slug: str = Form(...),
    file: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    filename = (file.filename or "").lower()
    if not (filename.endswith(".xlsm") or filename.endswith(".xlsx")):
        raise HTTPException(
            status_code=400,
            detail="Only .xlsm and .xlsx Excel workbooks are supported",
        )
    max_bytes = 25 * 1024 * 1024
    raw = await file.read(max_bytes + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded workbook is empty")
    if len(raw) > max_bytes:
        raise HTTPException(status_code=413, detail="Workbook exceeds 25 MB limit")

    return SpecImportService().import_workbook_bytes(
        raw_bytes=raw,
        category_slug=category_slug,
        actor=current_user,
        request=request,
        source_filename=file.filename or "",
    )


# -------------------- Product Part Process Flowcharts --------------------
@router.get(
    "/products/{model_code}/flowchart/parts",
    response_model=List[FlowchartPartRecord],
    dependencies=[Depends(require_permission(Permission.SPECS_VIEW))],
)
def api_list_flowchart_parts(model_code: str):
    return FlowchartController().list_parts(model_code)


@router.post(
    "/products/{model_code}/flowchart/parts",
    response_model=FlowchartPartRecord,
    status_code=201,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_create_flowchart_part(
    model_code: str,
    payload: FlowchartPartCreate,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return FlowchartController().create_part(
        model_code, payload, actor=current_user, request=request
    )


@router.put(
    "/products/{model_code}/flowchart/parts/{part_slug}",
    response_model=FlowchartPartRecord,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_rename_flowchart_part(
    model_code: str,
    part_slug: str,
    payload: FlowchartPartUpdate,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return FlowchartController().rename_part(
        model_code, part_slug, payload, actor=current_user, request=request
    )


@router.delete(
    "/products/{model_code}/flowchart/parts/{part_slug}",
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_delete_flowchart_part(
    model_code: str,
    part_slug: str,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return FlowchartController().delete_part(
        model_code, part_slug, actor=current_user, request=request
    )


@router.get(
    "/products/{model_code}/flowchart",
    response_model=List[FlowchartStepRecord],
    dependencies=[Depends(require_permission(Permission.SPECS_VIEW))],
)
def api_list_product_flowchart(
    model_code: str,
    part: Optional[str] = Query(None),
):
    return FlowchartController().list_steps(model_code, part_slug=part)


@router.post(
    "/products/{model_code}/flowchart/steps",
    response_model=FlowchartStepRecord,
    status_code=201,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_create_flowchart_step(
    model_code: str,
    payload: FlowchartStepCreate,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return FlowchartController().create_step(
        model_code, payload, actor=current_user, request=request
    )


@router.put(
    "/products/{model_code}/flowchart/steps/{step_id}",
    response_model=FlowchartStepRecord,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_update_flowchart_step(
    model_code: str,
    step_id: int,
    payload: FlowchartStepUpdate,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return FlowchartController().update_step(
        model_code, step_id, payload, actor=current_user, request=request
    )


@router.delete(
    "/products/{model_code}/flowchart/steps/{step_id}",
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_delete_flowchart_step(
    model_code: str,
    step_id: int,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return FlowchartController().delete_step(
        model_code, step_id, actor=current_user, request=request
    )


@router.post(
    "/products/{model_code}/flowchart/steps/{step_id}/photo",
    response_model=FlowchartStepRecord,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
async def api_upload_flowchart_step_photo(
    model_code: str,
    step_id: int,
    request: Request,
    file: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return await FlowchartController().upload_step_photo(
        model_code, step_id, file, actor=current_user, request=request
    )


@router.delete(
    "/products/{model_code}/flowchart/steps/{step_id}/photo",
    response_model=FlowchartStepRecord,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_delete_flowchart_step_photo(
    model_code: str,
    step_id: int,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return FlowchartController().delete_step_photo(
        model_code, step_id, actor=current_user, request=request
    )


@router.put(
    "/products/{model_code}/flowchart/reorder",
    response_model=List[FlowchartStepRecord],
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_reorder_flowchart_steps(
    model_code: str,
    payload: FlowchartReorderRequest,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return FlowchartController().reorder_steps(
        model_code, payload, actor=current_user, request=request
    )


@router.get(
    "/flowchart/sources",
    response_model=List[FlowchartSourceSummary],
    dependencies=[Depends(require_permission(Permission.SPECS_VIEW))],
)
def api_list_flowchart_sources():
    return FlowchartController().list_sources()


@router.post(
    "/products/{model_code}/flowchart/copy-from",
    response_model=List[FlowchartStepRecord],
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_copy_flowchart_from_product(
    model_code: str,
    payload: FlowchartCopyRequest,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return FlowchartController().copy_from_product(
        model_code, payload, actor=current_user, request=request
    )


# -------------------- Versioned Brand Brochures (HT & MAX) --------------------
@router.get(
    "/products/{model_code}/brochures",
    response_model=List[ProductBrochureRecord],
    dependencies=[Depends(require_permission(Permission.SPECS_VIEW))],
)
def api_list_product_brochures(
    model_code: str,
    brand: Optional[str] = Query(None),
    docType: Optional[str] = Query(None),
):
    return BrochureController().list_brochures(model_code, brand=brand, doc_type=docType)


@router.post(
    "/products/{model_code}/brochures",
    response_model=ProductBrochureRecord,
    status_code=201,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
async def api_upload_product_brochure(
    model_code: str,
    request: Request,
    brand: str = Form(...),
    docType: str = Form("brochure"),
    changeNotes: str = Form(""),
    file: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return await BrochureController().upload_brochure(
        model_code,
        file,
        brand=brand,
        doc_type=docType,
        change_notes=changeNotes,
        actor=current_user,
        request=request,
    )


@router.patch(
    "/products/{model_code}/brochures/{brochure_id}/restore",
    response_model=ProductBrochureRecord,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_restore_product_brochure(
    model_code: str,
    brochure_id: int,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return BrochureController().restore_version(
        model_code, brochure_id, actor=current_user, request=request
    )


@router.delete(
    "/products/{model_code}/brochures/{brochure_id}",
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_delete_product_brochure(
    model_code: str,
    brochure_id: int,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return BrochureController().delete_version(
        model_code, brochure_id, actor=current_user, request=request
    )


# ── Fabric Cutting Patterns (SVG) ────────────────────────────────────────────


@router.get(
    "/products/{model_code}/patterns",
    response_model=List[ProductPatternRecord],
    dependencies=[Depends(require_permission(Permission.SPECS_VIEW))],
)
def api_list_product_patterns(model_code: str):
    return PatternController().list_patterns(model_code)


@router.post(
    "/products/{model_code}/patterns",
    response_model=ProductPatternRecord,
    status_code=201,
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
async def api_upload_product_pattern(
    model_code: str,
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(""),
    partLabel: str = Form("الكسوة الخارجية"),
    notes: str = Form(""),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return await PatternController().upload_pattern(
        model_code,
        file=file,
        title=title,
        part_label=partLabel,
        notes=notes,
        actor=current_user,
        request=request,
    )


@router.delete(
    "/products/{model_code}/patterns/{pattern_id}",
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_delete_product_pattern(
    model_code: str,
    pattern_id: int,
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    return PatternController().delete_pattern(
        model_code, pattern_id, actor=current_user, request=request
    )


@router.get(
    "/nestor-sync/status",
    dependencies=[Depends(require_permission(Permission.SPECS_VIEW))],
)
def api_nestor_sync_status():
    from ..services.nestor_pattern_sync import get_nestor_sync_status

    return get_nestor_sync_status()


@router.post(
    "/nestor-sync",
    dependencies=[Depends(require_permission(Permission.SPECS_MANAGE))],
)
def api_trigger_nestor_sync():
    from ..services.nestor_pattern_sync import sync_patterns_from_nestor

    return sync_patterns_from_nestor(force=True)
