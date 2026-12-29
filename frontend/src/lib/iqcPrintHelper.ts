import { printHtmlInCleanFrame } from "./printHelper";
import type { IQCInspectionRecord, IQCTemplateResponse } from "@/types";

function esc(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function nl2br(raw: string): string {
  return esc(raw || "—").replace(/\n/g, "<br/>");
}

const IQC_PRINT_CSS = `
  .iqc-header {
    display: flex; justify-content: space-between; align-items: flex-start;
    border-bottom: 2.5px solid #0f172a; padding-bottom: 10px; margin-bottom: 12px; gap: 12px;
  }
  .iqc-brand { font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #2563eb; }
  .iqc-title { font-size: 18px; font-weight: 800; color: #0f172a; margin: 2px 0; }
  .iqc-sub { font-size: 12px; color: #475569; font-weight: 600; }
  .iqc-docbox {
    border: 1.5px solid #0f172a; border-radius: 6px; padding: 6px 10px; font-size: 11px; min-width: 190px;
  }
  .iqc-docbox div { display: flex; justify-content: space-between; gap: 10px; padding: 1px 0; }
  .iqc-docbox span { color: #64748b; }
  .iqc-docbox strong { color: #0f172a; }
  .meta-grid {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 0;
    border: 1px solid #94a3b8; border-radius: 6px; overflow: hidden; margin-bottom: 12px;
  }
  .meta-cell {
    border: 0.5px solid #cbd5e1; padding: 6px 8px;
  }
  .meta-cell .lbl { font-size: 9.5px; font-weight: 700; text-transform: uppercase; color: #64748b; }
  .meta-cell .val { font-size: 11.5px; font-weight: 700; color: #0f172a; margin-top: 2px; min-height: 15px; }
  .specs-pair {
    display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;
  }
  .spec-box { border-radius: 8px; padding: 8px 10px; font-size: 11px; line-height: 1.5; }
  .spec-approve { background: #ecfdf5; border: 1.5px solid #10b981; }
  .spec-approve h4 { margin: 0 0 4px; color: #065f46; font-size: 11.5px; font-weight: 800; }
  .spec-reject { background: #fff1f2; border: 1.5px solid #f43f5e; }
  .spec-reject h4 { margin: 0 0 4px; color: #9f1239; font-size: 11.5px; font-weight: 800; }
  table.iqc-tbl { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 10.5px; }
  table.iqc-tbl th {
    background: #0f172a; color: #ffffff; padding: 6px 6px; font-weight: 700;
    border: 1px solid #0f172a; text-align: start;
  }
  table.iqc-tbl td {
    border: 1px solid #94a3b8; padding: 6px 6px; vertical-align: top;
  }
  table.iqc-tbl tr:nth-child(even) td { background: #f8fafc; }
  .badge {
    display: inline-block; padding: 2px 8px; border-radius: 999px; font-weight: 800; font-size: 10px;
  }
  .b-pass { background: #d1fae5; color: #065f46; border: 1px solid #10b981; }
  .b-fail { background: #ffe4e6; color: #9f1239; border: 1px solid #f43f5e; }
  .b-na { background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; }
  .b-cond { background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; }
  .decision-bar {
    border: 1.5px solid #0f172a; border-radius: 8px; padding: 10px 12px;
    background: #f8fafc; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center;
  }
  .sig-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; margin-top: 16px; }
  .sig-box { border-top: 1px solid #64748b; padding-top: 5px; font-size: 10.5px; color: #475569; font-weight: 700; }
`;

export function printBlankMaterialChecklist(tpl: IQCTemplateResponse, _isAr: boolean) {
  const rowsHtml = (tpl.checklistItems || [])
    .map(
      (item, idx) => `
      <tr class="avoid-break">
        <td style="text-align:center;font-weight:800;width:28px;">${idx + 1}</td>
        <td style="width:19%;">
          <div style="font-weight:800;color:#0f172a;">${esc(item.titleAr || item.titleEn)}</div>
          ${item.titleAr && item.titleEn ? `<div dir="ltr" style="color:#64748b;font-size:9.5px;margin-top:2px;">${esc(item.titleEn)}</div>` : ""}
          ${item.testTool ? `<div style="color:#2563eb;font-size:9.5px;margin-top:3px;font-weight:700;">الأداة: ${esc(item.testTool)}</div>` : ""}
        </td>
        <td style="width:27%;">${nl2br(item.howToCheck)}</td>
        <td style="width:17%;color:#065f46;">${nl2br(item.approveCriteria)}</td>
        <td style="width:17%;color:#9f1239;">${nl2br(item.rejectCriteria)}</td>
        <td style="width:8%;"></td>
        <td style="width:12%;white-space:nowrap;font-weight:700;text-align:center;">
          &#9744; مقبول<br/>&#9744; مرفوض<br/>&#9744; لا ينطبق
        </td>
      </tr>`
    )
    .join("");

  const html = `
    <div class="iqc-header">
      <div>
        <div class="iqc-brand">HT Medical — نظام جودة الخامات الواردة (Inspecto IQC)</div>
        <div class="iqc-title">نموذج وقائمة فحص خامة واردة</div>
        <div class="iqc-sub">${esc(tpl.materialCode)} — ${esc(tpl.materialName)}</div>
      </div>
      <div class="iqc-docbox">
        <div><span>كود النموذج:</span><strong dir="ltr">${esc(tpl.docCode)}</strong></div>
        <div><span>الإصدار:</span><strong dir="ltr">Rev ${esc(tpl.revision)}</strong></div>
        <div><span>القسم:</span><strong>${esc(tpl.sectionSlug)}</strong></div>
        <div><span>التصنيف:</span><strong>${esc(tpl.subCategory || "—")}</strong></div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="meta-cell"><div class="lbl">المورد</div><div class="val">${esc(tpl.supplier || "")}</div></div>
      <div class="meta-cell"><div class="lbl">رقم التشغيلة / اللوط</div><div class="val"></div></div>
      <div class="meta-cell"><div class="lbl">رقم أمر الشراء / الفاتورة</div><div class="val"></div></div>
      <div class="meta-cell"><div class="lbl">تاريخ الاستلام / الفحص</div><div class="val"></div></div>
      <div class="meta-cell"><div class="lbl">الكمية الواردة (${esc(tpl.unit)})</div><div class="val"></div></div>
      <div class="meta-cell"><div class="lbl">الكمية المفحوصة</div><div class="val"></div></div>
      <div class="meta-cell"><div class="lbl">خطة أخذ العينات</div><div class="val" style="font-size:10px;font-weight:600;">${esc(tpl.samplingPlan || "—")}</div></div>
      <div class="meta-cell"><div class="lbl">أدوات الفحص المطلوبة</div><div class="val" style="font-size:10px;font-weight:600;">${esc(tpl.toolsRequired || "—")}</div></div>
    </div>

    <div class="specs-pair avoid-break">
      <div class="spec-box spec-approve">
        <h4>&#10004; مواصفات القبول (Specs to Approve)</h4>
        <div>${nl2br(tpl.approveSpecs)}</div>
      </div>
      <div class="spec-box spec-reject">
        <h4>&#10006; مواصفات الرفض (Specs to Reject)</h4>
        <div>${nl2br(tpl.rejectSpecs)}</div>
      </div>
    </div>

    <table class="iqc-tbl">
      <thead>
        <tr>
          <th style="text-align:center;">#</th>
          <th>نقطة الفحص</th>
          <th>طريقة الفحص (كيف تفحص الخامة)</th>
          <th>معيار القبول</th>
          <th>معيار الرفض</th>
          <th>القيمة المقاسة</th>
          <th style="text-align:center;">النتيجة</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml || `<tr><td colspan="7" style="text-align:center;padding:14px;color:#64748b;">لم يتم إعداد نقاط فحص لهذه الخامة بعد.</td></tr>`}
      </tbody>
    </table>

    ${tpl.storageConditions ? `<div style="font-size:10.5px;margin-bottom:10px;padding:6px 10px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;"><strong>شروط التخزين بعد القبول:</strong> ${esc(tpl.storageConditions)}</div>` : ""}

    <div class="decision-bar avoid-break">
      <div style="font-weight:800;font-size:12px;">القرار النهائي للرسالة:</div>
      <div style="display:flex;gap:18px;font-weight:800;font-size:11.5px;">
        <span style="color:#065f46;">&#9744; مقبول (APPROVED)</span>
        <span style="color:#92400e;">&#9744; قبول مشروط (CONDITIONAL)</span>
        <span style="color:#9f1239;">&#9744; مرفوض / حجر (REJECTED)</span>
      </div>
    </div>

    <div class="sig-row avoid-break">
      <div class="sig-box">توقيع مفتش الجودة / التاريخ</div>
      <div class="sig-box">اعتماد مدير الجودة</div>
      <div class="sig-box">توقيع استلام المخزن</div>
    </div>
  `;

  printHtmlInCleanFrame(html, {
    title: `${tpl.docCode} — ${tpl.materialCode}`,
    dir: "rtl",
    pageSize: "A4 landscape",
    pageMargin: "8mm",
    sheetWidth: "297mm",
    extraCss: IQC_PRINT_CSS,
  });
}

export function printCompletedInspectionReport(rec: IQCInspectionRecord, _isAr: boolean) {
  const decBadge =
    rec.decision === "APPROVED"
      ? `<span class="badge b-pass">مقبول (APPROVED)</span>`
      : rec.decision === "REJECTED"
        ? `<span class="badge b-fail">مرفوض (REJECTED)</span>`
        : `<span class="badge b-cond">قبول مشروط (CONDITIONAL)</span>`;

  const rowsHtml = (rec.results || [])
    .map((r, idx) => {
      const stBadge =
        r.status === "PASS"
          ? `<span class="badge b-pass">مقبول</span>`
          : r.status === "FAIL"
            ? `<span class="badge b-fail">مرفوض</span>`
            : `<span class="badge b-na">لا ينطبق</span>`;
      return `
        <tr class="avoid-break">
          <td style="text-align:center;font-weight:800;">${idx + 1}</td>
          <td>
            <div style="font-weight:800;">${esc(r.titleAr || r.titleEn)}</div>
            ${r.titleAr && r.titleEn ? `<div dir="ltr" style="color:#64748b;font-size:9.5px;">${esc(r.titleEn)}</div>` : ""}
          </td>
          <td>${nl2br(r.howToCheck)}</td>
          <td style="font-weight:700;">${esc(r.measuredValue || "—")}</td>
          <td style="text-align:center;">${stBadge}</td>
          <td>${esc(r.notes || "—")}</td>
        </tr>`;
    })
    .join("");

  const html = `
    <div class="iqc-header">
      <div>
        <div class="iqc-brand">HT Medical — تقرير فحص خامة واردة (IQC)</div>
        <div class="iqc-title">${esc(rec.inspectionNumber)} — ${esc(rec.materialCode)}</div>
        <div class="iqc-sub">${esc(rec.materialName)}</div>
      </div>
      <div class="iqc-docbox">
        <div><span>كود النموذج:</span><strong dir="ltr">${esc(rec.docCode)}</strong></div>
        <div><span>تاريخ الفحص:</span><strong dir="ltr">${esc((rec.inspectedAt || "").slice(0, 10))}</strong></div>
        <div><span>مفتش الجودة:</span><strong>${esc(rec.inspector)}</strong></div>
        <div><span>القرار:</span>${decBadge}</div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="meta-cell"><div class="lbl">المورد</div><div class="val">${esc(rec.supplier || "—")}</div></div>
      <div class="meta-cell"><div class="lbl">رقم التشغيلة / اللوط</div><div class="val" dir="ltr">${esc(rec.lotNumber)}</div></div>
      <div class="meta-cell"><div class="lbl">أمر الشراء / الفاتورة</div><div class="val" dir="ltr">${esc(rec.poNumber || "—")}</div></div>
      <div class="meta-cell"><div class="lbl">الكمية الواردة / المفحوصة</div><div class="val">${rec.receivedQty} / ${rec.inspectedQty} ${esc(rec.unit)}</div></div>
    </div>

    <table class="iqc-tbl">
      <thead>
        <tr>
          <th style="text-align:center;width:28px;">#</th>
          <th style="width:22%;">نقطة الفحص</th>
          <th style="width:30%;">طريقة الفحص</th>
          <th style="width:15%;">القيمة المقاسة</th>
          <th style="text-align:center;width:10%;">النتيجة</th>
          <th style="width:18%;">ملاحظات</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml || `<tr><td colspan="6" style="text-align:center;padding:14px;">لا توجد نتائج مسجلة.</td></tr>`}
      </tbody>
    </table>

    ${rec.overallNotes ? `<div style="font-size:11px;margin-bottom:12px;padding:8px 10px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;"><strong>ملاحظات عامة:</strong><br/>${nl2br(rec.overallNotes)}</div>` : ""}

    <div class="sig-row avoid-break">
      <div class="sig-box">مفتش الجودة: ${esc(rec.inspector)}</div>
      <div class="sig-box">اعتماد مدير الجودة</div>
      <div class="sig-box">توقيع استلام المخزن</div>
    </div>
  `;

  printHtmlInCleanFrame(html, {
    title: `${rec.inspectionNumber} — ${rec.materialCode}`,
    dir: "rtl",
    pageSize: "A4 portrait",
    pageMargin: "10mm",
    sheetWidth: "210mm",
    extraCss: IQC_PRINT_CSS,
  });
}
