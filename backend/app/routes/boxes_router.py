from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, Query, Request

from ..controllers.audit_log_controller import record_audit
from ..controllers.auth_dependencies import get_current_user, require_permission
from ..database import delete_box_label, generate_box_labels, list_box_labels
from ..helpers.audit_actions import AuditAction
from ..helpers.permissions import Permission
from ..schemas.qc_schemas import BoxLabelRecord, GenerateBoxLabelsRequest

router = APIRouter(
    prefix="/api/boxes",
    tags=["Warehouse Box Packing"],
    dependencies=[Depends(get_current_user)],
)


@router.get("", response_model=List[BoxLabelRecord])
def api_list_boxes(limit: int = Query(500, ge=1, le=5000)):
    return list_box_labels(limit=limit)


@router.post(
    "/generate",
    response_model=List[BoxLabelRecord],
    status_code=201,
    dependencies=[Depends(require_permission(Permission.BOXES_MANAGE))],
)
def api_generate_box_labels(
    request: Request,
    payload: GenerateBoxLabelsRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    try:
        created = generate_box_labels(
            model_code=payload.modelCode,
            pack_date=payload.packDate,
            grade=payload.grade,
            pieces_qty=payload.piecesQty,
            box_count=payload.boxCount,
            production_number=payload.productionNumber,
            notes=payload.notes,
            packer=payload.packer,
        )
        record_audit(
            actor=current_user,
            action=AuditAction.BOX_CREATED,
            entity_type="box",
            entity_id=created[0]["boxBarcode"] if created else payload.modelCode,
            details={"modelCode": payload.modelCode, "grade": payload.grade, "boxCount": len(created), "piecesQty": payload.piecesQty, "productionNumber": payload.productionNumber},
            request=request,
        )
        return created
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.delete(
    "/{box_barcode}",
    dependencies=[Depends(require_permission(Permission.BOXES_MANAGE))],
)
def api_delete_box_label(
    request: Request,
    box_barcode: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    if not delete_box_label(box_barcode):
        raise HTTPException(status_code=404, detail=f"Box label {box_barcode} not found")
    record_audit(
        actor=current_user,
        action=AuditAction.BOX_DELETED,
        entity_type="box",
        entity_id=box_barcode.upper(),
        request=request,
    )
    return {"deleted": box_barcode.upper()}
