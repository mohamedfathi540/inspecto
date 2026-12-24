import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import { importSpecXlsm } from "@/api/specs";
import { useAuthStore } from "@/stores/authStore";
import type { ProductCategoryRecord, SpecImportSummary } from "@/types";

interface Props {
  categories: ProductCategoryRecord[];
  defaultCategory?: string;
  onClose: () => void;
}

export function ImportXlsmModal({ categories, defaultCategory, onClose }: Props) {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const qc = useQueryClient();
  const [categorySlug, setCategorySlug] = useState(
    defaultCategory && defaultCategory !== "all"
      ? defaultCategory
      : categories[0]?.slug || "matt"
  );
  const [file, setFile] = useState<File | null>(null);
  const [summary, setSummary] = useState<SpecImportSummary | null>(null);
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => {
      if (!file) throw new Error("Please select an .xlsm or .xlsx workbook");
      return importSpecXlsm(categorySlug, file);
    },
    onSuccess: (data) => {
      setSummary(data);
      qc.invalidateQueries({ queryKey: ["specs"] });
      qc.invalidateQueries({ queryKey: ["health"] });
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Import failed");
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSummary(null);
    mutation.mutate();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900">
              {isAr ? "استيراد مواصفات من ملف Excel (.xlsm)" : "Import Product Specs Workbook (.xlsm)"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {isAr ? "تصنيف المنتجات" : "Target Product Category"}
            </label>
            <select
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.nameEn} / {c.nameAr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {isAr ? "ملف الإكسل (.xlsm أو .xlsx)" : "Excel Workbook (.xlsm or .xlsx)"}
            </label>
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl p-6 cursor-pointer bg-slate-50 transition">
              <Upload className="w-6 h-6 text-indigo-600" />
              <span className="text-sm font-semibold text-slate-700">
                {file
                  ? file.name
                  : isAr
                  ? "اختر ملف Product_FullSpec *.xlsm"
                  : "Click to choose Product_FullSpec *.xlsm"}
              </span>
              <span className="text-xs text-slate-500">
                {isAr
                  ? "سيتم استيراد المواصفات العربية/الإنجليزية والصور المدمجة بدون تكرار"
                  : "Extracts bilingual ISO 13485 specs & embedded photos idempotently"}
              </span>
              <input
                type="file"
                accept=".xlsm,.xlsx"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          {summary && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isAr ? "تم الاستيراد بنجاح" : "Import Completed"}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-white rounded-lg p-2 border border-emerald-100">
                  <div className="text-lg font-extrabold text-slate-900">{summary.modelsCreated}</div>
                  <div className="text-[11px] text-slate-500">{isAr ? "جديد" : "Created"}</div>
                </div>
                <div className="bg-white rounded-lg p-2 border border-emerald-100">
                  <div className="text-lg font-extrabold text-slate-900">{summary.modelsUpdated}</div>
                  <div className="text-[11px] text-slate-500">{isAr ? "محدث" : "Updated"}</div>
                </div>
                <div className="bg-white rounded-lg p-2 border border-emerald-100">
                  <div className="text-lg font-extrabold text-indigo-600">{summary.photosImported}</div>
                  <div className="text-[11px] text-slate-500">{isAr ? "صور" : "Photos"}</div>
                </div>
              </div>
              {summary.warnings.length > 0 && (
                <ul className="text-xs text-amber-800 list-disc ps-4 pt-1">
                  {summary.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              {isAr ? "إغلاق" : "Close"}
            </button>
            <button
              type="submit"
              disabled={!file || mutation.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold"
            >
              {mutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isAr ? "بدء الاستيراد" : "Run Import"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
