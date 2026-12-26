import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Box,
  Edit3,
  Layers,
  Link2,
  Package,
  Plus,
  Scissors,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { deleteMaterial, listFactorySections, listMaterials } from "@/api/materials";
import { Can } from "@/components/auth/Can";
import { MaterialFormModal } from "@/components/materials/MaterialFormModal";
import { SectionConfigModal } from "@/components/materials/SectionConfigModal";
import { useAuthStore } from "@/stores/authStore";
import type { FactorySectionRecord, MaterialExtendedRecord } from "@/types";

interface SubCatMeta {
  order: number;
  labelAr: string;
  badgeClass: string;
  headerClass: string;
  icon: "foam" | "outer" | "inner" | "bag" | "pkg" | "default";
}

const SUBCAT_META: Record<string, SubCatMeta> = {
  // Foam Injection
  "Foam Chemicals (Iso & Polyol)": {
    order: 1,
    labelAr: "كيماويات الفوم (أيزو وبوليول)",
    badgeClass: "bg-amber-50 border-amber-200 text-amber-700",
    headerClass: "bg-amber-50 border-b border-amber-200 text-amber-700",
    icon: "foam",
  },
  "Cooling Gel": {
    order: 2,
    labelAr: "جل التبريد ومستلزماته",
    badgeClass: "bg-blue-50 border-blue-200 text-blue-700",
    headerClass: "bg-blue-50 border-b border-blue-200 text-blue-700",
    icon: "foam",
  },
  "Mold Release & Auxiliaries": {
    order: 3,
    labelAr: "مواد العزل ومساعدات القوالب",
    badgeClass: "bg-slate-100 border-slate-200 text-slate-700",
    headerClass: "bg-slate-50 border-b border-slate-200 text-slate-700",
    icon: "foam",
  },
  "Microfiber Filling": {
    order: 4,
    labelAr: "حشو الفايبر",
    badgeClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
    headerClass: "bg-indigo-50 border-b border-indigo-200 text-indigo-700",
    icon: "foam",
  },
  // Sewing Line (isolated: Outer Cover vs Inner Cover vs Bag Packing)
  "Outer Cover — Fabrics": {
    order: 10,
    labelAr: "الكسوة الخارجية — أقمشة وجلود",
    badgeClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
    headerClass: "bg-indigo-50 border-b border-indigo-200 text-indigo-700",
    icon: "outer",
  },
  "Outer Cover — Zippers & Trims": {
    order: 11,
    labelAr: "الكسوة الخارجية — سوست وإكسسوارات",
    badgeClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
    headerClass: "bg-indigo-50 border-b border-indigo-200 text-indigo-700",
    icon: "outer",
  },
  "Outer Cover — Threads & Labels": {
    order: 12,
    labelAr: "الكسوة الخارجية — خيوط وليبول",
    badgeClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
    headerClass: "bg-indigo-50 border-b border-indigo-200 text-indigo-700",
    icon: "outer",
  },
  "Inner Cover — Fabrics": {
    order: 20,
    labelAr: "الكسوة الداخلية — أقمشة",
    badgeClass: "bg-blue-50 border-blue-200 text-blue-700",
    headerClass: "bg-blue-50 border-b border-blue-200 text-blue-700",
    icon: "inner",
  },
  "Bag Packing — Fabrics & PVC": {
    order: 30,
    labelAr: "شنطة التعبئة — أقمشة ومشمع PVC",
    badgeClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
    headerClass: "bg-emerald-50 border-b border-emerald-200 text-emerald-700",
    icon: "bag",
  },
  "Bag Packing — Handles, Piping & Trims": {
    order: 31,
    labelAr: "شنطة التعبئة — يد وبكر وسوست وخيوط",
    badgeClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
    headerClass: "bg-emerald-50 border-b border-emerald-200 text-emerald-700",
    icon: "bag",
  },
  // Packaging & General
  "Product Boxes & Cartons": {
    order: 40,
    labelAr: "علب وكراتين المنتجات",
    badgeClass: "bg-amber-50 border-amber-200 text-amber-700",
    headerClass: "bg-amber-50 border-b border-amber-200 text-amber-700",
    icon: "pkg",
  },
  "Packing Bags & Cellophane": {
    order: 41,
    labelAr: "أكياس التعبئة والسلوفان",
    badgeClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
    headerClass: "bg-emerald-50 border-b border-emerald-200 text-emerald-700",
    icon: "bag",
  },
  "Bag Packing — Handles & Accessories": {
    order: 42,
    labelAr: "شنطة التعبئة — يد وإكسسوارات",
    badgeClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
    headerClass: "bg-emerald-50 border-b border-emerald-200 text-emerald-700",
    icon: "bag",
  },
  "Brochures & Inserts": {
    order: 43,
    labelAr: "برشورات ونشرات المنتجات",
    badgeClass: "bg-blue-50 border-blue-200 text-blue-700",
    headerClass: "bg-blue-50 border-b border-blue-200 text-blue-700",
    icon: "pkg",
  },
  "Labels & Stickers": {
    order: 44,
    labelAr: "ليبول واستيكرات",
    badgeClass: "bg-slate-100 border-slate-200 text-slate-700",
    headerClass: "bg-slate-50 border-b border-slate-200 text-slate-700",
    icon: "pkg",
  },
  // Shoes Line
  "Shoes — Uppers & Leathers": {
    order: 50,
    labelAr: "الأحذية — الجلود والأقمشة الخارجية",
    badgeClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
    headerClass: "bg-indigo-50 border-b border-indigo-200 text-indigo-700",
    icon: "outer",
  },
  "Shoes — Linings & Padding": {
    order: 51,
    labelAr: "الأحذية — البطانة والأسفنج",
    badgeClass: "bg-blue-50 border-blue-200 text-blue-700",
    headerClass: "bg-blue-50 border-b border-blue-200 text-blue-700",
    icon: "inner",
  },
  "Shoes — Soles & Insoles": {
    order: 52,
    labelAr: "الأحذية — النعال والفرش الداخلي",
    badgeClass: "bg-amber-50 border-amber-200 text-amber-700",
    headerClass: "bg-amber-50 border-b border-amber-200 text-amber-700",
    icon: "foam",
  },
  "Shoes — Fasteners, Threads & Hardware": {
    order: 53,
    labelAr: "الأحذية — الإكسسوارات والخيوط والمسامير",
    badgeClass: "bg-slate-100 border-slate-200 text-slate-700",
    headerClass: "bg-slate-50 border-b border-slate-200 text-slate-700",
    icon: "outer",
  },
  "Shoes — Adhesives & Finishing": {
    order: 54,
    labelAr: "الأحذية — اللواصق والتشطيب",
    badgeClass: "bg-rose-50 border-rose-200 text-rose-700",
    headerClass: "bg-rose-50 border-b border-rose-200 text-rose-700",
    icon: "foam",
  },
  "Shoes — Labels & Packaging": {
    order: 55,
    labelAr: "الأحذية — الليبول والعلب والتعبئة",
    badgeClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
    headerClass: "bg-emerald-50 border-b border-emerald-200 text-emerald-700",
    icon: "pkg",
  },
};

