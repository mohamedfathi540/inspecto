import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Edit3,
  Image as ImageIcon,
  Layers,
  Plus,
  Printer,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { listMaterials } from "@/api/materials";
import {
  deleteProductPhoto,
  getCategories,
  getProductFullDetail,
  setPrimaryPhoto,
  updateProductBom,
  updateProductSpec,
  uploadProductPhoto,
} from "@/api/specs";
import { Can } from "@/components/auth/Can";
import { useAuthStore } from "@/stores/authStore";
import type { ProductBomLinkUpsert, ProductSpecPayload } from "@/types";

type SpecTab = "core" | "cover" | "dimensions" | "packing" | "regulatory" | "bom";

export function ProductSpecDetailPage() {
  const { code = "" } = useParams();
  const isAr = useAuthStore((s) => s.locale === "ar");
  const qc = useQueryClient();

  const [tab, setTab] = useState<SpecTab>("core");
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [caption, setCaption] = useState("");
  const [confirmDeletePhotoId, setConfirmDeletePhotoId] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  // Editable form state
  const [meta, setMeta] = useState({
    categorySlug: "" as string,
    material: "Memory Foam",
    brand: "HT Medical",
    nameEn: "",
    nameAr: "",
    stdBoxQty: "" as string,
  });
  const [specForm, setSpecForm] = useState<ProductSpecPayload | null>(null);
  const [bomDraft, setBomDraft] = useState<ProductBomLinkUpsert[]>([]);
  const [bomEditing, setBomEditing] = useState(false);

  const { data: detail, isLoading } = useQuery({
    queryKey: ["specs", "product", code],
    queryFn: () => getProductFullDetail(code),
    enabled: Boolean(code),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["specs", "categories"],
    queryFn: getCategories,
  });

  const { data: allMaterials = [] } = useQuery({
    queryKey: ["materials", "all-for-bom"],
    queryFn: () => listMaterials(),
  });

  useEffect(() => {
    if (detail) {
      setMeta({
        categorySlug: detail.categorySlug || "",
        material: detail.material,
        brand: detail.brand || "HT Medical",
        nameEn: detail.nameEn,
        nameAr: detail.nameAr || "",
        stdBoxQty: detail.stdBoxQty != null ? String(detail.stdBoxQty) : "",
      });
      setSpecForm(detail.spec);
      setBomDraft(
        detail.materials.map((m) => ({
          materialId: m.materialId,
          usageStage: m.usageStage,
          qtyPerUnit: m.qtyPerUnit ?? null,
          unit: m.unit,
          notes: m.notes,
        }))
      );
      setSelectedPhotoIdx(0);
    }
  }, [detail]);

  const saveSpecMut = useMutation({
    mutationFn: () => {
      if (!specForm) throw new Error("No spec loaded");
      return updateProductSpec(code, {
        categorySlug: meta.categorySlug || null,
        material: meta.material,
        brand: meta.brand,
        nameEn: meta.nameEn,
        nameAr: meta.nameAr,
        stdBoxQty: meta.stdBoxQty ? Number(meta.stdBoxQty) : null,
        isActive: true,
        spec: specForm,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["specs"] });
      setEditMode(false);
      setStatusMsg(isAr ? "تم حفظ المواصفات بنجاح" : "Specifications saved successfully");
      setTimeout(() => setStatusMsg(""), 3000);
    },
  });

  const uploadPhotoMut = useMutation({
    mutationFn: (file: File) => uploadProductPhoto(code, file, caption, false),
    onSuccess: () => {
      setCaption("");
      qc.invalidateQueries({ queryKey: ["specs", "product", code] });
      qc.invalidateQueries({ queryKey: ["specs", "products"] });
    },
  });

  const primaryPhotoMut = useMutation({
    mutationFn: (photoId: number) => setPrimaryPhoto(code, photoId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["specs", "product", code] });
      qc.invalidateQueries({ queryKey: ["specs", "products"] });
    },
  });

  const deletePhotoMut = useMutation({
    mutationFn: (photoId: number) => deleteProductPhoto(code, photoId),
    onSuccess: () => {
      setConfirmDeletePhotoId(null);
      setSelectedPhotoIdx(0);
      qc.invalidateQueries({ queryKey: ["specs", "product", code] });
      qc.invalidateQueries({ queryKey: ["specs", "products"] });
    },
  });

  const saveBomMut = useMutation({
    mutationFn: () => updateProductBom(code, bomDraft),
    onSuccess: () => {
      setBomEditing(false);
      qc.invalidateQueries({ queryKey: ["specs", "product", code] });
      setStatusMsg(isAr ? "تم تحديث قائمة الخامات (BOM)" : "Product BOM updated");
      setTimeout(() => setStatusMsg(""), 3000);
    },
  });

  if (isLoading || !detail || !specForm) {
    return (
      <div className="py-16 text-center text-slate-500 text-sm">
        {isAr ? "جارٍ تحميل بطاقة المنتج..." : "Loading product specification sheet..."}
      </div>
    );
  }

  const activePhoto = detail.photos[selectedPhotoIdx] || detail.photos[0] || null;

  const setSpecField = <K extends keyof ProductSpecPayload>(key: K, value: ProductSpecPayload[K]) => {
    setSpecForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  function renderField(
    labelEn: string,
    labelAr: string,
    fieldKey: keyof ProductSpecPayload,
    type: "text" | "number" | "textarea" = "text"
  ) {
    const val = specForm?.[fieldKey];
    const display = val === null || val === undefined || val === "" ? "—" : String(val);

    return (
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {isAr ? labelAr : labelEn}
        </div>
        {editMode ? (
          type === "textarea" ? (
            <textarea
              rows={3}
              value={String(val ?? "")}
              onChange={(e) => setSpecField(fieldKey, e.target.value as never)}
              className="mt-1.5 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
            />
          ) : (
            <input
              type={type}
              step={type === "number" ? "any" : undefined}
              value={val === null || val === undefined ? "" : String(val)}
              onChange={(e) => {
                if (type === "number") {
                  setSpecField(
                    fieldKey,
                    (e.target.value === "" ? null : Number(e.target.value)) as never
                  );
                } else {
                  setSpecField(fieldKey, e.target.value as never);
                }
              }}
              className="mt-1.5 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
            />
          )
        ) : (
          <div className="mt-1 text-sm font-semibold text-slate-900 whitespace-pre-wrap">
            {display}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link
          to="/specs"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isAr ? "العودة لكتالوج المواصفات" : "Back to Product Specs"}</span>
        </Link>

        <div className="flex items-center gap-2">
          {statusMsg && (
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
              {statusMsg}
            </span>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <Printer className="w-4 h-4" />
            <span>{isAr ? "طباعة بطاقة المواصفات" : "Print Spec Sheet"}</span>
          </button>

          <Can permission="specs:manage">
            {editMode ? (
              <>
                <button
                  type="button"
                  onClick={() => setEditMode(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="button"
                  disabled={saveSpecMut.isPending}
                  onClick={() => saveSpecMut.mutate()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <Save className="w-4 h-4" />
                  <span>{isAr ? "حفظ التعديلات" : "Save Spec"}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                <Edit3 className="w-4 h-4" />
                <span>{isAr ? "تعديل المواصفات" : "Edit Specifications"}</span>
              </button>
            )}
          </Can>
        </div>
      </div>

      {/* Product Header + Photo Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Photo Gallery Panel */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="aspect-[4/3] rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center relative">
            {activePhoto ? (
              <img
                src={activePhoto.url}
                alt={activePhoto.caption || detail.nameEn}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-400">
                <ImageIcon className="w-10 h-10 opacity-40" />
                <span className="text-xs">{isAr ? "لا توجد صور للمنتج" : "No photos uploaded yet"}</span>
              </div>
            )}
            {activePhoto?.isPrimary && (
              <span className="absolute top-2.5 start-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[11px] font-bold">
                <Star className="w-3 h-3 fill-white" />
                {isAr ? "الصورة الرئيسية" : "Primary"}
              </span>
            )}
          </div>

          {/* Thumbnails */}
          {detail.photos.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
              {detail.photos.map((ph, idx) => (
                <div
                  key={ph.id}
                  className={`relative shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 cursor-pointer ${
                    idx === selectedPhotoIdx ? "border-indigo-600" : "border-slate-200"
                  }`}
                  onClick={() => setSelectedPhotoIdx(idx)}
                >
                  <img src={ph.url} alt={ph.caption} className="w-full h-full object-cover" />
                  {ph.isPrimary && (
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400 absolute top-1 end-1 drop-shadow" />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Photo Controls (Manage Only) */}
          <Can permission="specs:manage">
            <div className="pt-2 border-t border-slate-100 space-y-2 no-print">
              {activePhoto && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={activePhoto.isPrimary || primaryPhotoMut.isPending}
                    onClick={() => primaryPhotoMut.mutate(activePhoto.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-amber-800 text-xs font-bold"
                  >
                    <Star className="w-3.5 h-3.5" />
                    <span>{isAr ? "تعيين كرئيسية" : "Set as Primary"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePhotoId(activePhoto.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? "حذف الصورة" : "Delete Photo"}</span>
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={isAr ? "وصف الصورة (اختياري)" : "Photo caption (optional)"}
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold cursor-pointer transition shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isAr ? "رفع صورة" : "Upload Photo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadPhotoMut.mutate(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>
          </Can>
        </div>

        {/* Spec Summary & Tabbed ISO 13485 Details */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
          <div className="border-b border-slate-200 pb-4">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-extrabold">
                {detail.code}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold">
                {detail.material}
              </span>
              {detail.brand && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                  {detail.brand}
                </span>
              )}
              {detail.spec.deviceClassification && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  {detail.spec.deviceClassification}
                </span>
              )}
            </div>

            {editMode ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                <input
                  value={meta.nameEn}
                  onChange={(e) => setMeta({ ...meta, nameEn: e.target.value })}
                  placeholder="Product Name (EN)"
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                />
                <input
                  dir="rtl"
                  value={meta.nameAr}
                  onChange={(e) => setMeta({ ...meta, nameAr: e.target.value })}
                  placeholder="اسم المنتج (AR)"
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                />
                <select
                  value={meta.categorySlug}
                  onChange={(e) => setMeta({ ...meta, categorySlug: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.nameEn} / {c.nameAr}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={meta.stdBoxQty}
                  onChange={(e) => setMeta({ ...meta, stdBoxQty: e.target.value })}
                  placeholder="Std Box Qty"
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            ) : (
              <>
                <h1 className="text-xl font-extrabold text-slate-900">{detail.nameEn}</h1>
                {detail.nameAr && (
                  <p className="text-base font-semibold text-slate-600 mt-0.5" dir="rtl">
                    {detail.nameAr}
                  </p>
                )}
              </>
            )}
          </div>

          {/* 6 Spec Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3 no-print">
            {(
              [
                ["core", "Core & Foam", "الفوم والتركيبة"],
                ["cover", "Cover & Sewing", "الكسوة والحياكة"],
                ["dimensions", "Dimensions & QC", "الأبعاد والجودة"],
                ["packing", "Packing & Bag", "التعبئة والشنطة"],
                ["regulatory", "ISO 13485 & Care", "المعايير والعناية"],
                ["bom", `BOM (${detail.materials.length})`, `الخامات (${detail.materials.length})`],
              ] as const
            ).map(([key, en, ar]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  tab === key
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {isAr ? ar : en}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {tab === "core" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {renderField("Isocyanate Weight (g)", "وزن الإيزوسيانات (جم)", "isocyanateWeightG", "number")}
              {renderField("Polyol Weight (g)", "وزن البوليول (جم)", "polyolWeightG", "number")}
              {renderField("Total Raw Weight (g)", "إجمالي وزن الخامة (جم)", "totalRawWeightG", "number")}
              {renderField("Mixing Ratio", "نسبة الخلط", "mixingRatio")}
              {renderField("Cooling Gel", "جل التبريد", "coolingGel")}
            </div>
          )}

          {tab === "cover" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {renderField("Outer Cover Components", "مكونات الكسوة الخارجية", "outerCoverComponents")}
              {renderField("Outer Cover Details", "تفاصيل الكسوة الخارجية", "outerCoverDetails")}
              {renderField("Has Inner Cover", "غلاف أو كسوة داخلي", "hasInnerCover")}
              {renderField("Inner Cover Specs", "خواص الكسوة الداخلية", "innerCoverSpecs")}
              {renderField("Available Colors", "الألوان المتاحة", "availableColors")}
            </div>
          )}

          {tab === "dimensions" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {renderField("Product Dimensions (cm)", "الأبعاد (سم)", "dimensionsCm")}
              {renderField("Net Weight Spec", "الوزن الصافي", "netWeightSpec")}
              {renderField("Gross Weight Spec", "الوزن الإجمالي بالكسوة", "grossWeightSpec")}
              {renderField("Compression Spec", "الانضغاط", "compressionSpec")}
              {renderField("Rebound Time Spec", "زمن الارتداد", "reboundTimeSpec")}
              {renderField("GS1 Barcode", "كود الباركود (GS1)", "gs1Barcode")}
            </div>
          )}

          {tab === "packing" && (
            <div className="space-y-5">
              {/* Carton & Box Packing */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  {isAr ? "تفاصيل الكرتون والتعبئة" : "Carton & Box Packing"}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {isAr ? "عدد القطع في الكرتون (Std Box Qty)" : "Std Box Qty"}
                    </div>
                    {editMode ? (
                      <input
                        type="number"
                        min={1}
                        value={meta.stdBoxQty}
                        onChange={(e) => setMeta({ ...meta, stdBoxQty: e.target.value })}
                        placeholder="e.g. 12"
                        className="mt-1.5 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    ) : (
                      <div className="mt-1 text-sm font-semibold text-slate-900">
                        {detail.stdBoxQty ?? "—"}
                      </div>
                    )}
                  </div>
                  {renderField("Carton Dimensions (cm)", "أبعاد الكرتونة (سم)", "cartonDimensionsCm")}
                  {renderField("Primary Packaging", "التعبئة الأولية", "primaryPackaging", "textarea")}
                  {renderField("Box Contents", "محتويات العلبة", "boxContents", "textarea")}
                </div>
              </div>

              {/* Bag Details */}
              <div className="space-y-2.5 pt-3 border-t border-slate-200">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  {isAr ? "تفاصيل الشنطة / الكيس" : "Bag Details"}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderField("Bag Type", "نوع الشنطة / الكيس", "bagType")}
                  {renderField("Bag Dimensions (cm)", "أبعاد الشنطة / الكيس (سم)", "bagDimensionsCm")}
                  {renderField("Bag Material & Thickness", "خامة وسماكة الشنطة", "bagMaterial")}
                  {renderField("Bag & Brochure Details", "تفاصيل الشنطة والبروشور والطباعة", "bagDetails", "textarea")}
                </div>
              </div>
            </div>
          )}

          {tab === "regulatory" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {renderField("Description (EN)", "الوصف (EN)", "descriptionEn", "textarea")}
              {renderField("Description (AR)", "الوصف (AR)", "descriptionAr", "textarea")}
              {renderField("Intended Use (EN)", "الاستخدام الأساسي (EN)", "intendedUseEn", "textarea")}
              {renderField("Intended Use (AR)", "الاستخدام الأساسي (AR)", "intendedUseAr", "textarea")}
              {renderField("Contraindications", "غير مناسب لـ", "contraindications")}
              {renderField("Warranty", "الضمان", "warranty")}
              {renderField("Device Classification", "تصنيف الجهاز", "deviceClassification")}
              {renderField("Standards Compliance", "توافق المنتج مع المعايير", "standardsCompliance")}
              {renderField("Washing Instructions", "تعليمات الغسيل", "washingInstructions", "textarea")}
              {renderField("Warning Labels", "ملصقات التحذير", "warningLabels", "textarea")}
            </div>
          )}

          {tab === "bom" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  <span>{isAr ? "الخامات المرتبطة بالمنتج (BOM)" : "Linked Factory Materials (BOM)"}</span>
                </div>
                <Can permission="specs:manage">
                  {bomEditing ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setBomEditing(false)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveBomMut.mutate()}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                      >
                        Save BOM
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setBomEditing(true)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold"
                    >
                      {isAr ? "تعديل BOM" : "Edit BOM"}
                    </button>
                  )}
                </Can>
              </div>

              {bomEditing ? (
                <div className="space-y-2">
                  {bomDraft.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      <select
                        value={row.materialId}
                        onChange={(e) => {
                          const matId = Number(e.target.value);
                          const m = allMaterials.find((x) => x.id === matId);
                          const next = [...bomDraft];
                          next[idx] = {
                            ...row,
                            materialId: matId,
                            usageStage: m?.sectionSlug || row.usageStage,
                            unit: m?.unit || row.unit,
                          };
                          setBomDraft(next);
                        }}
                        className="col-span-5 px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        {allMaterials.map((m) => (
                          <option key={m.id} value={m.id}>
                            [{m.sectionSlug}] {m.code} — {m.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        step="any"
                        placeholder="Qty"
                        value={row.qtyPerUnit ?? ""}
                        onChange={(e) => {
                          const next = [...bomDraft];
                          next[idx] = {
                            ...row,
                            qtyPerUnit: e.target.value === "" ? null : Number(e.target.value),
                          };
                          setBomDraft(next);
                        }}
                        className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <input
                        placeholder="Unit"
                        value={row.unit}
                        onChange={(e) => {
                          const next = [...bomDraft];
                          next[idx] = { ...row, unit: e.target.value };
                          setBomDraft(next);
                        }}
                        className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <input
                        placeholder="Notes"
                        value={row.notes}
                        onChange={(e) => {
                          const next = [...bomDraft];
                          next[idx] = { ...row, notes: e.target.value };
                          setBomDraft(next);
                        }}
                        className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setBomDraft(bomDraft.filter((_, i) => i !== idx))}
                        className="col-span-1 p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const first = allMaterials[0];
                      if (!first) return;
                      setBomDraft([
                        ...bomDraft,
                        {
                          materialId: first.id,
                          usageStage: first.sectionSlug,
                          qtyPerUnit: 1,
                          unit: first.unit,
                          notes: "",
                        },
                      ]);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-slate-300 text-xs font-bold text-slate-700 hover:border-indigo-400"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? "ربط خامة" : "Add Material Row"}</span>
                  </button>
                </div>
              ) : detail.materials.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                  {isAr ? "لا توجد خامات مربوطة بعد." : "No factory materials linked to this product yet."}
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-2.5 text-start">Section</th>
                        <th className="p-2.5 text-start">Material</th>
                        <th className="p-2.5 text-start">Qty / Unit</th>
                        <th className="p-2.5 text-start">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detail.materials.map((m) => (
                        <tr key={m.id}>
                          <td className="p-2.5 font-semibold text-indigo-700">{m.usageStage}</td>
                          <td className="p-2.5">
                            <span className="font-bold text-slate-900">{m.materialCode}</span> — {m.materialName}
                          </td>
                          <td className="p-2.5 font-semibold">
                            {m.qtyPerUnit ?? "—"} {m.unit}
                          </td>
                          <td className="p-2.5 text-slate-600">{m.notes || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Delete Photo Confirmation Modal (no native window.confirm) */}
      {confirmDeletePhotoId !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 space-y-4">
            <h3 className="font-bold text-slate-900">
              {isAr ? "تأكيد حذف الصورة" : "Delete Product Photo?"}
            </h3>
            <p className="text-xs text-slate-600">
              {isAr
                ? "هل أنت متأكد من حذف هذه الصورة نهائياً من بطاقة المنتج؟"
                : "This permanently removes the photo from the product gallery."}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeletePhotoId(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                {isAr ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={() => deletePhotoMut.mutate(confirmDeletePhotoId)}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                {isAr ? "حذف" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
