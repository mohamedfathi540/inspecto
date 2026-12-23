import csv
import io
import json
from datetime import datetime
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import StreamingResponse

from ..controllers.audit_log_controller import record_audit
from ..controllers.auth_dependencies import require_admin
from ..helpers.audit_actions import AuditAction
from ..models.audit_log_model import AuditLogModel
from ..schemas.audit_schemas import AuditLogPageResponse

router = APIRouter(
    prefix="/api/v1/admin/audit-logs",
    tags=["Admin Activity Audit Log"],
    dependencies=[Depends(require_admin)],
)


@router.get("", response_model=AuditLogPageResponse)
def api_list_audit_logs(
    username: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    entity_type: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    items, total = AuditLogModel.create_instance().query_logs(
        username=username,
        action=action,
        entity_type=entity_type,
        date_from=date_from,
        date_to=date_to,
        search=search,
        limit=limit,
        offset=offset,
    )
    return {
        "items": items,
        "total": total,
        "limit": limit,
        "offset": offset,
    }


@router.get("/export")
def api_export_audit_logs_csv(
    request: Request,
    username: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    entity_type: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    acting_admin: Dict[str, Any] = Depends(require_admin),
):
    items, total = AuditLogModel.create_instance().query_logs(
        username=username,
        action=action,
        entity_type=entity_type,
        date_from=date_from,
        date_to=date_to,
        search=search,
        limit=10000,
        offset=0,
    )

    today_compact = datetime.now().strftime("%Y%m%d")
    filename = f"audit_logs_{today_compact}.csv"

    record_audit(
        actor=acting_admin,
        action=AuditAction.REPORT_EXPORTED,
        entity_type="report",
        entity_id=filename,
        details={
            "exportType": "audit_logs_csv",
            "rows": len(items),
            "filters": {
                "username": username,
                "action": action,
                "entity_type": entity_type,
                "date_from": date_from,
                "date_to": date_to,
                "search": search,
            },
        },
        request=request,
    )

    buf = io.StringIO()
    # UTF-8 BOM for clean Excel opening
    buf.write("\ufeff")
    writer = csv.writer(buf)
    writer.writerow([
        "Log ID", "Timestamp (UTC)", "Actor Username", "Actor Full Name",
        "Action", "Entity Type", "Entity ID", "IP Address", "Details (JSON)",
    ])
    for item in items:
        writer.writerow([
            item["log_id"],
            item["created_at"],
            item["actor_username"],
            item["actor_full_name"],
            item["action"],
            item["entity_type"],
            item.get("entity_id") or "",
            item.get("ip_address") or "",
            json.dumps(item["details"], ensure_ascii=False) if item.get("details") is not None else "",
        ])

    return StreamingResponse(
        iter([buf.getvalue().encode("utf-8")]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