function renderSubCatIcon(kind?: SubCatMeta["icon"]) {
  switch (kind) {
    case "foam":
      return <Box className="w-4 h-4 shrink-0" />;
    case "outer":
      return <Scissors className="w-4 h-4 shrink-0" />;
    case "inner":
      return <ShieldCheck className="w-4 h-4 shrink-0" />;
    case "bag":
      return <ShoppingBag className="w-4 h-4 shrink-0" />;
    case "pkg":
      return <Package className="w-4 h-4 shrink-0" />;
    default:
      return <Layers className="w-4 h-4 shrink-0" />;
  }
}

export function MaterialsMasterPage() {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeSlug = searchParams.get("section") || "foam_injection";
  const [search, setSearch] = useState("");
  const [activeSubCat, setActiveSubCat] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    setActiveSubCat("all");
  }, [activeSlug]);
  const [editingMaterial, setEditingMaterial] = useState<MaterialExtendedRecord | null>(null);
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<FactorySectionRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MaterialExtendedRecord | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const { data: sections = [] } = useQuery({
    queryKey: ["materials", "sections"],
    queryFn: listFactorySections,
  });

  const activeSection = sections.find((s) => s.slug === activeSlug) || sections[0];

  const { data: materials = [], isLoading } = useQuery({
    queryKey: ["materials", "list", activeSlug, search],
    queryFn: () =>
      listMaterials({
        section: activeSlug,
        search: search.trim() || undefined,
      }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => deleteMaterial(id),
    onSuccess: () => {
      setDeleteTarget(null);
      setDeleteError("");
      qc.invalidateQueries({ queryKey: ["materials"] });
    },
    onError: (err) => setDeleteError(err instanceof Error ? err.message : "Delete failed"),
  });

  const groupedMaterials = useMemo(() => {
    const map = new Map<string, MaterialExtendedRecord[]>();
    for (const m of materials) {
      const key = (m.subCategory || "").trim() || "General";
      const list = map.get(key) || [];
      list.push(m);
      map.set(key, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      const oa = SUBCAT_META[a]?.order ?? 999;
      const ob = SUBCAT_META[b]?.order ?? 999;
      return oa !== ob ? oa - ob : a.localeCompare(b);
    });
  }, [materials]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isAr ? "دليل خامات المصنع (4 أقسام)" : "Factory Materials Master"}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Can permission="sections:manage">
            <button
              type="button"
              onClick={() => {
                setEditingSection(null);
                setSectionModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <Settings2 className="w-4 h-4" />
              <span>{isAr ? "إضافة قسم" : "Add Section"}</span>
            </button>
          </Can>
          <Can permission="materials:manage">
            <button
              type="button"
              onClick={() => {
                setEditingMaterial(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? "إضافة خامة" : "Add Material"}</span>
            </button>
          </Can>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {sections.map((sec) => {
          const isCurrent = sec.slug === activeSlug;
          return (
            <button
              key={sec.slug}
              type="button"
              onClick={() => setSearchParams({ section: sec.slug })}
              className={`text-start p-4 rounded-2xl border transition ${
                isCurrent
                  ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                  : "bg-white text-slate-800 border-slate-200 hover:border-emerald-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-sm">
                  {isAr ? sec.nameAr || sec.nameEn : sec.nameEn}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                    isCurrent ? "bg-white/20 text-white" : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {sec.materialsCount}
                </span>
              </div>
              <p className="text-[11px] opacity-75 mt-1 line-clamp-1">{sec.description}</p>
              {sec.slug === "foam_injection" && (
                <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/20 text-[10px] font-bold">
                  <Link2 className="w-3 h-3" />
                  <span>{isAr ? "متزامن مع خط الفوم" : "Shared with Foam Line QC"}</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Search + Active Section Schema Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isAr ? "بحث بالكود أو الاسم أو المورد..." : "Search by code, name, supplier, sub-category..."
            }
            className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <Can permission="sections:manage">
          {activeSection && (
            <button
              type="button"
              onClick={() => {
                setEditingSection(activeSection);
                setSectionModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>
                {isAr ? "تعديل حقول القسم" : `Configure ${activeSection.nameEn} Fields`}
              </span>
            </button>
          )}
        </Can>
      </div>

      {/* Sub-category isolation pills */}
      {!isLoading && groupedMaterials.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSubCat("all")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              activeSubCat === "all"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <span>{isAr ? "الكل" : "All Categories"}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeSubCat === "all"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {materials.length}
            </span>
          </button>
          {groupedMaterials.map(([subCat, items]) => {
            const meta = SUBCAT_META[subCat];
            const isSelected = activeSubCat === subCat;
            return (
              <button
                key={subCat}
                type="button"
                onClick={() => setActiveSubCat(isSelected ? "all" : subCat)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  isSelected
                    ? "bg-slate-900 text-white border-slate-900"
                    : meta?.badgeClass || "bg-slate-100 border-slate-200 text-slate-700"
                }`}
              >
                {renderSubCatIcon(meta?.icon)}
                <span>{isAr ? meta?.labelAr || subCat : subCat}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    isSelected ? "bg-white/20 text-white" : "bg-black/10"
                  }`}
                >
                  {items.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Categorized Materials Cards */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
          {isAr ? "جارٍ التحميل..." : "Loading materials..."}
        </div>
      ) : groupedMaterials.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          {isAr
            ? "لا توجد خامات في هذا القسم بعد. أضف أول خامة."
            : "No materials in this section yet. Click 'Add Material' to create one."}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedMaterials
            .filter(([subCat]) => activeSubCat === "all" || activeSubCat === subCat)
            .map(([subCat, items]) => {
              const meta = SUBCAT_META[subCat];
              return (
                <div
                  key={subCat}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs"
                >
                  <div
                    className={`px-4 py-3 flex items-center justify-between gap-2 ${
                      meta?.headerClass || "bg-slate-50 border-b border-slate-200 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-2 font-extrabold text-xs uppercase tracking-wide">
                      {renderSubCatIcon(meta?.icon)}
                      <span>{isAr ? meta?.labelAr || subCat : subCat}</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-white/60 border border-current/20">
                      {items.length} {isAr ? "خامة" : items.length === 1 ? "material" : "materials"}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-start">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-bold">
                        <tr>
                          <th className="px-4 py-3 text-start w-40">{isAr ? "الكود" : "Code"}</th>
                          <th className="px-4 py-3 text-start">{isAr ? "الخامة" : "Material"}</th>
                          <th className="px-4 py-3 text-start w-32">{isAr ? "المورد" : "Supplier"}</th>
                          <th className="px-4 py-3 text-start w-20">{isAr ? "الوحدة" : "Unit"}</th>
                          <th className="px-4 py-3 text-start">{isAr ? "المواصفات الفنية" : "Key Specs"}</th>
                          <Can permission="materials:manage">
                            <th className="px-4 py-3 text-end w-24">{isAr ? "إجراءات" : "Actions"}</th>
                          </Can>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {items.map((m) => (
                          <tr key={m.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-extrabold text-slate-900 whitespace-nowrap">
                              {m.code}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-slate-900">{m.name}</div>
                              {m.notes && (
                                <div className="text-xs text-slate-500 line-clamp-1">{m.notes}</div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">{m.supplier || "—"}</td>
                            <td className="px-4 py-3 text-xs font-bold text-slate-700">{m.unit}</td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-1.5">
                                {Object.entries(m.specs || {}).map(([k, v]) => {
                                  const def = activeSection?.fieldSchema.find((f) => f.key === k);
                                  const label = def
                                    ? isAr
                                      ? def.labelAr || def.labelEn
                                      : def.labelEn
                                    : k;
                                  const unitSuffix = def?.unit ? ` ${def.unit}` : "";
                                  return (
                                    <span
                                      key={k}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold"
                                    >
                                      <span className="text-slate-500">{label}:</span>
                                      <span className="font-bold text-slate-900">
                                        {String(v)}
                                        {unitSuffix}
                                      </span>
                                    </span>
                                  );
                                })}
                                {Object.keys(m.specs || {}).length === 0 && (
                                  <span className="text-xs text-slate-400">—</span>
                                )}
                              </div>
                            </td>
                            <Can permission="materials:manage">
                              <td className="px-4 py-3 text-end whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMaterial(m);
                                      setFormOpen(true);
                                    }}
                                    className="p-1.5 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50"
                                    title="Edit"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteError("");
                                      setDeleteTarget(m);
                                    }}
                                    className="p-1.5 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50"
                                    title="Delete"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </Can>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {formOpen && (
        <MaterialFormModal
          sections={sections}
          defaultSectionSlug={activeSlug}
          editingMaterial={editingMaterial}
          onClose={() => setFormOpen(false)}
        />
      )}

      {sectionModalOpen && (
        <SectionConfigModal
          editingSection={editingSection}
          onClose={() => setSectionModalOpen(false)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 space-y-4">
            <h3 className="font-bold text-slate-900">
              {isAr ? "تأكيد حذف الخامة" : `Delete ${deleteTarget.code}?`}
            </h3>
            <p className="text-xs text-slate-600">
              {isAr
                ? "لن يتم الحذف إذا كانت الخامة مستخدمة في أوامر تشغيل قائمة."
                : "Deletion is blocked if this material is referenced by any Foam Line production batch."}
            </p>
            {deleteError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {deleteError}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteMut.mutate(deleteTarget.id)}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
