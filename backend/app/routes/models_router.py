from typing import List
from fastapi import APIRouter, HTTPException

from ..database import delete_model, get_model, list_models, upsert_model
from ..schemas.qc_schemas import ProductModelBase, ProductModelCreate, ProductModelUpdate

router = APIRouter(prefix="/api/models", tags=["Models Database"])


@router.get("", response_model=List[ProductModelBase])
def api_list_models():
    return list_models()


@router.post("", response_model=ProductModelBase, status_code=201)
def api_create_model(payload: ProductModelCreate):
    if get_model(payload.code):
        raise HTTPException(status_code=409, detail=f"Model {payload.code.upper()} already exists")
    return upsert_model(payload.code, payload.material, payload.nameEn, payload.nameAr, payload.stdBoxQty)


@router.put("/{code}", response_model=ProductModelBase)
def api_update_model(code: str, payload: ProductModelUpdate):
    return upsert_model(code, payload.material, payload.nameEn, payload.nameAr, payload.stdBoxQty)


@router.delete("/{code}")
def api_delete_model(code: str):
    if not delete_model(code):
        raise HTTPException(status_code=404, detail=f"Model {code} not found")
    return {"deleted": code.upper()}
