import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Edit3,
  Link2,
  Plus,
  Search,
  Settings2,
  Trash2,
} from "lucide-react";
import { deleteMaterial, listFactorySections, listMaterials } from "@/api/materials";
import { Can } from "@/components/auth/Can";
import { MaterialFormModal } from "@/components/materials/MaterialFormModal";
import { SectionConfigModal } from "@/components/materials/SectionConfigModal";
import { useAuthStore } from "@/stores/authStore";
import type { FactorySectionRecord, MaterialExtendedRecord } from "@/types";

export function MaterialsMasterPage() {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeSlug = searchParams.get("section") || "foam_injection";
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isAr ? "دليل خامات المصنع (4 أقسام)" : "Factory Materials Master"}
          </h1>
          <p className="text-sm text-slate-600">
            {isAr
              ? "إدارة مفتوحة وقابلة للتوسعة لخامات الفوم، الحياكة، الأحذية، والتعبئة"
              : "Open, schema-driven master catalog across Foam Injection, Sewing Line, Shoes Line, and Packaging"}
          </p>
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

      {/* Materials Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-bold">
              <tr>
                <th className="px-4 py-3 text-start">{isAr ? "الكود" : "Code"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الخامة" : "Material"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "التصنيف" : "Category / Sub"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "المورد" : "Supplier"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الوحدة" : "Unit"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "المواصفات الفنية" : "Key Specs"}</th>
                <Can permission="materials:manage">
                  <th className="px-4 py-3 text-end">{isAr ? "إجراءات" : "Actions"}</th>
                </Can>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500 text-sm">
                    {isAr ? "جارٍ التحميل..." : "Loading materials..."}
                  </td>
                </tr>
              ) : materials.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-500 text-sm">
                    {isAr
                      ? "لا توجد خامات في هذا القسم بعد. أضف أول خامة."
                      : "No materials in this section yet. Click 'Add Material' to create one."}
                  </td>
                </tr>
              ) : (
                materials.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-extrabold text-slate-900 whitespace-nowrap">
                      {m.code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{m.name}</div>
                      {m.notes && <div className="text-xs text-slate-500 line-clamp-1">{m.notes}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {m.subCategory || m.category}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{m.supplier || "—"}</td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-700">{m.unit}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(m.specs || {}).map(([k, v]) => {
                          const def = activeSection?.fieldSchema.find((f) => f.key === k);
                          const label = def ? (isAr ? def.labelAr || def.labelEn : def.labelEn) : k;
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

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
