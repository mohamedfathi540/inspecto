"""Controller layer for Incoming Material Inspection (IQC) & Excel form generation."""

import io
from typing import Any, Dict, List, Optional, Tuple
from fastapi import HTTPException, Request, status
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

from ..helpers.audit_actions import AuditAction
from ..models.iqc_model import IQCModel
from .audit_log_controller import record_audit

THIN_SIDE = Side(border_style="thin", color="CBD5E1")
CELL_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)


class IQCController:
    def __init__(self) -> None:
        self.model = IQCModel()

    def list_materials(
        self,
        section_slug: Optional[str] = None,
        sub_category: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        return self.model.list_materials_with_iqc(
            section_slug=section_slug,
            sub_category=sub_category,
            search=search,
        )

    def get_template(self, material_id: int) -> Dict[str, Any]:
        tpl = self.model.get_template(material_id)
        if not tpl:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found")
        return tpl

    def upsert_template(
        self,
        material_id: int,
        payload: Dict[str, Any],
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        updated = self.model.upsert_template(
            material_id=material_id,
            data=payload,
            updated_by=actor.get("full_name") or actor.get("username") or "system",
        )
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found")
        record_audit(
            actor=actor,
            action=AuditAction.IQC_TEMPLATE_UPDATED,
            entity_type="iqc_template",
            entity_id=updated["materialCode"],
            details={"materialId": material_id, "docCode": updated["docCode"], "items": len(updated["checklistItems"])},
            request=request,
        )
        return updated

    def generate_default_template(
        self,
        material_id: int,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        updated = self.model.generate_default_template(
            material_id=material_id,
            updated_by=actor.get("full_name") or actor.get("username") or "system",
        )
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found")
        record_audit(
            actor=actor,
            action=AuditAction.IQC_TEMPLATE_UPDATED,
            entity_type="iqc_template",
            entity_id=updated["materialCode"],
            details={"materialId": material_id, "action": "generate_default", "items": len(updated["checklistItems"])},
            request=request,
        )
        return updated

    def generate_all_missing(
        self,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        created = self.model.generate_missing_templates(
            updated_by=actor.get("full_name") or actor.get("username") or "system",
        )
        record_audit(
            actor=actor,
            action=AuditAction.IQC_TEMPLATE_UPDATED,
            entity_type="iqc_template",
            entity_id="bulk_generate_missing",
            details={"createdCount": created},
            request=request,
        )
        return {"created": created}

    def list_inspections(
        self,
        material_id: Optional[int] = None,
        section_slug: Optional[str] = None,
        decision: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        return self.model.list_inspections(
            material_id=material_id,
            section_slug=section_slug,
            decision=decision,
            search=search,
        )

    def get_inspection(self, inspection_id: int) -> Dict[str, Any]:
        insp = self.model.get_inspection(inspection_id)
        if not insp:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inspection record not found")
        return insp

    def create_inspection(
        self,
        payload: Dict[str, Any],
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        created = self.model.create_inspection(
            data=payload,
            inspector=actor.get("full_name") or actor.get("username") or "inspector",
        )
        if not created:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found")
        record_audit(
            actor=actor,
            action=AuditAction.IQC_INSPECTION_CREATED,
            entity_type="incoming_inspection",
            entity_id=created["inspectionNumber"],
            details={
                "materialCode": created["materialCode"],
                "lotNumber": created["lotNumber"],
                "decision": created["decision"],
            },
            request=request,
        )
        return created

    def delete_inspection(
        self,
        inspection_id: int,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Dict[str, Any]:
        existing = self.model.get_inspection(inspection_id)
        if not existing:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inspection record not found")
        self.model.delete_inspection(inspection_id)
        record_audit(
            actor=actor,
            action=AuditAction.IQC_INSPECTION_DELETED,
            entity_type="incoming_inspection",
            entity_id=existing["inspectionNumber"],
            details={"materialCode": existing["materialCode"], "lotNumber": existing["lotNumber"]},
            request=request,
        )
        return {"deleted": True, "id": inspection_id}

    # ── Excel (.xlsx) Export Builders ────────────────────────────────────────

    def build_checklist_xlsx(
        self,
        material_id: int,
        actor: Dict[str, Any],
        request: Optional[Request] = None,
    ) -> Tuple[io.BytesIO, str]:
        tpl = self.get_template(material_id)
        wb = Workbook()
        ws = wb.active
        ws.title = "نموذج فحص خامة واردة"
        ws.views.sheetView[0].rightToLeft = True
        ws.page_setup.orientation = ws.ORIENTATION_LANDSCAPE
        ws.page_setup.paperSize = ws.PAPERSIZE_A4
        ws.page_setup.fitToWidth = 1
        ws.page_setup.fitToHeight = 0
        ws.sheet_properties.pageSetUpPr.fitToPage = True

        navy_fill = PatternFill("solid", fgColor="0F172A")
        slate_fill = PatternFill("solid", fgColor="F1F5F9")
        green_fill = PatternFill("solid", fgColor="ECFDF5")
        red_fill = PatternFill("solid", fgColor="FFF1F2")
        header_font = Font(color="FFFFFF", bold=True, size=12)
        sub_font = Font(color="FFFFFF", bold=True, size=10)
        bold_font = Font(bold=True, size=10, color="0F172A")
        green_font = Font(bold=True, size=10, color="065F46")
        red_font = Font(bold=True, size=10, color="9F1239")

        # Title Banner
        ws.merge_cells("A1:H1")
        ws["A1"] = f"نموذج فحص خامة واردة (IQC) — {tpl['materialCode']} ({tpl['materialName']})"
        ws["A1"].fill = navy_fill
        ws["A1"].font = header_font
        ws["A1"].alignment = Alignment(horizontal="center", vertical="center")
        ws.row_dimensions[1].height = 28

        # Document Metadata Grid
        meta_rows = [
            ("كود النموذج", tpl["docCode"], "الإصدار", tpl["revision"], "القسم", tpl["sectionSlug"], "التصنيف", tpl["subCategory"] or "—"),
            ("كود الخامة", tpl["materialCode"], "اسم الخامة", tpl["materialName"], "المورد الافتراضي", tpl["supplier"] or "—", "الوحدة", tpl["unit"]),
            ("المورد الفعلي", "", "رقم التشغيلة / اللوط", "", "رقم أمر الشراء / الفاتورة", "", "الكمية الواردة / المفحوصة", ""),
            ("تاريخ الفحص", "", "اسم مفتش الجودة", "", "خطة أخذ العينات", tpl["samplingPlan"] or "—", "أدوات الفحص المطلوبة", tpl["toolsRequired"] or "—"),
        ]
        for idx, row_vals in enumerate(meta_rows, start=2):
            for col_i, val in enumerate(row_vals, start=1):
                cell = ws.cell(row=idx, column=col_i, value=val)
                cell.border = CELL_BORDER
                cell.alignment = Alignment(horizontal="right", vertical="center", wrap_text=True)
                if col_i % 2 == 1:
                    cell.fill = slate_fill
                    cell.font = bold_font
            ws.row_dimensions[idx].height = 24

        # Approve vs Reject Specs Panel
        ws.merge_cells("A7:D7")
        ws["A7"] = "✓ مواصفات القبول (Specs to Approve)"
        ws["A7"].fill = green_fill
        ws["A7"].font = green_font
        ws["A7"].alignment = Alignment(horizontal="right", vertical="center")
        ws.merge_cells("E7:H7")
        ws["E7"] = "✕ مواصفات الرفض (Specs to Reject)"
        ws["E7"].fill = red_fill
        ws["E7"].font = red_font
        ws["E7"].alignment = Alignment(horizontal="right", vertical="center")
        ws.row_dimensions[7].height = 22

        ws.merge_cells("A8:D9")
        ws["A8"] = tpl["approveSpecs"] or "—"
        ws["A8"].alignment = Alignment(horizontal="right", vertical="top", wrap_text=True)
        ws.merge_cells("E8:H9")
        ws["E8"] = tpl["rejectSpecs"] or "—"
        ws["E8"].alignment = Alignment(horizontal="right", vertical="top", wrap_text=True)
        for r_i in (7, 8, 9):
            for c_i in range(1, 9):
                ws.cell(row=r_i, column=c_i).border = CELL_BORDER
        ws.row_dimensions[8].height = 46
        ws.row_dimensions[9].height = 46

        # Checklist Table Header
        start_row = 11
        headers = [
            "#",
            "نقطة الفحص",
            "طريقة الفحص (كيف تفحص الخامة)",
            "معيار القبول",
            "معيار الرفض",
            "أداة الفحص",
            "القيمة المقاسة",
            "النتيجة (مقبول / مرفوض / لا ينطبق)",
        ]
        for c_i, h in enumerate(headers, start=1):
            cell = ws.cell(row=start_row, column=c_i, value=h)
            cell.fill = navy_fill
            cell.font = sub_font
            cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
            cell.border = CELL_BORDER
        ws.row_dimensions[start_row].height = 26

        items = tpl["checklistItems"] or []
        for idx, item in enumerate(items, start=1):
            r_i = start_row + idx
            title_primary = item.get("titleAr") or item["titleEn"]
            title_combined = title_primary + (f"\n({item['titleEn']})" if item.get("titleAr") and item.get("titleEn") else "")
            vals = [
                idx,
                title_combined,
                item.get("howToCheck") or "",
                item.get("approveCriteria") or "",
                item.get("rejectCriteria") or "",
                item.get("testTool") or "",
                "",
                "[ ] مقبول   [ ] مرفوض   [ ] لا ينطبق",
            ]
            for c_i, val in enumerate(vals, start=1):
                cell = ws.cell(row=r_i, column=c_i, value=val)
                cell.border = CELL_BORDER
                cell.alignment = Alignment(
                    horizontal="center" if c_i in (1, 8) else "right",
                    vertical="center",
                    wrap_text=True,
                )
            ws.row_dimensions[r_i].height = 44

        # Sign-off Footer
        foot_row = start_row + len(items) + 2
        ws.merge_cells(start_row=foot_row, start_column=1, end_row=foot_row, end_column=8)
        ws.cell(
            row=foot_row,
            column=1,
            value="القرار النهائي للرسالة:    [  ] مقبول (APPROVED)     [  ] قبول مشروط (CONDITIONAL)     [  ] مرفوض / حجر (REJECTED)",
        ).font = bold_font
        ws.cell(row=foot_row, column=1).fill = slate_fill
        ws.cell(row=foot_row, column=1).alignment = Alignment(horizontal="center", vertical="center")
        ws.row_dimensions[foot_row].height = 24

        sig_row = foot_row + 2
        ws.cell(row=sig_row, column=1, value="توقيع مفتش الجودة:").font = bold_font
        ws.cell(row=sig_row, column=4, value="اعتماد مدير الجودة:").font = bold_font
        ws.cell(row=sig_row, column=7, value="استلام المخزن:").font = bold_font

        for col_letter, width in zip("ABCDEFGH", [5, 24, 36, 24, 24, 18, 16, 24]):
            ws.column_dimensions[col_letter].width = width

        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        filename = f"{tpl['docCode']}_Checklist.xlsx"
        record_audit(
            actor=actor,
            action=AuditAction.IQC_EXPORTED,
            entity_type="iqc_template",
            entity_id=tpl["materialCode"],
            details={"filename": filename},
            request=request,
        )
        return buf, filename

    def build_inspections_log_xlsx(
        self,
        actor: Dict[str, Any],
        material_id: Optional[int] = None,
        section_slug: Optional[str] = None,
        decision: Optional[str] = None,
        request: Optional[Request] = None,
    ) -> Tuple[io.BytesIO, str]:
        records = self.list_inspections(material_id=material_id, section_slug=section_slug, decision=decision)
        wb = Workbook()
        ws = wb.active
        ws.title = "سجل فحص الخامات الواردة"
        ws.views.sheetView[0].rightToLeft = True

        navy_fill = PatternFill("solid", fgColor="0F172A")
        header_font = Font(color="FFFFFF", bold=True, size=10)

        decision_ar = {
            "APPROVED": "مقبول (APPROVED)",
            "REJECTED": "مرفوض (REJECTED)",
            "CONDITIONAL": "قبول مشروط (CONDITIONAL)",
        }

        headers = [
            "رقم الفحص",
            "التاريخ",
            "كود الخامة",
            "اسم الخامة",
            "القسم",
            "التصنيف الفرعي",
            "المورد",
            "رقم التشغيلة / اللوط",
            "رقم أمر الشراء",
            "الكمية الواردة",
            "الكمية المفحوصة",
            "الوحدة",
            "القرار النهائي",
            "ملخص النقاط",
            "مفتش الجودة",
            "ملاحظات عامة",
        ]
        ws.append(headers)
        for cell in ws[1]:
            cell.fill = navy_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="center", vertical="center")
        ws.row_dimensions[1].height = 24

        for rec in records:
            res = rec.get("results") or []
            p_cnt = sum(1 for x in res if x.get("status") == "PASS")
            f_cnt = sum(1 for x in res if x.get("status") == "FAIL")
            n_cnt = sum(1 for x in res if x.get("status") == "NA")
            ws.append(
                [
                    rec["inspectionNumber"],
                    (rec["inspectedAt"] or "")[:10],
                    rec["materialCode"],
                    rec["materialName"],
                    rec["sectionSlug"],
                    rec["subCategory"],
                    rec["supplier"],
                    rec["lotNumber"],
                    rec["poNumber"],
                    rec["receivedQty"],
                    rec["inspectedQty"],
                    rec["unit"],
                    decision_ar.get(rec["decision"], rec["decision"]),
                    f"{p_cnt} مقبول / {f_cnt} مرفوض / {n_cnt} لا ينطبق",
                    rec["inspector"],
                    rec["overallNotes"],
                ]
            )

        for col_letter, width in zip(
            "ABCDEFGHIJKLMNOP",
            [18, 12, 16, 28, 16, 18, 20, 16, 14, 13, 13, 8, 22, 24, 18, 30],
        ):
            ws.column_dimensions[col_letter].width = width
        ws.freeze_panes = "A2"

        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        filename = "Inspecto_Incoming_Inspections_Log.xlsx"
        record_audit(
            actor=actor,
            action=AuditAction.IQC_EXPORTED,
            entity_type="incoming_inspection",
            entity_id="log_export",
            details={"count": len(records), "filename": filename},
            request=request,
        )
        return buf, filename
