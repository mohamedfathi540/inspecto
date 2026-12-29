import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Printer, Search, Undo2 } from "lucide-react";
import { listFoamModels } from "@/api/foamLine";
import { Code128Barcode } from "@/components/common/Code128Barcode";
import { printDomElement } from "@/lib/printHelper";
import { useAuthStore } from "@/stores/authStore";

export function ControlSheetPage() {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const sheetRef = useRef<HTMLDivElement>(null);
  const { data: models = [] } = useQuery({
    queryKey: ["foam", "models"],
    queryFn: listFoamModels,
  });

  const [search, setSearch] = useState("");
  const [material, setMaterial] = useState("All");
  const [selectedCodes, setSelectedCodes] = useState<string[] | null>(null);

  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      if (material !== "All" && m.material !== material) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          m.code.toLowerCase().includes(q) ||
          m.nameEn.toLowerCase().includes(q) ||
          (m.nameAr || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [models, material, search]);

  // Default to Top 12 models until user customizes selection
  const activeSelection = useMemo(() => {
    if (selectedCodes !== null) return new Set(selectedCodes);
    return new Set(models.slice(0, 12).map((m) => m.code));
  }, [selectedCodes, models]);

  const printableModels = useMemo(
    () => models.filter((m) => activeSelection.has(m.code)),
    [models, activeSelection]
  );

  function toggleModel(code: string) {
    const next = new Set(activeSelection);
    if (next.has(code)) next.delete(code);
    else next.add(code);
    setSelectedCodes(Array.from(next));
  }

  return (
    <div className="space-y-6">
      {/* Controls Bar (hidden when printing) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isAr ? "لوحة أوامر الفحص بالمسح الواحد (A4)" : "Control Sheet (A4) — 1-Scan Commands"}
          </h1>
        </div>

        <button
          type="button"
          onClick={() =>
            printDomElement(sheetRef.current, {
              title: "Inspecto — 1-Scan QC Command Control Sheet (A4)",
              dir: isAr ? "rtl" : "ltr",
              extraCss: `
                .cs-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 12px; }
                .cs-brand { display: flex; align-items: center; gap: 10px; }
                .cs-brand img { width: 38px; height: 38px; border-radius: 8px; }
                .cs-undo { display: flex; align-items: center; gap: 10px; padding: 6px 10px; border: 2px solid #e11d48; background: #fff1f2; border-radius: 8px; color: #be123c; font-weight: 800; font-size: 11px; }
                .cs-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
                .cs-card { border: 1px solid #94a3b8; border-radius: 8px; padding: 8px; break-inside: avoid; page-break-inside: avoid; }
                .cs-card-top { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 6px; }
                .cs-grades { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
                .cs-grade { border: 1px solid #cbd5e1; border-radius: 6px; padding: 4px; text-align: center; }
                .cs-g1 { border-color: #6ee7b7; color: #047857; }
                .cs-g2 { border-color: #fcd34d; color: #b45309; }
                .cs-sc { border-color: #fda4af; color: #be123c; }
              `,
            })
          }
          disabled={printableModels.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-blue-600 disabled:opacity-40 text-white text-xs font-bold shadow-xs shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>{isAr ? "طباعة اللوحة (A4)" : `Print Control Sheet (${printableModels.length})`}</span>
        </button>
      </div>

      {/* Model Selector (hidden when printing) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? "بحث عن موديل..." : "Filter models..."}
              className="w-full ps-9 pe-3 py-1.5 rounded-xl border border-slate-300 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {["All", "Foam", "Memory Foam", "Micro Fiber", "GEL", "Leather / Footwear"].map((mat) => (
              <button
                key={mat}
                type="button"
                onClick={() => setMaterial(mat)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  material === mat
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                {mat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCodes(models.slice(0, 12).map((m) => m.code))}
              className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-bold"
            >
              Select Top 12
            </button>
            <button
              type="button"
              onClick={() => setSelectedCodes(filteredModels.map((m) => m.code))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-xs font-bold"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() => setSelectedCodes([])}
              className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-1">
          {filteredModels.map((m) => {
            const picked = activeSelection.has(m.code);
            return (
              <button
                key={m.code}
                type="button"
                onClick={() => toggleModel(m.code)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                  picked
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-200 hover:border-blue-400"
                }`}
              >
                {m.code}
              </button>
            );
          })}
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <div ref={sheetRef} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        {/* Header + CMD-UNDO Master Command */}
        <div className="cs-head flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
          <div className="cs-brand flex items-center gap-3">
            <img src="/favicon.svg" alt="Inspecto" className="w-10 h-10 rounded-xl" />
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Inspecto — 1-Scan QC Command Control Sheet
              </h2>
              <p className="text-xs text-slate-600">
                Scan any grade barcode below in <strong>1-Scan Command Mode</strong> to record &amp; print immediately.
              </p>
            </div>
          </div>

          <div className="cs-undo flex items-center gap-3 p-2.5 rounded-xl border-2 border-rose-500 bg-rose-50">
            <div className="text-xs font-extrabold text-rose-700 flex items-center gap-1">
              <Undo2 className="w-4 h-4" />
              <span>UNDO LAST SCAN</span>
            </div>
            <Code128Barcode value="CMD-UNDO" height={38} />
          </div>
        </div>

        {/* Models Command Grid */}
        {printableModels.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Select at least one model above to generate command barcodes.
          </div>
        ) : (
          <div className="cs-grid grid grid-cols-1 md:grid-cols-2 gap-3">
            {printableModels.map((m) => (
              <div
                key={m.code}
                className="cs-card border border-slate-300 rounded-xl p-3 break-inside-avoid space-y-2"
              >
                <div className="cs-card-top flex items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
                  <div>
                    <span className="font-extrabold text-sm text-slate-900">{m.code}</span>
                    <span className="text-xs text-slate-600 ms-2">{m.nameEn}</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {m.material}
                  </span>
                </div>

                <div className="cs-grades grid grid-cols-3 gap-2">
                  <div className="cs-grade cs-g1 border border-emerald-300 rounded-lg p-1.5 text-center">
                    <div className="text-[10px] font-extrabold text-emerald-700 mb-1">G1 — PASS</div>
                    <Code128Barcode value={`CMD-${m.code}-G1`} height={34} />
                  </div>
                  <div className="cs-grade cs-g2 border border-amber-300 rounded-lg p-1.5 text-center">
                    <div className="text-[10px] font-extrabold text-amber-700 mb-1">G2 — 2ND</div>
                    <Code128Barcode value={`CMD-${m.code}-G2`} height={34} />
                  </div>
                  <div className="cs-grade cs-sc border border-rose-300 rounded-lg p-1.5 text-center">
                    <div className="text-[10px] font-extrabold text-rose-700 mb-1">SC — SCRAP</div>
                    <Code128Barcode value={`CMD-${m.code}-SC`} height={34} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
