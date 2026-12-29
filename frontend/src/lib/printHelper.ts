import type { ProductFullDetailResponse } from "@/types";

function escapeHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Print arbitrary HTML inside a dedicated, visible clean browser tab.
 * Immune to iframe clipping, SPA flex/min-h-screen bugs, Dark Mode overrides, and browser extensions.
 */
export function printHtmlInCleanFrame(
  bodyHtml: string,
  options?: {
    title?: string;
    dir?: "ltr" | "rtl";
    extraCss?: string;
    pageSize?: string;
    pageMargin?: string;
    sheetWidth?: string;
  }
) {
  const title = options?.title || "Inspecto";
  const dir = options?.dir || "ltr";
  const extraCss = options?.extraCss || "";
  const pageSize = options?.pageSize || "A4";
  const pageMargin = options?.pageMargin || "10mm";
  const sheetWidth = options?.sheetWidth || "210mm";
  const isRtl = dir === "rtl";

  const printWin = window.open("", "_blank", "width=960,height=1100");
  if (!printWin) {
    alert(
      isRtl
        ? "يرجى السماح بفتح النوافذ المنبثقة (Pop-ups) لهذا الموقع للطباعة."
        : "Please allow pop-ups for this site to open the print preview."
    );
    return;
  }

  const doc = printWin.document;
  doc.open();
  doc.write(`<!DOCTYPE html>
<html lang="${isRtl ? "ar" : "en"}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: ${pageSize}; margin: ${pageMargin}; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body {
      margin: 0;
      padding: 0;
      background: #f1f5f9;
      color: #0f172a;
      font-family: ${isRtl ? '"Cairo", "Inter"' : '"Inter", "Cairo"'}, system-ui, sans-serif;
      font-size: 12px;
      line-height: 1.45;
    }
    .print-toolbar {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 16px;
      background: #0f172a;
      color: #ffffff;
    }
    .print-toolbar button {
      border: 0;
      border-radius: 8px;
      padding: 7px 14px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
    }
    .btn-print { background: #2563eb; color: #ffffff; }
    .btn-close { background: #334155; color: #ffffff; }
    .print-sheet {
      max-width: ${sheetWidth};
      margin: 16px auto;
      padding: ${pageMargin === "0" ? "0" : "14mm 12mm"};
      background: #ffffff;
      box-shadow: 0 4px 20px rgba(15, 23, 42, 0.12);
    }
    img { max-width: 100%; height: auto; }
    svg { max-width: 100%; height: auto; display: block; margin: 0 auto; }
    .no-print { display: none !important; }
    .avoid-break { break-inside: avoid; page-break-inside: avoid; }
    @media print {
      html, body { background: #ffffff !important; }
      .print-toolbar { display: none !important; }
      .print-sheet {
        max-width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        box-shadow: none !important;
      }
    }
    ${extraCss}
  </style>
</head>
<body>
  <div class="print-toolbar">
    <strong>${escapeHtml(title)}</strong>
    <div style="display:flex;gap:8px;">
      <button type="button" class="btn-print" onclick="window.print()">${isRtl ? "طباعة الآن" : "Print Now"}</button>
      <button type="button" class="btn-close" onclick="window.close()">${isRtl ? "إغلاق" : "Close"}</button>
    </div>
  </div>
  <div class="print-sheet">${bodyHtml}</div>
  <script>
    (function () {
      var fired = false;
      function doPrint() {
        if (fired) return;
        fired = true;
        window.focus();
        window.print();
      }
      var imgs = Array.prototype.slice.call(document.images || []);
      if (imgs.length === 0) {
        setTimeout(doPrint, 250);
      } else {
        var left = imgs.length;
        function done() { if (--left <= 0) setTimeout(doPrint, 200); }
        imgs.forEach(function (img) {
          if (img.complete) done();
          else {
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
          }
        });
        setTimeout(doPrint, 2500);
      }
    })();
  </script>
</body>
</html>`);
  doc.close();
}

/**
 * Clone a DOM element (e.g., Control Sheet or Barcode Label Queue), strip .no-print nodes,
 * and print it cleanly in an isolated iframe.
 */
