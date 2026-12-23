from typing import List
from fastapi import APIRouter, HTTPException, Query

from ..database import delete_box_label, generate_box_labels, list_box_labels
from ..schemas.qc_schemas import BoxLabelRecord, GenerateBoxLabelsRequest

router = APIRouter(prefix="/api/boxes", tags=["Warehouse Box Packing"])


@router.get("", response_model=List[BoxLabelRecord])
def api_list_boxes(limit: int = Query(500, ge=1, le=5000)):
    return list_box_labels(limit=limit)


@router.post("/generate", response_model=List[BoxLabelRecord], status_code=201)
def api_generate_box_labels(payload: GenerateBoxLabelsRequest):
    try:
        return generate_box_labels(
            model_code=payload.modelCode,
            pack_date=payload.packDate,
            grade=payload.grade,
            pieces_qty=payload.piecesQty,
            box_count=payload.boxCount,
            production_number=payload.productionNumber,
            notes=payload.notes,
            packer=payload.packer,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.delete("/{box_barcode}")
def api_delete_box_label(box_barcode: str):
    if not delete_box_label(box_barcode):
        raise HTTPException(status_code=404, detail=f"Box label {box_barcode} not found")
    return {"deleted": box_barcode.upper()}
