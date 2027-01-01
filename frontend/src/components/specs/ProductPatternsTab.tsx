import { useState, type DragEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  Printer,
  RefreshCw,
  RotateCcw,
  Scissors,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  deleteProductPattern,
  getProductPatterns,
  triggerNestorPatternSync,
  uploadProductPattern,
} from "@/api/specs";
import { Can } from "@/components/auth/Can";
import { printHtmlInCleanFrame } from "@/lib/printHelper";
import { useAuthStore } from "@/stores/authStore";
import type { ProductPatternRecord } from "@/types";

const PART_PRESETS = [
  "الكسوة الخارجية",
  "الكسوة الداخلية",
  "شنطة التعبئة",
  "وجه الحذاء والبطانة",
  "باترون عام",
];

function formatKb(bytes: number): string {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface Props {
  modelCode: string;
  productName?: string;
}

export function ProductPatternsTab({ modelCode, productName }: Props) {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const qc = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [partLabel, setPartLabel] = useState("الكسوة الخارجية");
  const [notes, setNotes] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  // Lightbox zoom state
  const [zoomPattern, setZoomPattern] = useState<ProductPatternRecord | null>(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<ProductPatternRecord | null>(null);

  const { data: patterns = [], isLoading } = useQuery({
    queryKey: ["specs", "patterns", modelCode],
    queryFn: () => getProductPatterns(modelCode),
    enabled: Boolean(modelCode),
  });

  const uploadMut = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error(isAr ? "يرجى اختيار ملف SVG أولاً" : "Please select an .svg file");
      return uploadProductPattern(modelCode, {
        file,
        title: title.trim() || file.name.replace(/\.svg$/i, ""),
        partLabel: partLabel.trim() || "الكسوة الخارجية",
        notes: notes.trim(),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["specs", "patterns", modelCode] });
      setFile(null);
      setTitle("");
      setNotes("");
      setErrMsg("");
    },
    onError: (e: Error) => setErrMsg(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => deleteProductPattern(modelCode, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["specs", "patterns", modelCode] });
      setDeleteTarget(null);
    },
    onError: (e: Error) => setErrMsg(e.message),
  });

  const [syncNotice, setSyncNotice] = useState("");
  const nestorSyncMut = useMutation({
    mutationFn: () => triggerNestorPatternSync(),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["specs", "patterns", modelCode] });
      const s = res.stats;
      setSyncNotice(
        isAr
          ? `تمت المزامنة من Nestor: +${s.inserted} جديد، ${s.updated} محدث، -${s.deleted} محذوف`
          : `Synced from Nestor: +${s.inserted} added, ${s.updated} updated, -${s.deleted} removed`
      );
      setErrMsg("");
    },
    onError: (e: Error) => setErrMsg(e.message),
  });

  function handleSelectFile(f: File | undefined | null) {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".svg") && f.type !== "image/svg+xml") {
      setErrMsg(isAr ? "يرجى رفع ملف بصيغة SVG فقط (.svg)" : "Only .svg pattern files are supported");
      return;
    }
    setErrMsg("");
    setFile(f);
    if (!title.trim()) {
      setTitle(f.name.replace(/\.svg$/i, ""));
    }
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragActive(false);
    handleSelectFile(e.dataTransfer.files?.[0]);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    uploadMut.mutate();
  }

  function handlePrintPattern(p: ProductPatternRecord) {
    const html = `
      <div style="border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-size:11px;font-weight:800;color:#2563eb;text-transform:uppercase;">HT Medical — Cutting Pattern Sheet (SVG)</div>
          <div style="font-size:18px;font-weight:800;color:#0f172a;margin-top:2px;">${escapeHtml(modelCode)} — ${escapeHtml(p.title)}</div>
          ${productName ? `<div style="font-size:12px;color:#475569;">${escapeHtml(productName)}</div>` : ""}
        </div>
        <div style="text-align:end;font-size:11px;color:#334155;">
          <div><strong>${isAr ? "الجزء:" : "Part:"}</strong> ${escapeHtml(p.partLabel)}</div>
          <div><strong>${isAr ? "الملف:" : "File:"}</strong> ${escapeHtml(p.originalFilename)}</div>
        </div>
      </div>
      ${p.notes ? `<div style="margin-bottom:10px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;font-size:11px;"><strong>${isAr ? "ملاحظات القص:" : "Cutting Notes:"}</strong> ${escapeHtml(p.notes)}</div>` : ""}
      <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;background:#ffffff;text-align:center;">
        <img src="${escapeHtml(p.svgUrl)}" alt="${escapeHtml(p.title)}" style="max-width:100%;max-height:155mm;object-fit:contain;margin:0 auto;display:block;" />
      </div>
    `;
    printHtmlInCleanFrame(html, {
      title: `${modelCode} — ${p.title} (Pattern)`,
      dir: isAr ? "rtl" : "ltr",
      pageSize: "A4 landscape",
      pageMargin: "8mm",
      sheetWidth: "297mm",
    });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Scissors className="w-4 h-4 text-indigo-600" />
            <span>
              {isAr
                ? "باترونات قص أقمشة الكسوة (ملفات SVG)"
                : "Outer Cover Fabric Cutting Patterns (SVG)"}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAr
              ? "ارفع ملفات الباترون بصيغة SVG لعرضها بدقة هندسية كاملة مع إمكانية التكبير والطباعة والتحميل."
              : "Upload vector .svg cutting patterns for crisp zoomable display, A4 printing, and download."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Can permission="specs:manage">
            <button
              type="button"
              onClick={() => nestorSyncMut.mutate()}
              disabled={nestorSyncMut.isPending}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold transition disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${nestorSyncMut.isPending ? "animate-spin" : ""}`}
              />
              <span>
                {nestorSyncMut.isPending
                  ? isAr
                    ? "جاري المزامنة..."
                    : "Syncing..."
                  : isAr
                    ? "مزامنة من Nestor"
                    : "Sync from Nestor"}
              </span>
            </button>
          </Can>
          <span className="px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
            {patterns.length} {isAr ? "باترون" : patterns.length === 1 ? "pattern" : "patterns"}
          </span>
        </div>
      </div>

      {syncNotice && (
        <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-2">
          <span>{syncNotice}</span>
          <button
            type="button"
            onClick={() => setSyncNotice("")}
            className="text-emerald-600 hover:text-emerald-900"
            aria-label="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Upload Form (specs:manage) */}
      <Can permission="specs:manage">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
        >
          {errMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {errMsg}
            </div>
          )}

          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`flex flex-col sm:flex-row items-center justify-center gap-2.5 px-4 py-4 rounded-xl border-2 border-dashed cursor-pointer transition ${
              dragActive
                ? "border-indigo-500 bg-indigo-50"
                : "border-slate-300 bg-white hover:border-indigo-400"
            }`}
          >
            <Upload className="w-5 h-5 text-indigo-600 shrink-0" />
            <div className="text-xs font-bold text-slate-700 text-center sm:text-start">
              {file ? (
                <span className="text-indigo-700">
                  {file.name} ({formatKb(file.size)})
                </span>
              ) : isAr ? (
                "اسحب ملف الباترون (.svg) هنا أو اضغط لاختياره"
              ) : (
                "Drag & drop an .svg cutting pattern here, or click to choose"
              )}
            </div>
            <input
              type="file"
              accept=".svg,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                handleSelectFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isAr ? "اسم الباترون (مثال: قص الكسوة الخارجية)" : "Pattern title (e.g. Outer Cover Cut)"}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              dir="auto"
            />
            <select
              value={partLabel}
              onChange={(e) => setPartLabel(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
            >
              {PART_PRESETS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isAr ? "ملاحظات القص / السماحات (اختياري)" : "Seam allowance / cutting notes (optional)"}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              dir="auto"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!file || uploadMut.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {uploadMut.isPending
                  ? isAr
                    ? "جارٍ الرفع..."
                    : "Uploading..."
                  : isAr
                    ? "رفع ملف الباترون (SVG)"
                    : "Upload SVG Pattern"}
              </span>
            </button>
          </div>
        </form>
      </Can>

      {/* Patterns Gallery */}
      {isLoading ? (
        <div className="p-8 text-center text-xs text-slate-500">
          {isAr ? "جارٍ تحميل الباترونات..." : "Loading patterns..."}
        </div>
      ) : patterns.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 p-10 text-center space-y-2">
          <Scissors className="w-8 h-8 mx-auto text-slate-400 opacity-60" />
          <div className="text-xs font-bold text-slate-600">
            {isAr
              ? "لا توجد باترونات قص (SVG) لهذا المنتج بعد."
              : "No SVG cutting patterns uploaded for this product yet."}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {patterns.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs"
            >
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold">
                    {p.partLabel}
                  </span>
                  <span className="text-sm font-extrabold text-slate-900" dir="auto">
                    {p.title}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {formatKb(p.fileSizeBytes)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setZoomPattern(p);
                      setZoomScale(1);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    <ZoomIn className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{isAr ? "تكبير" : "Zoom"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintPattern(p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    <Printer className="w-3.5 h-3.5 text-blue-600" />
                    <span>{isAr ? "طباعة" : "Print"}</span>
                  </button>
                  <a
                    href={`${p.svgUrl}?download=${encodeURIComponent(p.originalFilename || `${modelCode}_${p.title}.svg`)}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    <span>SVG</span>
                  </a>
                  <Can permission="specs:manage">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      title={isAr ? "حذف الباترون" : "Delete pattern"}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </Can>
                </div>
              </div>

              {p.notes && (
                <div className="px-4 py-2 bg-slate-50/70 border-b border-slate-200 text-xs text-slate-700" dir="auto">
                  <span className="font-bold">{isAr ? "ملاحظات: " : "Notes: "}</span>
                  {p.notes}
                </div>
              )}

              {/* Crisp Pure-White Vector Canvas (Always white even in Dark Mode for dark SVG strokes) */}
              <div
                onClick={() => {
                  setZoomPattern(p);
                  setZoomScale(1);
                }}
                className="p-4 flex items-center justify-center cursor-zoom-in overflow-auto"
                style={{ backgroundColor: "#ffffff" }}
              >
                <img
                  src={p.svgUrl}
                  alt={p.title}
                  className="max-h-[380px] w-auto max-w-full object-contain block"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen Interactive Zoom Lightbox */}
      {zoomPattern && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4 no-print"
          onClick={() => setZoomPattern(null)}
        >
          <div
            className="w-full max-w-6xl bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-sm text-slate-900 truncate" dir="auto">
                {zoomPattern.partLabel} — {zoomPattern.title}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomScale((s) => Math.max(0.5, Number((s - 0.25).toFixed(2))))}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="px-2 text-xs font-mono font-bold text-slate-700">
                  {Math.round(zoomScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomScale((s) => Math.min(4, Number((s + 0.25).toFixed(2))))}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomScale(1)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomPattern(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div
              className="flex-1 overflow-auto p-6 flex items-center justify-center"
              style={{ backgroundColor: "#ffffff" }}
            >
              <img
                src={zoomPattern.svgUrl}
                alt={zoomPattern.title}
                style={{
                  transform: `scale(${zoomScale})`,
                  transformOrigin: "center center",
                  transition: "transform 150ms ease",
                }}
                className="max-w-full max-h-[76vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">
              {isAr ? "تأكيد حذف الباترون" : "Delete Cutting Pattern"}
            </h3>
            <p className="text-xs text-slate-600">
              {isAr
                ? `هل تريد حذف الباترون "${deleteTarget.title}" نهائياً من السيرفر؟`
                : `Permanently delete "${deleteTarget.title}" from the server?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                {isAr ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={deleteMut.isPending}
                onClick={() => deleteMut.mutate(deleteTarget.id)}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                {isAr ? "حذف نهائياً" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