export function printDomElement(
  el: HTMLElement | null,
  options?: {
    title?: string;
    dir?: "ltr" | "rtl";
    extraCss?: string;
    pageSize?: string;
    pageMargin?: string;
    sheetWidth?: string;
  }
) {
  if (!el) {
    window.print();
    return;
  }
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll(".no-print").forEach((n) => n.remove());

  // Convert relative img src URLs to absolute so iframe loads them reliably
  clone.querySelectorAll("img").forEach((img) => {
    const src = img.getAttribute("src");
    if (src && src.startsWith("/")) {
      img.setAttribute("src", `${window.location.origin}${src}`);
    }
  });

  const baseLayoutCss = `
    .print-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; }
    .print-grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
    .print-grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .print-card { border: 1px solid #94a3b8; border-radius: 8px; padding: 8px; background: #fff; break-inside: avoid; page-break-inside: avoid; }
    .print-card-header { display: flex; align-items: center; justify-content: space-between; gap: 6px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 6px; }
    .print-grade-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 4px; text-align: center; }
    .print-undo-box { display: flex; align-items: center; gap: 10px; border: 2px solid #e11d48; background: #fff1f2; border-radius: 8px; padding: 6px 10px; }
  `;

  printHtmlInCleanFrame(clone.innerHTML, {
    title: options?.title,
    dir: options?.dir,
    pageSize: options?.pageSize,
    pageMargin: options?.pageMargin,
    sheetWidth: options?.sheetWidth,
    extraCss: `${baseLayoutCss}\n${options?.extraCss || ""}`,
  });
}

/**
 * Render a complete, self-contained A4 ISO 13485 Product Specification Sheet + BOM.
 */
