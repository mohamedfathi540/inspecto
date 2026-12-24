import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, X } from "lucide-react";
import { createMaterial, updateMaterial } from "@/api/materials";
import { useAuthStore } from "@/stores/authStore";
import type { FactorySectionRecord, MaterialExtendedRecord } from "@/types";

interface Props {
  sections: FactorySectionRecord[];
  defaultSectionSlug: string;
  editingMaterial: MaterialExtendedRecord | null;
  onClose: () => void;
}

const UNITS = ["kg", "L", "m", "m²", "roll", "sheet", "pcs", "box"];
const FOAM_CATEGORIES = ["Foam", "Memory Foam", "Both", "Micro Fiber"];

export function MaterialFormModal({
  sections,
  defaultSectionSlug,
  editingMaterial,
  onClose,
}: Props) {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const qc = useQueryClient();

  const [code, setCode] = useState(editingMaterial?.code || "");
  const [name, setName] = useState(editingMaterial?.name || "");
  const [sectionSlug, setSectionSlug] = useState(
    editingMaterial?.sectionSlug || defaultSectionSlug || "foam_injection"
  );
  const [category, setCategory] = useState(editingMaterial?.category || "Both");
  const [subCategory, setSubCategory] = useState(editingMaterial?.subCategory || "");
  const [supplier, setSupplier] = useState(editingMaterial?.supplier || "");
  const [unit, setUnit] = useState(editingMaterial?.unit || "kg");
  const [notes, setNotes] = useState(editingMaterial?.notes || "");
  const [isActive, setIsActive] = useState(editingMaterial?.isActive ?? true);

  const activeSection = sections.find((s) => s.slug === sectionSlug) || sections[0];
  const schemaKeys = new Set((activeSection?.fieldSchema || []).map((f) => f.key));

  // Separate structured schema fields vs open custom attributes
  const initialSpecs = editingMaterial?.specs || {};
  const [schemaValues, setSchemaValues] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(initialSpecs)) {
      if (schemaKeys.has(k) && v !== null && v !== undefined) {
        out[k] = String(v);
      }
    }
    return out;
  });

  const [customPairs, setCustomPairs] = useState<Array<{ key: string; value: string }>>(() => {
    return Object.entries(initialSpecs)
      .filter(([k]) => !schemaKeys.has(k))
      .map(([k, v]) => ({ key: k, value: String(v ?? "") }));
  });

  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () => {
      const mergedSpecs: Record<string, unknown> = {};
      for (const field of activeSection?.fieldSchema || []) {
        const raw = (schemaValues[field.key] ?? "").trim();
        if (raw !== "") {
          mergedSpecs[field.key] = field.fieldType === "number" ? Number(raw) : raw;
        }
      }
      for (const pair of customPairs) {
        const k = pair.key.trim();
        const v = pair.value.trim();
        if (k && v) {
          mergedSpecs[k] = v;
        }
      }

      const payload = {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        category: sectionSlug === "foam_injection" ? category : subCategory || "Both",
        supplier: supplier.trim(),
        unit: unit.trim() || "kg",
        notes: notes.trim(),
        sectionSlug,
        subCategory: subCategory.trim(),
        specs: mergedSpecs,
        isActive,
      };

      if (editingMaterial) {
        return updateMaterial(editingMaterial.id, payload);
      }
      return createMaterial(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["materials"] });
      onClose();
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Failed to save material"),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    mutation.mutate();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <h3 className="font-extrabold text-slate-900">
            {editingMaterial
              ? isAr
                ? `تعديل الخامة: ${editingMaterial.code}`
                : `Edit Material: ${editingMaterial.code}`
              : isAr
              ? "إضافة خامة جديدة"
              : "Add Factory Material"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Core Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAr ? "قسم المصنع *" : "Factory Section *"}
              </label>
              <select
                value={sectionSlug}
                onChange={(e) => setSectionSlug(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {sections.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {isAr ? s.nameAr || s.nameEn : s.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAr ? "كود الخامة *" : "Material Code *"}
              </label>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="FAB-BAMBOO-280"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAr ? "اسم الخامة *" : "Material Name *"}
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            {sectionSlug === "foam_injection" ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "تصنيف الفوم" : "Foam Category"}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {FOAM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "التصنيف الفرعي" : "Sub-Category"}
                </label>
                <input
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  placeholder="Outer Fabric / Outsole / Master Carton"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAr ? "المورد" : "Supplier"}
              </label>
              <input
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAr ? "وحدة القياس" : "Unit"}
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 pt-5">
              <input
                id="mat-active"
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600"
              />
              <label htmlFor="mat-active" className="text-xs font-bold text-slate-700">
                {isAr ? "خامة نشطة" : "Active Material"}
              </label>
            </div>
          </div>

          {/* Dynamic Section-Specific Schema Fields */}
          {activeSection && activeSection.fieldSchema.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                {isAr
                  ? `خصائص ${activeSection.nameAr || activeSection.nameEn}`
                  : `${activeSection.nameEn} Specifications`}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeSection.fieldSchema.map((field) => (
                  <div key={field.key}>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {isAr ? field.labelAr || field.labelEn : field.labelEn}
                      {field.unit ? ` (${field.unit})` : ""}
                    </label>
                    {field.fieldType === "select" && field.options.length > 0 ? (
                      <select
                        value={schemaValues[field.key] ?? ""}
                        onChange={(e) =>
                          setSchemaValues({ ...schemaValues, [field.key]: e.target.value })
                        }
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm"
                      >
                        <option value="">—</option>
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.fieldType === "number" ? "number" : "text"}
                        step={field.fieldType === "number" ? "any" : undefined}
                        value={schemaValues[field.key] ?? ""}
                        onChange={(e) =>
                          setSchemaValues({ ...schemaValues, [field.key]: e.target.value })
                        }
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Open Custom Attributes Repeater */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                {isAr ? "خصائص إضافية مخصصة" : "Custom Attributes (Open Key-Value)"}
              </span>
              <button
                type="button"
                onClick={() => setCustomPairs([...customPairs, { key: "", value: "" }])}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? "إضافة خاصية" : "Add Custom Field"}</span>
              </button>
            </div>
            {customPairs.map((pair, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  placeholder={isAr ? "اسم الخاصية" : "Attribute key"}
                  value={pair.key}
                  onChange={(e) => {
                    const next = [...customPairs];
                    next[idx] = { ...pair, key: e.target.value };
                    setCustomPairs(next);
                  }}
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                />
                <input
                  placeholder={isAr ? "القيمة" : "Value"}
                  value={pair.value}
                  onChange={(e) => {
                    const next = [...customPairs];
                    next[idx] = { ...pair, value: e.target.value };
                    setCustomPairs(next);
                  }}
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setCustomPairs(customPairs.filter((_, i) => i !== idx))}
                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isAr ? "ملاحظات" : "Notes"}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
            >
              {isAr ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              {editingMaterial
                ? isAr
                  ? "حفظ التعديلات"
                  : "Save Changes"
                : isAr
                ? "إضافة الخامة"
                : "Create Material"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
