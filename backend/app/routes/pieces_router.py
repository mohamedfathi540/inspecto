from datetime import datetime
from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, Query, Request

from ..controllers.audit_log_controller import record_audit
from ..controllers.auth_dependencies import get_current_user, require_permission
from ..helpers.audit_actions import AuditAction
from ..database import (
    CMD_PRINT_RE,
    clear_pieces,
    delete_piece,
    execute_command_print,
    generate_batch,
    list_pieces,
    lookup_piece,
    scan_piece,
    undo_last_scanned,
    update_piece_defect,
)
from ..helpers.permissions import Permission, UserRole
from ..schemas.qc_schemas import (
    CommandScanRequest,
    CommandScanResponse,
    GenerateBatchRequest,
    PieceDefectUpdate,
    PieceRecord,
    ScanPieceRequest,
    ScanResultResponse,
)

router = APIRouter(
    prefix="/api/pieces",
    tags=["Barcodes & Scanning"],
    dependencies=[Depends(get_current_user)],
)


@router.get("", response_model=List[PieceRecord])
def api_list_pieces(limit: int = Query(500, ge=1, le=5000)):
    return list_pieces(limit=limit)


@router.post(
    "/generate",
    response_model=List[PieceRecord],
    status_code=201,
    dependencies=[Depends(require_permission(Permission.SCAN_CREATE))],
)
def api_generate_batch(
    request: Request,
    payload: GenerateBatchRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    try:
        created = generate_batch(
            model_code=payload.modelCode,
            prod_date=payload.prodDate,
            grade=payload.grade,
            quantity=payload.quantity,
            defect_reason=payload.defectReason,
            notes=payload.notes,
            inspector=payload.inspector,
            production_number=payload.productionNumber,
        )
        record_audit(
            actor=current_user,
            action=AuditAction.SCAN_CREATED,
            entity_type="scan",
            entity_id=created[0]["barcode"] if created else payload.modelCode,
            details={"mode": "batch_generate", "modelCode": payload.modelCode, "grade": payload.grade, "quantity": len(created)},
            request=request,
        )
        return created
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post(
    "/scan",
    response_model=ScanResultResponse,
    dependencies=[Depends(require_permission(Permission.SCAN_CREATE))],
)
def api_scan_piece(
    request: Request,
    payload: ScanPieceRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    try:
        outcome, piece = scan_piece(
            payload.barcode,
            inspector=payload.inspector,
            production_number=payload.productionNumber,
        )
        if outcome in ("recorded", "auto_registered"):
            record_audit(
                actor=current_user,
                action=AuditAction.SCAN_CREATED,
                entity_type="scan",
                entity_id=piece["barcode"],
                details={"outcome": outcome, "modelCode": piece["modelCode"], "grade": piece["grade"], "productionNumber": piece.get("productionNumber", "")},
                request=request,
            )
        return {"outcome": outcome, "piece": piece}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/command-scan", response_model=CommandScanResponse)
def api_command_scan(
    request: Request,
    payload: CommandScanRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    cmd = payload.command.strip().upper()
    is_admin = current_user["role"] == UserRole.ADMIN.value
    user_perms = set(current_user.get("permissions") or [])

    if cmd == "CMD-UNDO":
        if not is_admin and Permission.SCAN_DELETE.value not in user_perms:
            raise HTTPException(status_code=403, detail=f"Missing permission: {Permission.SCAN_DELETE.value}")
        piece = undo_last_scanned()
        if not piece:
            raise HTTPException(status_code=404, detail="No scanned piece to undo")
        record_audit(
            actor=current_user,
            action=AuditAction.SCAN_DELETED,
            entity_type="scan",
            entity_id=piece["barcode"],
            details={"mode": "CMD-UNDO", "modelCode": piece["modelCode"], "grade": piece["grade"]},
            request=request,
        )
        return {
            "action": "undone",
            "piece": piece,
            "message": f"Undone {piece['barcode']}",
        }

    if not is_admin and Permission.SCAN_CREATE.value not in user_perms:
        raise HTTPException(status_code=403, detail=f"Missing permission: {Permission.SCAN_CREATE.value}")

    match = CMD_PRINT_RE.match(cmd)
    if match:
        model_code, grade = match.group(1), match.group(2)
        prod_date = payload.prodDate or datetime.now().strftime("%Y-%m-%d")
        try:
            piece = execute_command_print(
                model_code=model_code,
                grade=grade,
                prod_date=prod_date,
                inspector=payload.inspector,
                production_number=payload.productionNumber,
            )
        except ValueError as exc:
            raise HTTPException(status_code=404, detail=str(exc))
        record_audit(
            actor=current_user,
            action=AuditAction.SCAN_CREATED,
            entity_type="scan",
            entity_id=piece["barcode"],
            details={"mode": "1-scan", "modelCode": piece["modelCode"], "grade": piece["grade"], "productionNumber": piece.get("productionNumber", "")},
            request=request,
        )
        return {
            "action": "recorded_and_print",
            "piece": piece,
            "message": f"Recorded & queued print for {piece['barcode']}",
        }

    raise HTTPException(status_code=400, detail="Unknown command barcode")


@router.get("/lookup/{barcode}", response_model=PieceRecord)
def api_lookup_piece(barcode: str):
    piece = lookup_piece(barcode)
    if not piece:
        raise HTTPException(status_code=404, detail=f"Piece {barcode} not found")
    return piece


@router.put(
    "/{barcode}/defect",
    response_model=PieceRecord,
    dependencies=[Depends(require_permission(Permission.SCAN_CREATE))],
)
def api_update_piece_defect(
    request: Request,
    barcode: str,
    payload: PieceDefectUpdate,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    updated = update_piece_defect(
        barcode,
        defect_reason=payload.defectReason,
        notes=payload.notes,
    )
    if not updated:
        raise HTTPException(status_code=404, detail=f"Piece {barcode} not found")
    record_audit(
        actor=current_user,
        action=AuditAction.DEFECT_UPDATED,
        entity_type="scan",
        entity_id=updated["barcode"],
        details={"grade": updated["grade"], "defectReason": updated["defectReason"], "notes": updated["notes"]},
        request=request,
    )
    return updated


@router.delete(
    "/{barcode}",
    dependencies=[Depends(require_permission(Permission.SCAN_DELETE))],
)
def api_delete_piece(
    request: Request,
    barcode: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    if not delete_piece(barcode):
        raise HTTPException(status_code=404, detail=f"Piece {barcode} not found")
    record_audit(
        actor=current_user,
        action=AuditAction.SCAN_DELETED,
        entity_type="scan",
        entity_id=barcode.upper(),
        details={"mode": "manual_delete"},
        request=request,
    )
    return {"deleted": barcode.upper()}


@router.post(
    "/clear",
    dependencies=[Depends(require_permission(Permission.SCAN_DELETE))],
)
def api_clear_pieces(
    request: Request,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    clear_pieces()
    record_audit(
        actor=current_user,
        action=AuditAction.SCAN_DELETED,
        entity_type="scan",
        entity_id="ALL",
        details={"mode": "clear_all_pieces"},
        request=request,
    )
    return {"status": "cleared"}
