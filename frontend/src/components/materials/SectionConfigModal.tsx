import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, X } from "lucide-react";
import { createFactorySection, updateFactorySection } from "@/api/materials";
import { useAuthStore } from "@/stores/authStore";
import type { FactorySectionRecord, SectionFieldDef } from "@/types";

interface Props {
  editingSection: FactorySectionRecord | null;
  onClose: () => void;
}

export function SectionConfigModal({ editingSection, onClose }: Props) {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const qc = useQueryClient();

  const [slug, setSlug] = useState(editingSection?.slug || "");
  const [nameEn, setNameEn] = useState(editingSection?.nameEn || "");
  const [nameAr, setNameAr] = useState(editingSection?.nameAr || "");
  const [description, setDescription] = useState(editingSection?.description || "");
  const [sortOrder, setSortOrder] = useState(editingSection?.sortOrder ?? 10);
  const [fields, setFields] = useState<SectionFieldDef[]>(
    editingSection?.fieldSchema || []
  );
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => {
      const cleanedFields = fields.filter((f) => f.key.trim() && f.labelEn.trim());
      if (editingSection) {
        return updateFactorySection(editingSection.slug, {
          nameEn: nameEn.trim(),
          nameAr: nameAr.trim(),
          description: description.trim(),
          icon: editingSection.icon || "Layers",
          fieldSchema: cleanedFields,
          sortOrder: Number(sortOrder) || 10,
          isActive: true,
        });
      }
      return createFactorySection({
        slug: slug.trim().toLowerCase(),
        nameEn: nameEn.trim(),
        nameAr: nameAr.trim(),
        description: description.trim(),
        icon: "Layers",
        fieldSchema: cleanedFields,
        sortOrder: Number(sortOrder) || 10,
        isActive: true,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["materials", "sections"] });
      onClose();
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Failed to save section"),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    mutation.mutate();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900">
            {editingSection
              ? isAr
                ? `تهيئة القسم: ${editingSection.nameAr || editingSection.nameEn}`
                : `Configure Section: ${editingSection.nameEn}`
              : isAr
              ? "إضافة قسم خامات جديد"
              : "Add Factory Material Section"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Slug *</label>
              <input
                required
                disabled={Boolean(editingSection)}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="cnc_cutting"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sort Order</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Name (EN) *</label>
              <input
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Name (AR)</label>
              <input
                dir="rtl"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Section Field Schema
              </span>
              <button
                type="button"
                onClick={() =>
                  setFields([
                    ...fields,
                    {
                      key: "",
                      labelEn: "",
                      labelAr: "",
                      fieldType: "text",
                      unit: "",
                      options: [],
                      required: false,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Schema Field</span>
              </button>
            </div>

            {fields.map((f, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2 rounded-xl border border-slate-200">
                <input
                  placeholder="key"
                  value={f.key}
                  onChange={(e) => {
                    const next = [...fields];
                    next[idx] = { ...f, key: e.target.value };
                    setFields(next);
                  }}
                  className="col-span-3 px-2 py-1 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  placeholder="Label EN"
                  value={f.labelEn}
                  onChange={(e) => {
                    const next = [...fields];
                    next[idx] = { ...f, labelEn: e.target.value };
                    setFields(next);
                  }}
                  className="col-span-3 px-2 py-1 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  placeholder="Label AR"
                  dir="rtl"
                  value={f.labelAr}
                  onChange={(e) => {
                    const next = [...fields];
                    next[idx] = { ...f, labelAr: e.target.value };
                    setFields(next);
                  }}
                  className="col-span-2 px-2 py-1 rounded-lg border border-slate-300 text-xs"
                />
                <select
                  value={f.fieldType}
                  onChange={(e) => {
                    const next = [...fields];
                    next[idx] = { ...f, fieldType: e.target.value as SectionFieldDef["fieldType"] };
                    setFields(next);
                  }}
                  className="col-span-2 px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="text">text</option>
                  <option value="number">number</option>
                  <option value="select">select</option>
                </select>
                <input
                  placeholder="unit"
                  value={f.unit}
                  onChange={(e) => {
                    const next = [...fields];
                    next[idx] = { ...f, unit: e.target.value };
                    setFields(next);
                  }}
                  className="col-span-1 px-2 py-1 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setFields(fields.filter((_, i) => i !== idx))}
                  className="col-span-1 p-1 text-rose-600 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold"
            >
              Save Section
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
