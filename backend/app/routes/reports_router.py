import io
from typing import Any, Dict
from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill

from ..controllers.audit_log_controller import record_audit
from ..controllers.auth_dependencies import get_current_user, require_permission
from ..database import export_backup, get_daily_archive, get_daily_report, import_backup
from ..helpers.audit_actions import AuditAction
from ..helpers.permissions import Permission
from ..schemas.qc_schemas import BackupPayload, DailyReportResponse

router = APIRouter(
    prefix="/api",
    tags=["Reports & Backup"],
    dependencies=[Depends(get_current_user)],
)

GRADE_LABELS = {
    "G1": "First Grade (G1)",
    "G2": "Second Grade (G2)",
    "SC": "Scrap (SC)",
}


@router.get("/reports/daily", response_model=DailyReportResponse)
def api_daily_report(
    date: str = Query("ALL", description="YYYY-MM-DD or ALL"),
    date_type: str = Query("qcDate", pattern="^(qcDate|prodDate)$"),
    material: str = Query("ALL"),
):
    return get_daily_report(date_val=date, date_type=date_type, material=material)


@router.get("/reports/daily-archive")
def api_daily_archive():
    return get_daily_archive()


@router.get(
    "/reports/export.xlsx",
    dependencies=[Depends(require_permission(Permission.REPORTS_EXPORT))],
)
def api_export_excel(
    request: Request,
    date: str = Query("ALL", description="YYYY-MM-DD or ALL"),
    date_type: str = Query("qcDate", pattern="^(qcDate|prodDate)$"),
    material: str = Query("ALL"),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    report = get_daily_report(date_val=date, date_type=date_type, material=material)
    wb = Workbook()

    header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True, size=11)
    total_fill = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")
    bold_font = Font(bold=True)

    # Sheet 1: Daily Model Summary
    ws1 = wb.active
    ws1.title = "Daily Model Summary"
    headers1 = [
        "Model Code", "English Name", "Arabic Name", "Material",
        "First Grade (G1)", "Second Grade (G2)", "Scrap (SC)",
        "Total Scanned", "G1 Yield %",
    ]
    ws1.append(headers1)
    for cell in ws1[1]:
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")

    for r in report["rows"]:
        ws1.append([
            r["code"], r["nameEn"], r["nameAr"], r["material"],
            r["G1"], r["G2"], r["SC"], r["total"], f"{r['yieldPct']}%",
        ])

    ws1.append([
        "TOTAL", "", "", "",
        report["totalG1"], report["totalG2"], report["totalSC"],
        report["totalScanned"], f"{report['yieldPct']}%",
    ])
    for cell in ws1[ws1.max_row]:
        cell.fill = total_fill
        cell.font = bold_font

    for col_letter, width in zip("ABCDEFGHI", [14, 28, 28, 15, 16, 17, 13, 15, 12]):
        ws1.column_dimensions[col_letter].width = width
    ws1.freeze_panes = "A2"

    # Sheet 2: Scanned Pieces Log
    ws2 = wb.create_sheet("Scanned Pieces Log")
    headers2 = [
        "Piece Barcode", "Model Code", "English Name", "Arabic Name", "Material",
        "QC Grade", "Production Number", "Raw Materials Used",
        "Production Date", "QC Inspect Date", "QC Time",
        "Defect Reason", "Inspector", "Notes",
    ]
    ws2.append(headers2)
    for cell in ws2[1]:
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")

    for p in report["pieces"]:
        raw_mats_str = ", ".join(
            f"{m.get('name', m.get('code', ''))}"
            + (f" (Lot: {m['lotNumber']})" if m.get("lotNumber") else "")
            + (f" [{m['ratio']}]" if m.get("ratio") else "")
            for m in (p.get("rawMaterials") or [])
        )
        ws2.append([
            p["barcode"], p["modelCode"], p["nameEn"], p["nameAr"], p["material"],
            GRADE_LABELS.get(p["grade"], p["grade"]),
            p.get("productionNumber", ""),
            raw_mats_str,
            p["prodDate"],
            p["qcDate"] or "", p["qcTime"] or "", p["defectReason"],
            p["inspector"], p["notes"],
        ])

    for col_letter, width in zip("ABCDEFGHIJKLMN", [25, 13, 26, 26, 14, 18, 18, 36, 15, 15, 11, 24, 16, 22]):
        ws2.column_dimensions[col_letter].width = width
    ws2.freeze_panes = "A2"

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = f"Inspecto_QC_Report_{date}.xlsx"
    record_audit(
        actor=current_user,
        action=AuditAction.REPORT_EXPORTED,
        entity_type="report",
        entity_id=filename,
        details={"date": date, "dateType": date_type, "material": material, "totalScanned": report["totalScanned"]},
        request=request,
    )
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get(
    "/backup/export",
    dependencies=[Depends(require_permission(Permission.BACKUP_MANAGE))],
)
def api_export_backup():
    return export_backup()


@router.post(
    "/backup/import",
    dependencies=[Depends(require_permission(Permission.BACKUP_MANAGE))],
)
def api_import_backup(
    request: Request,
    payload: BackupPayload,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    import_backup(
        models=[m.model_dump() for m in payload.models],
        pieces=[p.model_dump() for p in payload.pieces],
        sequences=payload.sequences,
        raw_materials=[rm.model_dump() for rm in payload.rawMaterials],
        batches=[b.model_dump() for b in payload.batches],
    )
    record_audit(
        actor=current_user,
        action=AuditAction.SETTINGS_UPDATED,
        entity_type="settings",
        entity_id="backup_import",
        details={"models": len(payload.models), "pieces": len(payload.pieces)},
        request=request,
    )
    return {"status": "imported", "models": len(payload.models), "pieces": len(payload.pieces)}
