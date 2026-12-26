import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FileSpreadsheet,
  Image as ImageIcon,
  Layers,
  Plus,
  Ruler,
  Scale,
  Search,
  X,
} from "lucide-react";
import { getCategories, getProductFullDetail, listSpecProducts, updateProductSpec } from "@/api/specs";
import { Can } from "@/components/auth/Can";
import { ImportXlsmModal } from "@/components/specs/ImportXlsmModal";
import { useAuthStore } from "@/stores/authStore";

const MATERIALS = ["All", "Foam", "Memory Foam", "Micro Fiber", "GEL"];

export function SpecsOverviewPage() {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedCategory = searchParams.get("category") || "all";
  const [material, setMaterial] = useState("All");
  const [search, setSearch] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  // Quick Add Model state
  const [newCode, setNewCode] = useState("");
  const [newNameEn, setNewNameEn] = useState("");
  const [newNameAr, setNewNameAr] = useState("");
  const [newMaterial, setNewMaterial] = useState("Memory Foam");
  const [newCat, setNewCat] = useState("pillows");
  const [newBoxQty, setNewBoxQty] = useState("");
  const [addErr, setAddErr] = useState("");

  const { data: categories = [] } = useQuery({
    queryKey: ["specs", "categories"],
    queryFn: getCategories,
  });

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["specs", "products", selectedCategory, material, search],
    queryFn: () =>
      listSpecProducts({
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        material: material !== "All" ? material : undefined,
        search: search.trim() || undefined,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      updateProductSpec(newCode.trim().toUpperCase(), {
        categorySlug: newCat,
        material: newMaterial,
        brand: "HT Medical",
        nameEn: newNameEn.trim(),
        nameAr: newNameAr.trim(),
        stdBoxQty: newBoxQty ? Number(newBoxQty) : null,
        isActive: true,
        spec: {
          mixingRatio: "",
          coolingGel: "",
          outerCoverComponents: "",
          outerCoverDetails: "",
          hasInnerCover: "",
          innerCoverSpecs: "",
          dimensionsCm: "",
          cartonDimensionsCm: "",
          netWeightSpec: "",
          grossWeightSpec: "",
          availableColors: "",
          compressionSpec: "",
          reboundTimeSpec: "",
          gs1Barcode: "",
          descriptionAr: "",
          descriptionEn: "",
          intendedUseAr: "",
          intendedUseEn: "",
          contraindications: "",
          warranty: "",
          deviceClassification: "Class I",
          standardsCompliance: "ISO 13485",
          primaryPackaging: "",
          boxContents: "",
          bagType: "",
          bagDimensionsCm: "",
          bagMaterial: "",
          bagDetails: "",
          washingInstructions: "",
          warningLabels: "",
          extraNotes: "",
          customFields: {},
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["specs"] });
      setAddOpen(false);
      setNewCode("");
      setNewNameEn("");
      setNewNameAr("");
      setNewBoxQty("");
      setAddErr("");
    },
    onError: (err) => setAddErr(err instanceof Error ? err.message : "Failed to save model"),
  });

  function selectCategory(slug: string) {
    if (slug === "all") {
      searchParams.delete("category");
      setSearchParams(searchParams);
    } else {
      setSearchParams({ category: slug });
    }
  }

  function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    setAddErr("");
    createMutation.mutate();
  }

  return (
    <div className="space-y-6">
      {/* Header & Admin/Manager Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isAr ? "المواصفات الكاملة للمنتجات" : "Product Full Specifications"}
          </h1>
        </div>

        <Can permission="specs:manage">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{isAr ? "استيراد .xlsm" : "Import .xlsm Workbook"}</span>
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? "إضافة موديل" : "Add Model"}</span>
            </button>
          </div>
        </Can>
      </div>

      {/* Category Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => selectCategory("all")}
          className={`text-start p-4 rounded-2xl border transition ${
            selectedCategory === "all"
              ? "bg-slate-900 text-white border-slate-900 shadow-sm"
              : "bg-white text-slate-800 border-slate-200 hover:border-indigo-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <Layers className="w-5 h-5 opacity-80" />
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                selectedCategory === "all"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {products.length}
            </span>
          </div>
          <div className="font-extrabold text-sm mt-3">
            {isAr ? "كل التصنيفات" : "All Categories"}
          </div>
          <div className="text-[11px] opacity-75 mt-0.5">
            {isAr ? "عرض كافة الموديلات" : "Full catalog view"}
          </div>
        </button>

        {categories.map((cat) => {
          const active = selectedCategory === cat.slug;
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => selectCategory(cat.slug)}
              className={`text-start p-4 rounded-2xl border transition ${
                active
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                  : "bg-white text-slate-800 border-slate-200 hover:border-indigo-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase font-bold tracking-wider opacity-75">
                  {cat.slug}
                </span>
                <span
                  className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                    active ? "bg-white/20 text-white" : "bg-indigo-50 text-indigo-700"
                  }`}
                >
                  {cat.modelsCount}
                </span>
              </div>
              <div className="font-extrabold text-sm mt-2">{isAr ? cat.nameAr : cat.nameEn}</div>
              <div className="text-[11px] opacity-75 mt-0.5 truncate">
                {isAr ? cat.nameEn : cat.nameAr}
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Material Filter Chips */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isAr ? "بحث بالكود أو الاسم العربي/الإنجليزي..." : "Search by code, EN/AR name, material..."
            }
            className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {MATERIALS.map((mat) => (
            <button
              key={mat}
              type="button"
              onClick={() => setMaterial(mat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                material === mat
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {mat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Card Grid */}
      {isLoading ? (
        <div className="text-center py-12 text-slate-500 text-sm">
          {isAr ? "جارٍ تحميل المنتجات..." : "Loading product specifications..."}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          {isAr ? "لا توجد موديلات مطابقة للبحث." : "No matching product models found."}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((p) => (
            <Link
              key={p.code}
              to={`/specs/products/${encodeURIComponent(p.code)}`}
              onMouseEnter={() => {
                qc.prefetchQuery({
                  queryKey: ["specs", "product", p.code],
                  queryFn: () => getProductFullDetail(p.code),
                  staleTime: 60_000,
                });
              }}
              onFocus={() => {
                qc.prefetchQuery({
                  queryKey: ["specs", "product", p.code],
                  queryFn: () => getProductFullDetail(p.code),
                  staleTime: 60_000,
                });
              }}
              className="group bg-white rounded-2xl border border-slate-200 hover:border-indigo-400 hover:shadow-md transition overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden flex items-center justify-center">
                {p.primaryPhotoUrl ? (
                  <img
                    src={p.primaryPhotoUrl}
                    alt={p.nameEn}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-slate-400">
                    <ImageIcon className="w-8 h-8 opacity-50" />
                    <span className="text-[11px] font-medium">{isAr ? "بدون صورة" : "No photo yet"}</span>
                  </div>
                )}
                <span className="absolute top-2.5 start-2.5 px-2.5 py-1 rounded-lg bg-slate-900/85 text-white text-xs font-extrabold tracking-wide">
                  {p.code}
                </span>
                {p.brochureBrands && p.brochureBrands.length > 0 && (
                  <div className="absolute bottom-2 start-2.5 flex items-center gap-1">
                    {p.brochureBrands.map((b) => (
                      <span
                        key={b}
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold text-white shadow-sm ${
                          b === "MAX" ? "bg-emerald-600/90" : "bg-indigo-600/90"
                        }`}
                      >
                        {b} PDF
                      </span>
                    ))}
                  </div>
                )}
                <span
                  className={`absolute top-2.5 end-2.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold text-white shadow-sm ${
                    p.material === "Memory Foam"
                      ? "bg-indigo-600"
                      : p.material === "GEL"
                      ? "bg-cyan-600"
                      : p.material === "Micro Fiber"
                      ? "bg-emerald-600"
                      : "bg-blue-600"
                  }`}
                >
                  {p.material}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 line-clamp-1 group-hover:text-indigo-700">
                    {p.nameEn}
                  </h3>
                  {p.nameAr && (
                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5" dir="rtl">
                      {p.nameAr}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                  {p.dimensionsCm && (
                    <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md">
                      <Ruler className="w-3 h-3 text-slate-400" />
                      {p.dimensionsCm}
                    </span>
                  )}
                  {p.netWeightSpec && (
                    <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md">
                      <Scale className="w-3 h-3 text-slate-400" />
                      {p.netWeightSpec}
                    </span>
                  )}
                  {p.hasFullSpec && (
                    <span className="ms-auto px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">
                      ISO Spec
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {importOpen && (
        <ImportXlsmModal
          categories={categories}
          defaultCategory={selectedCategory}
          onClose={() => setImportOpen(false)}
        />
      )}

      {/* Quick Add Model Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                {isAr ? "إضافة موديل جديد" : "Add Product Model"}
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-5 space-y-3">
              {addErr && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {addErr}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Model Code *</label>
                  <input
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="HT101L"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Name (EN) *</label>
                <input
                  required
                  value={newNameEn}
                  onChange={(e) => setNewNameEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Name (AR)</label>
                <input
                  dir="rtl"
                  value={newNameAr}
                  onChange={(e) => setNewNameAr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Material</label>
                  <select
                    value={newMaterial}
                    onChange={(e) => setNewMaterial(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {MATERIALS.filter((m) => m !== "All").map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Std Box Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={newBoxQty}
                    onChange={(e) => setNewBoxQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                >
                  Create Model
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
