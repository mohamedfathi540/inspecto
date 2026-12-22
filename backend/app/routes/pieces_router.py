from typing import List
from fastapi import APIRouter, HTTPException, Query

from ..database import (
    clear_pieces,
    delete_piece,
    generate_batch,
    list_pieces,
    lookup_piece,
    scan_piece,
)
from ..schemas.qc_schemas import (
    GenerateBatchRequest,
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
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/scan", response_model=ScanResultResponse)
def api_scan_piece(payload: ScanPieceRequest):
    try:
        outcome, piece = scan_piece(payload.barcode, inspector=payload.inspector)
        return {"outcome": outcome, "piece": piece}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/lookup/{barcode}", response_model=PieceRecord)
def api_lookup_piece(barcode: str):
    piece = lookup_piece(barcode)
    if not piece:
        raise HTTPException(status_code=404, detail=f"Piece {barcode} not found")
    return piece


@router.delete("/{barcode}")
def api_delete_piece(barcode: str):
    if not delete_piece(barcode):
        raise HTTPException(status_code=404, detail=f"Piece {barcode} not found")
    return {"deleted": barcode.upper()}


@router.post("/clear")
def api_clear_pieces():
    clear_pieces()
    return {"status": "cleared"}
