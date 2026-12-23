from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, Request

from ..controllers.audit_log_controller import record_audit
from ..controllers.auth_dependencies import get_current_user, require_permission
from ..database import delete_model, get_model, list_models, upsert_model
from ..helpers.audit_actions import AuditAction
from ..helpers.permissions import Permission
from ..schemas.qc_schemas import ProductModelBase, ProductModelCreate, ProductModelUpdate

router = APIRouter(
    prefix="/api/models",
    tags=["Models Database"],
    dependencies=[Depends(get_current_user)],
)


@router.get("", response_model=List[ProductModelBase])
def api_list_models():
    return list_models()


@router.post(
    "",
    response_model=ProductModelBase,
    status_code=201,
    dependencies=[Depends(require_permission(Permission.MODELS_MANAGE))],
)
def api_create_model(
    request: Request,
    payload: ProductModelCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    if get_model(payload.code):
        raise HTTPException(status_code=409, detail=f"Model {payload.code.upper()} already exists")
    created = upsert_model(payload.code, payload.material, payload.nameEn, payload.nameAr, payload.stdBoxQty)
    record_audit(
        actor=current_user,
        action=AuditAction.MODEL_CREATED,
        entity_type="model",
        entity_id=created["code"],
        details={"material": created["material"], "nameEn": created["nameEn"], "stdBoxQty": created.get("stdBoxQty")},
        request=request,
    )
    return created


@router.put(
    "/{code}",
    response_model=ProductModelBase,
    dependencies=[Depends(require_permission(Permission.MODELS_MANAGE))],
)
def api_update_model(
    request: Request,
    code: str,
    payload: ProductModelUpdate,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    updated = upsert_model(code, payload.material, payload.nameEn, payload.nameAr, payload.stdBoxQty)
    record_audit(
        actor=current_user,
        action=AuditAction.MODEL_UPDATED,
        entity_type="model",
        entity_id=updated["code"],
        details={"material": updated["material"], "nameEn": updated["nameEn"], "stdBoxQty": updated.get("stdBoxQty")},
        request=request,
    )
    return updated


@router.delete(
    "/{code}",
    dependencies=[Depends(require_permission(Permission.MODELS_MANAGE))],
)
def api_delete_model(
    request: Request,
    code: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    if not delete_model(code):
        raise HTTPException(status_code=404, detail=f"Model {code} not found")
    record_audit(
        actor=current_user,
        action=AuditAction.MODEL_DELETED,
        entity_type="model",
        entity_id=code.upper(),
        request=request,
    )
    return {"deleted": code.upper()}