export function printProductSpecSheet(detail: ProductFullDetailResponse, isAr: boolean) {
  const s = detail.spec;
  const primaryPhoto = detail.photos.find((p) => p.isPrimary) || detail.photos[0];
  const photoUrl = primaryPhoto?.url
    ? primaryPhoto.url.startsWith("/")
      ? `${window.location.origin}${primaryPhoto.url}`
      : primaryPhoto.url
    : null;

  const renderSection = (title: string, pairs: Array<[string, string | number | null | undefined]>) => {
    const filled = pairs.filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "");
    if (filled.length === 0) return "";
    return `
      <div class="sec avoid-break">
        <div class="sec-title">${escapeHtml(title)}</div>
        <div class="kv-grid">
          ${filled
            .map(
              ([k, v]) => `
            <div class="kv">
              <div class="kv-label">${escapeHtml(k)}</div>
              <div class="kv-val">${escapeHtml(v)}</div>
            </div>`
            )
            .join("")}
        </div>
      </div>
    `;
  };

  const bomHtml =
    detail.materials.length > 0
      ? `
      <div class="sec">
        <div class="sec-title">${isAr ? "قائمة الخامات (BOM)" : "Bill of Materials (BOM)"} (${detail.materials.length})</div>
        <table>
          <thead>
            <tr>
              <th>${isAr ? "الجزء" : "Part"}</th>
              <th>${isAr ? "الكود" : "Code"}</th>
              <th>${isAr ? "الخامة" : "Material"}</th>
              <th>${isAr ? "الكمية" : "Qty / Unit"}</th>
            </tr>
          </thead>
          <tbody>
            ${detail.materials
              .map(
                (m) => `
              <tr>
                <td><strong>${escapeHtml(m.usageStage)}</strong></td>
                <td>${escapeHtml(m.materialCode)}</td>
                <td>${escapeHtml(m.materialName)}</td>
                <td>${escapeHtml(m.qtyPerUnit ?? "—")} ${escapeHtml(m.unit)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `
      : "";

  const html = `
    <div class="sheet-head">
      <div style="flex:1">
        <div class="badges">
          <span class="badge-dark">${escapeHtml(detail.code)}</span>
          <span class="badge">${escapeHtml(detail.material)}</span>
          ${detail.brand ? `<span class="badge">${escapeHtml(detail.brand)}</span>` : ""}
          ${s.deviceClassification ? `<span class="badge">${escapeHtml(s.deviceClassification)}</span>` : ""}
        </div>
        <h1>${escapeHtml(detail.nameEn)}</h1>
        ${detail.nameAr ? `<div class="name-ar" dir="rtl">${escapeHtml(detail.nameAr)}</div>` : ""}
      </div>
      ${
        photoUrl
          ? `<div class="photo-box"><img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(detail.code)}" /></div>`
          : ""
      }
    </div>

    ${
      detail.categorySlug === "shoes"
        ? (() => {
            const cf = (s.customFields || {}) as Record<string, string | number | null | undefined>;
            return `
          ${renderSection(isAr ? "النعل والفرش الداخلي" : "Sole & Insole", [
            [isAr ? "خامة النعل الخارجي" : "Outsole Material", cf.outsoleMaterial],
            [isAr ? "خامة الفرش الداخلي" : "Insole / Footbed Material", cf.insoleMaterial],
            [isAr ? "صلابة النعل (Shore A)" : "Sole Hardness (Shore A)", cf.soleHardnessShoreA],
            [isAr ? "سماكة النعل والفرش" : "Sole / Insole Thickness", cf.soleThicknessMm],
            [isAr ? "الكولة ومواد التشطيب" : "Adhesives & Finishing", cf.adhesivesAndFinish],
          ])}

          ${renderSection(isAr ? "الوجه والبطانة والخياطة" : "Upper, Lining & Stitching", [
            [isAr ? "خامة وجه الحذاء" : "Upper Leather / Fabric", cf.upperMaterial],
            [isAr ? "البطانة الداخلية والإسفنج" : "Inner Lining & Padding", cf.liningMaterial],
            [isAr ? "الإسكوتش والكلبسات" : "Fasteners, Velcro & Hardware", cf.fastenersAndHardware],
            [isAr ? "خيوط الخياطة والشريط" : "Stitching Thread & Piping", cf.stitchingThread],
            [isAr ? "الألوان المتاحة" : "Available Colors", s.availableColors],
          ])}

          ${renderSection(isAr ? "المقاسات ومعايير الجودة" : "Sizes & Footwear QC", [
            [isAr ? "المقاسات المتاحة" : "Available Size Range", cf.sizeRange],
            [isAr ? "نوع القفل والتصميم" : "Fit & Closure Type", cf.fitAndClosureType],
            [isAr ? "وزن الزوج الصافي" : "Pair Net Weight", s.netWeightSpec],
            [isAr ? "معيار الانثناء وقوة اللصق" : "Flex & Bonding QC Spec", cf.flexAndBondQc],
            [isAr ? "عدد الأزواج بالكرتونة" : "Pairs per Master Carton", detail.stdBoxQty],
            [isAr ? "أبعاد الكرتونة (سم)" : "Carton Dimensions (cm)", s.cartonDimensionsCm],
            [isAr ? "باركود GS1" : "GS1 Barcode", s.gs1Barcode],
          ])}

          ${renderSection(isAr ? "العلبة والتعبئة" : "Shoe Box & Packing", [
            [isAr ? "علبة الحذاء والليبول" : "Primary Packaging", s.primaryPackaging],
            [isAr ? "محتويات العلبة" : "Box Contents", s.boxContents],
          ])}
        `;
          })()
        : `
          ${renderSection(isAr ? "الفوم والتركيبة" : "Core & Foam", [
            [isAr ? "وزن الإيزوسيانات (جم)" : "Isocyanate Weight (g)", s.isocyanateWeightG],
            [isAr ? "وزن البوليول (جم)" : "Polyol Weight (g)", s.polyolWeightG],
            [isAr ? "إجمالي وزن الخامة (جم)" : "Total Raw Weight (g)", s.totalRawWeightG],
            [
              isAr ? "نسبة الخلط" : "Mixing Ratio",
              (() => {
                const raw = (s.mixingRatio || "").trim();
                if (!raw || raw.includes("%")) return raw;
                const n = Number(raw);
                return Number.isFinite(n) && n > 0 && n <= 2 ? `${Number((n * 100).toFixed(1))}%` : raw;
              })(),
            ],
            [isAr ? "جل التبريد" : "Cooling Gel", s.coolingGel],
          ])}

          ${renderSection(isAr ? "الكسوة والحياكة" : "Cover & Sewing", [
            [isAr ? "مكونات الكسوة الخارجية" : "Outer Cover Components", s.outerCoverComponents],
            [isAr ? "تفاصيل الكسوة الخارجية" : "Outer Cover Details", s.outerCoverDetails],
            [isAr ? "غلاف داخلي" : "Has Inner Cover", s.hasInnerCover],
            [isAr ? "خواص الكسوة الداخلية" : "Inner Cover Specs", s.innerCoverSpecs],
            [isAr ? "الألوان المتاحة" : "Available Colors", s.availableColors],
          ])}

          ${renderSection(isAr ? "الأبعاد والجودة" : "Dimensions & QC", [
            [isAr ? "أبعاد المنتج (سم)" : "Product Dimensions (cm)", s.dimensionsCm],
            [isAr ? "أبعاد الكرتونة (سم)" : "Carton Dimensions (cm)", s.cartonDimensionsCm],
            [isAr ? "الوزن الصافي" : "Net Weight Spec", s.netWeightSpec],
            [isAr ? "الوزن القائم" : "Gross Weight Spec", s.grossWeightSpec],
            [isAr ? "العدد القياسي بالكرتونة" : "Standard Box Qty", detail.stdBoxQty],
            [isAr ? "الانضغاط" : "Compression Spec", s.compressionSpec],
            [isAr ? "زمن الارتداد" : "Rebound Time", s.reboundTimeSpec],
            [isAr ? "باركود GS1" : "GS1 Barcode", s.gs1Barcode],
          ])}

          ${renderSection(isAr ? "التعبئة والشنطة" : "Packing & Bag", [
            [isAr ? "التغليف الأولي" : "Primary Packaging", s.primaryPackaging],
            [isAr ? "محتويات العبوة" : "Box Contents", s.boxContents],
            [isAr ? "نوع الشنطة" : "Bag Type", s.bagType],
            [isAr ? "أبعاد الشنطة" : "Bag Dimensions (cm)", s.bagDimensionsCm],
            [isAr ? "خامة الشنطة" : "Bag Material", s.bagMaterial],
            [isAr ? "تفاصيل الشنطة والبروشور" : "Bag & Brochure Details", s.bagDetails],
          ])}
        `
    }

    ${renderSection(isAr ? "المعايير والعناية (ISO 13485)" : "ISO 13485 & Care", [
      [isAr ? "الوصف (EN)" : "Description (EN)", s.descriptionEn],
      [isAr ? "الوصف (AR)" : "Description (AR)", s.descriptionAr],
      [isAr ? "الاستخدام الأساسي" : "Intended Use", isAr ? s.intendedUseAr || s.intendedUseEn : s.intendedUseEn || s.intendedUseAr],
      [isAr ? "غير مناسب لـ" : "Contraindications", s.contraindications],
      [isAr ? "الضمان" : "Warranty", s.warranty],
      [isAr ? "توافق المعايير" : "Standards Compliance", s.standardsCompliance],
      [isAr ? "تعليمات الغسيل" : "Washing Instructions", s.washingInstructions],
      [isAr ? "ملاحظات إضافية" : "Extra Notes", s.extraNotes],
    ])}

    ${
      typeof s.customFields?.gs1BarcodeImageUrl === "string" && s.customFields.gs1BarcodeImageUrl
        ? `
          <div class="sec avoid-break">
            <h3>${isAr ? "باركود المنتج (GS1)" : "Product GS1 Barcode"}</h3>
            <div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:10px;display:inline-block;">
              <img src="${escapeHtml(`${s.customFields.gs1BarcodeImageUrl}?v=2`)}" alt="GS1 Barcode" style="max-height:80px;width:auto;display:block;" />
            </div>
          </div>
        `
        : ""
    }

    ${bomHtml}
  `;

  printHtmlInCleanFrame(html, {
    title: `${detail.code} — ${detail.nameEn} | Inspecto Spec Sheet`,
    dir: isAr ? "rtl" : "ltr",
    extraCss: `
      .sheet-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 14px; }
      .badges { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
      .badge-dark { background: #0f172a; color: #fff; font-weight: 800; font-size: 11px; padding: 3px 8px; border-radius: 6px; }
      .badge { background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; font-weight: 700; font-size: 11px; padding: 2px 8px; border-radius: 6px; }
      h1 { margin: 0; font-size: 18px; font-weight: 800; color: #0f172a; }
      .name-ar { font-size: 14px; font-weight: 700; color: #334155; margin-top: 2px; }
      .photo-box { width: 145px; height: 110px; border: 1px solid #cbd5e1; border-radius: 10px; padding: 4px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .photo-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
      .sec { margin-bottom: 12px; }
      .sec-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; background: #f1f5f9; border: 1px solid #cbd5e1; padding: 5px 10px; border-radius: 6px; margin-bottom: 6px; }
      .kv-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
      .kv { border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 8px; }
      .kv-label { font-size: 10px; font-weight: 700; color: #475569; text-transform: uppercase; }
      .kv-val { font-size: 11.5px; font-weight: 600; color: #0f172a; margin-top: 2px; white-space: pre-wrap; }
      table { width: 100%; border-collapse: collapse; font-size: 11px; }
      th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: start; }
      th { background: #f1f5f9; font-weight: 800; }
      tr { break-inside: avoid; page-break-inside: avoid; }
    `,
  });
}
