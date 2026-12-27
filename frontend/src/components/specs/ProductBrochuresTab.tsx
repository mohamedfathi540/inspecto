import { useMemo, useState, type DragEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  FileText,
  History,
  Package,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  deleteProductBrochure,
  downloadBrochureFile,
  getProductBrochures,
  restoreProductBrochure,
  uploadProductBrochure,
} from "@/api/specs";
import { Can } from "@/components/auth/Can";
import { useAuthStore } from "@/stores/authStore";
import type { BrochureBrand, BrochureDocType, ProductBrochureRecord } from "@/types";

const BRAND_META: Record<
  BrochureBrand,
  {
    titleEn: string;
    titleAr: string;
    headerClass: string;
    badgeClass: string;
  }
> = {
  HT: {
    titleEn: "HT Medical Brochure",
    titleAr: "بروشور HT Medical",
    headerClass: "bg-indigo-50 border-b border-indigo-200 text-indigo-700",
    badgeClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
  },
  MAX: {
    titleEn: "MAX Brand Brochure",
    titleAr: "بروشور علامة MAX",
    headerClass: "bg-emerald-50 border-b border-emerald-200 text-emerald-700",
    badgeClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
  },
};

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

interface Props {
  modelCode: string;
}

export function ProductBrochuresTab({ modelCode }: Props) {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const qc = useQueryClient();

  const [activeDocType, setActiveDocType] = useState<BrochureDocType>("brochure");
  const [notesByBrand, setNotesByBrand] = useState<Record<BrochureBrand, string>>({
    HT: "",
    MAX: "",
  });
  const [dragBrand, setDragBrand] = useState<BrochureBrand | null>(null);
  const [uploadingBrand, setUploadingBrand] = useState<BrochureBrand | null>(null);
  const [uploadProgress, setUploadProgress] = useState<
    Record<BrochureBrand, { loaded: number; total: number; percent: number } | null>
  >({ HT: null, MAX: null });
  const [downloadProgress, setDownloadProgress] = useState<
    Record<BrochureBrand, { label: string; loaded: number; total: number; percent: number } | null>
  >({ HT: null, MAX: null });
  const [errorMsg, setErrorMsg] = useState("");
  const [historyOpen, setHistoryOpen] = useState<Record<BrochureBrand, boolean>>({
    HT: false,
    MAX: false,
  });
  const [viewerBrochure, setViewerBrochure] = useState<ProductBrochureRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ProductBrochureRecord | null>(null);

  const { data: brochures = [], isLoading } = useQuery({
    queryKey: ["specs", "brochures", modelCode],
    queryFn: () => getProductBrochures(modelCode),
    enabled: Boolean(modelCode),
  });

  const docCounts = useMemo(() => {
    let brochure = 0;
    let box = 0;
    for (const b of brochures) {
      if (!b.isCurrent) continue;
      if ((b.docType || "brochure") === "box") box += 1;
      else brochure += 1;
    }
    return { brochure, box };
  }, [brochures]);

  const byBrand = useMemo(() => {
    const res: Record<BrochureBrand, { current: ProductBrochureRecord | null; history: ProductBrochureRecord[] }> = {
      HT: { current: null, history: [] },
      MAX: { current: null, history: [] },
    };
    for (const b of brochures) {
      if ((b.docType || "brochure") !== activeDocType) continue;
      const bucket = res[b.brand];
      if (!bucket) continue;
      if (b.isCurrent && !bucket.current) {
        bucket.current = b;
      } else {
        bucket.history.push(b);
      }
    }
    return res;
  }, [brochures, activeDocType]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["specs", "brochures", modelCode] });
    qc.invalidateQueries({ queryKey: ["specs", "products"] });
  };

  const uploadMut = useMutation({
    mutationFn: async ({ brand, file }: { brand: BrochureBrand; file: File }) => {
      setUploadingBrand(brand);
      setUploadProgress((prev) => ({
        ...prev,
        [brand]: { loaded: 0, total: file.size, percent: 0 },
      }));
      setErrorMsg("");
      return uploadProductBrochure(
        modelCode,
        brand,
        file,
        notesByBrand[brand] || "",
        (info) => {
          setUploadProgress((prev) => ({ ...prev, [brand]: info }));
        },
        activeDocType
      );
    },
    onSuccess: (_, vars) => {
      setNotesByBrand((prev) => ({ ...prev, [vars.brand]: "" }));
      setUploadingBrand(null);
      setUploadProgress((prev) => ({ ...prev, [vars.brand]: null }));
      invalidate();
    },
    onError: (err, vars) => {
      setUploadingBrand(null);
      setUploadProgress((prev) => ({ ...prev, [vars.brand]: null }));
      setErrorMsg(err instanceof Error ? err.message : "Brochure upload failed");
    },
  });

  async function handleDownload(
    brand: BrochureBrand,
    url: string,
    filename: string,
    expectedSize: number,
    label: string
  ) {
    setErrorMsg("");
    setDownloadProgress((prev) => ({
      ...prev,
      [brand]: { label, loaded: 0, total: expectedSize, percent: 0 },
    }));
    try {
      await downloadBrochureFile(url, filename, expectedSize, (info) => {
        setDownloadProgress((prev) => ({
          ...prev,
          [brand]: { label, ...info },
        }));
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Download failed");
    } finally {
      setDownloadProgress((prev) => ({ ...prev, [brand]: null }));
    }
  }

  const restoreMut = useMutation({
    mutationFn: (id: number) => restoreProductBrochure(modelCode, id),
    onSuccess: invalidate,
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => deleteProductBrochure(modelCode, id),
    onSuccess: invalidate,
  });

  function handleFileSelected(brand: BrochureBrand, file?: File) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setErrorMsg(isAr ? "يرجى اختيار ملف PDF فقط" : "Only PDF brochure files (.pdf) are supported");
      return;
    }
    uploadMut.mutate({ brand, file });
  }

  function handleDrop(e: DragEvent<HTMLDivElement>, brand: BrochureBrand) {
    e.preventDefault();
    setDragBrand(null);
    const file = e.dataTransfer.files?.[0];
    handleFileSelected(brand, file);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span>
              {isAr
                ? "البروشورات وتصميمات الكراتين (HT & MAX)"
                : "Product Brochures & Box Artworks (HT & MAX)"}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAr
              ? "يتم ضغط نسخة سريعة للعرض الفوري مع الاحتفاظ بملف الطباعة الأصلي لأحدث إصدار فقط لتوفير المساحة."
              : "Fast compressed screen PDF + WebP cover preview for instant viewing, with the print-ready original preserved for the latest version."}
          </p>
        </div>

        {/* Brochure vs Box Switcher */}
        <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200 no-print">
          <button
            type="button"
            onClick={() => setActiveDocType("brochure")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeDocType === "brochure"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-700 hover:bg-slate-200"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isAr ? "البروشور" : "Brochures"}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeDocType === "brochure" ? "bg-white/20 text-white" : "bg-black/10"
              }`}
            >
              {docCounts.brochure}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveDocType("box")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeDocType === "box"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>{isAr ? "الكراتين والعلب" : "Boxes / Cartons"}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeDocType === "box" ? "bg-white/20 text-white" : "bg-black/10"
              }`}
            >
              {docCounts.box}
            </span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg("")} className="p-0.5">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
          {isAr ? "جارٍ تحميل البروشورات..." : "Loading brochures..."}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {(["HT", "MAX"] as BrochureBrand[]).map((brand) => {
            const meta = BRAND_META[brand];
            const { current, history } = byBrand[brand];
            const isUploading = uploadingBrand === brand;
            const isDragging = dragBrand === brand;

            return (
              <div
                key={brand}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragBrand(brand);
                }}
                onDragLeave={() => setDragBrand((cur) => (cur === brand ? null : cur))}
                onDrop={(e) => handleDrop(e, brand)}
                className={`rounded-2xl border-2 bg-white overflow-hidden flex flex-col transition ${
                  isDragging
                    ? "border-indigo-500 ring-4 ring-indigo-500/20"
                    : "border-slate-200"
                }`}
              >
                {/* Brand Header */}
                <div className={`px-4 py-3 flex items-center justify-between gap-2 ${meta.headerClass}`}>
                  <div className="flex items-center gap-2 font-extrabold text-xs uppercase tracking-wide">
                    {activeDocType === "box" ? (
                      <Package className="w-4 h-4 shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {activeDocType === "box"
                        ? isAr
                          ? brand === "HT"
                            ? "كرتونة / علبة HT Medical"
                            : "كرتونة / علبة MAX"
                          : brand === "HT"
                          ? "HT Medical Box / Carton"
                          : "MAX Brand Box / Carton"
                        : isAr
                        ? meta.titleAr
                        : meta.titleEn}
                    </span>
                  </div>
                  {current ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-white/60 border border-current/20">
                      v{current.version} · {current.pageCount}{" "}
                      {isAr ? "صفحة" : current.pageCount === 1 ? "page" : "pages"}
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/60 border border-current/20 opacity-75">
                      {isAr ? "غير مرفوع" : "Not uploaded"}
                    </span>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
                  {current ? (
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row gap-3">
                        {/* Instant WebP Cover Preview */}
                        <div
                          onClick={() => setViewerBrochure(current)}
                          className="sm:w-32 aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0 cursor-pointer relative group"
                        >
                          {current.previewUrl ? (
                            <img
                              src={current.previewUrl}
                              alt={`${modelCode} ${brand} v${current.version}`}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <FileText className="w-8 h-8" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[11px] font-bold gap-1">
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isAr ? "عرض" : "View"}</span>
                          </div>
                        </div>

                        {/* Metadata + Actions */}
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="font-bold text-xs text-slate-900 truncate" title={current.originalFilename}>
                            {current.originalFilename || `${modelCode}_${brand}_v${current.version}.pdf`}
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[11px]">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                              {isAr ? "نسخة العرض:" : "Screen:"} {formatBytes(current.viewSizeBytes)}
                            </span>
                            {current.originalPdfUrl && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 font-semibold">
                                {isAr ? "الأصل للطباعة:" : "Print Original:"}{" "}
                                {formatBytes(current.originalSizeBytes)}
                              </span>
                            )}
                          </div>
                          {current.changeNotes && (
                            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5" dir="auto">
                              {current.changeNotes}
                            </div>
                          )}
                          <div className="text-[11px] text-slate-500">
                            {new Date(current.createdAt).toLocaleDateString()}
                            {current.uploadedBy ? ` · ${current.uploadedBy}` : ""}
                          </div>

                          {/* Quick Action Buttons */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => setViewerBrochure(current)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:opacity-90 transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isAr ? "عرض سريع" : "Quick View"}</span>
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(downloadProgress[brand])}
                              onClick={() =>
                                handleDownload(
                                  brand,
                                  current.viewPdfUrl,
                                  `${modelCode}_${brand}_v${current.version}_screen.pdf`,
                                  current.viewSizeBytes,
                                  isAr ? "نسخة العرض" : "Screen PDF"
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{isAr ? "نسخة العرض" : "Screen PDF"}</span>
                            </button>
                            {current.originalPdfUrl && (
                              <button
                                type="button"
                                disabled={Boolean(downloadProgress[brand])}
                                onClick={() =>
                                  handleDownload(
                                    brand,
                                    current.originalPdfUrl!,
                                    `${modelCode}_${brand}_v${current.version}_print.pdf`,
                                    current.originalSizeBytes,
                                    isAr ? "ملف الطباعة الأصلي" : "Print Original"
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-[11px] font-bold text-amber-700 hover:opacity-90 disabled:opacity-50 transition"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>{isAr ? "ملف الطباعة الأصلي" : "Print Original"}</span>
                              </button>
                            )}
                            <Can permission="specs:manage">
                              <button
                                type="button"
                                onClick={() => setConfirmDelete(current)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition no-print"
                                title={isAr ? "حذف البروشور" : "Delete Brochure"}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{isAr ? "حذف" : "Delete"}</span>
                              </button>
                            </Can>
                          </div>

                          {/* Real-Time Download Progress Bar */}
                          {downloadProgress[brand] && (
                            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-700">
                                <span className="truncate">
                                  {isAr ? "جارٍ التنزيل:" : "Downloading"} {downloadProgress[brand]!.label}
                                </span>
                                <span className="shrink-0 text-emerald-600">
                                  {downloadProgress[brand]!.percent}% (
                                  {formatBytes(downloadProgress[brand]!.loaded)}
                                  {downloadProgress[brand]!.total > 0
                                    ? ` / ${formatBytes(downloadProgress[brand]!.total)}`
                                    : ""}
                                  )
                                </span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                                <div
                                  className="h-full bg-emerald-500 transition-all duration-150"
                                  style={{ width: `${Math.max(4, downloadProgress[brand]!.percent)}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Version History Drawer */}
                      {history.length > 0 && (
                        <div className="border-t border-slate-200 pt-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setHistoryOpen((prev) => ({ ...prev, [brand]: !prev[brand] }))
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>
                              {isAr
                                ? `الإصدارات السابقة (${history.length})`
                                : `Version History (${history.length})`}
                            </span>
                            {historyOpen[brand] ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {historyOpen[brand] && (
                            <div className="mt-2 space-y-1.5">
                              {history.map((old) => (
                                <div
                                  key={old.id}
                                  className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <div className="font-bold text-slate-800">
                                      v{old.version} · {formatBytes(old.viewSizeBytes)}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate">
                                      {new Date(old.createdAt).toLocaleDateString()}
                                      {old.changeNotes ? ` — ${old.changeNotes}` : ""}
                                    </div>
                                  </div>
                                  <div className="inline-flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => setViewerBrochure(old)}
                                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-700"
                                      title={isAr ? "عرض" : "View"}
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </button>
                                    <Can permission="specs:manage">
                                      <button
                                        type="button"
                                        onClick={() => restoreMut.mutate(old.id)}
                                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-700"
                                        title={isAr ? "استعادة كإصدار حالي" : "Restore as Current"}
                                      >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => deleteMut.mutate(old.id)}
                                        className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700"
                                        title={isAr ? "حذف الإصدار" : "Delete Version"}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </Can>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-6 px-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-1.5">
                      <FileText className="w-7 h-7 mx-auto text-slate-400 opacity-60" />
                      <div className="text-xs font-semibold text-slate-600">
                        {isAr
                          ? `لا يوجد بروشور لعلامة ${brand} بعد.`
                          : `No ${brand} brochure uploaded yet.`}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {isAr ? "اسحب ملف PDF هنا أو اضغط للرفع" : "Drag & drop a PDF here or upload below"}
                      </div>
                    </div>
                  )}

                  {/* Upload / Update New Version Bar */}
                  <Can permission="specs:manage">
                    <div className="pt-3 border-t border-slate-200 space-y-2 no-print">
                      {uploadProgress[brand] && (
                        <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-indigo-700">
                            <span>
                              {uploadProgress[brand]!.percent >= 100
                                ? isAr
                                  ? "اكتمل الرفع — جارٍ ضغط PDF وإنشاء المعاينة على السيرفر..."
                                  : "Uploaded — compressing PDF & generating preview..."
                                : isAr
                                ? "جارٍ رفع الملف..."
                                : "Uploading PDF..."}
                            </span>
                            <span className="shrink-0">
                              {uploadProgress[brand]!.percent}% (
                              {formatBytes(uploadProgress[brand]!.loaded)} /{" "}
                              {formatBytes(uploadProgress[brand]!.total)})
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className={`h-full transition-all duration-150 ${
                                uploadProgress[brand]!.percent >= 100
                                  ? "bg-emerald-500 animate-pulse"
                                  : "bg-indigo-600"
                              }`}
                              style={{ width: `${Math.max(4, uploadProgress[brand]!.percent)}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <input
                        dir="auto"
                        value={notesByBrand[brand]}
                        onChange={(e) =>
                          setNotesByBrand((prev) => ({ ...prev, [brand]: e.target.value }))
                        }
                        placeholder={
                          isAr
                            ? "ملاحظات الإصدار الجديد (اختياري)..."
                            : "Version change notes (optional)..."
                        }
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                      />
                      <label className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {isUploading
                            ? uploadProgress[brand] && uploadProgress[brand]!.percent < 100
                              ? `${isAr ? "جارٍ الرفع" : "Uploading"} ${uploadProgress[brand]!.percent}%...`
                              : isAr
                              ? "جارٍ الضغط والمعالجة..."
                              : "Compressing PDF..."
                            : current
                            ? isAr
                              ? `رفع إصدار جديد (v${current.version + 1}) — PDF`
                              : `Upload New Version (v${current.version + 1}) — PDF`
                            : isAr
                            ? `رفع بروشور ${brand} (PDF)`
                            : `Upload ${brand} Brochure (PDF)`}
                        </span>
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          disabled={isUploading}
                          className="hidden"
                          onChange={(e) => {
                            handleFileSelected(brand, e.target.files?.[0]);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </Can>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Brochure Confirmation Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-extrabold text-sm text-slate-900">
              {isAr
                ? `تأكيد حذف بروشور ${confirmDelete.brand} (v${confirmDelete.version})`
                : `Delete ${confirmDelete.brand} Brochure (v${confirmDelete.version})?`}
            </h3>
            <p className="text-xs text-slate-600">
              {isAr
                ? "سيتم حذف ملفات هذا الإصدار نهائياً. إذا كان هناك إصدار أقدم فسيصبح هو الإصدار الحالي تلقائياً."
                : "This permanently removes this version's files. If an older version exists, it will automatically become active."}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                {isAr ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={deleteMut.isPending}
                onClick={() => {
                  const id = confirmDelete.id;
                  setConfirmDelete(null);
                  deleteMut.mutate(id);
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {isAr ? "حذف نهائياً" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline PDF Viewer Modal */}
      {viewerBrochure && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4 no-print"
          onClick={() => setViewerBrochure(null)}
        >
          <div
            className="w-full max-w-5xl h-[88vh] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-extrabold">
                  {viewerBrochure.brand} v{viewerBrochure.version}
                </span>
                <span className="font-bold text-sm text-slate-900 truncate">
                  {viewerBrochure.originalFilename || `${modelCode}_${viewerBrochure.brand}.pdf`}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={viewerBrochure.viewPdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isAr ? "فتح في تبويب جديد" : "Open Tab"}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setViewerBrochure(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              src={viewerBrochure.viewPdfUrl}
              title={`${modelCode} ${viewerBrochure.brand} Brochure`}
              className="w-full flex-1 bg-slate-900"
            />
          </div>
        </div>
      )}
    </div>
  );
}
