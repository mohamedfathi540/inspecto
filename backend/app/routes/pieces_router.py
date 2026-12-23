from datetime import datetime
from typing import List
from fastapi import APIRouter, HTTPException, Query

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
from ..schemas.qc_schemas import (
    CommandScanRequest,
    CommandScanResponse,
    GenerateBatchRequest,
    PieceDefectUpdate,
    PieceRecord,
    ScanPieceRequest,
    ScanResultResponse,
)

router = APIRouter(prefix="/api/pieces", tags=["Barcodes & Scanning"])


@router.get("", response_model=List[PieceRecord])
def api_list_pieces(limit: int = Query(500, ge=1, le=5000)):
    return list_pieces(limit=limit)


@router.post("/generate", response_model=List[PieceRecord], status_code=201)
def api_generate_batch(payload: GenerateBatchRequest):
    try:
        return generate_batch(
            model_code=payload.modelCode,
            prod_date=payload.prodDate,
            grade=payload.grade,
            quantity=payload.quantity,
            defect_reason=payload.defectReason,
            notes=payload.notes,
            inspector=payload.inspector,
            production_number=payload.productionNumber,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/scan", response_model=ScanResultResponse)
def api_scan_piece(payload: ScanPieceRequest):
    try:
        outcome, piece = scan_piece(
            payload.barcode,
            inspector=payload.inspector,
            production_number=payload.productionNumber,
        )
        return {"outcome": outcome, "piece": piece}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/command-scan", response_model=CommandScanResponse)
def api_command_scan(payload: CommandScanRequest):
    cmd = payload.command.strip().upper()
    if cmd == "CMD-UNDO":
        piece = undo_last_scanned()
        if not piece:
            raise HTTPException(status_code=404, detail="No scanned piece to undo")
        return {
            "action": "undone",
            "piece": piece,
            "message": f"Undone {piece['barcode']}",
        }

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


@router.put("/{barcode}/defect", response_model=PieceRecord)
def api_update_piece_defect(barcode: str, payload: PieceDefectUpdate):
    updated = update_piece_defect(
        barcode,
        defect_reason=payload.defectReason,
        notes=payload.notes,
    )
    if not updated:
        raise HTTPException(status_code=404, detail=f"Piece {barcode} not found")
    return updated


@router.delete("/{barcode}")
def api_delete_piece(barcode: str):
    if not delete_piece(barcode):
        raise HTTPException(status_code=404, detail=f"Piece {barcode} not found")
    return {"deleted": barcode.upper()}


@router.post("/clear")
def api_clear_pieces():
    clear_pieces()
    return {"status": "cleared"}
