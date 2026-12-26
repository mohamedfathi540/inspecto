import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Box,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  GitBranch,
  Image as ImageIcon,
  Layers,
  Package,
  PlayCircle,
  Plus,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from "lucide-react";
import {
  createFlowchartStep,
  deleteFlowchartStep,
  deleteFlowchartStepPhoto,
  getProductFlowchart,
  reorderFlowchartSteps,
  updateFlowchartStep,
  uploadFlowchartStepPhoto,
} from "@/api/specs";
import { Can } from "@/components/auth/Can";
import { useAuthStore } from "@/stores/authStore";
import type { FlowchartNodeType, FlowchartStepRecord } from "@/types";

interface PartDef {
  slug: string;
  labelEn: string;
  labelAr: string;
  badgeClass: string;
  headerClass: string;
  icon: "foam" | "outer" | "inner" | "bag" | "packing";
}

const STANDARD_PARTS: PartDef[] = [
  {
    slug: "foam_injection",
    labelEn: "Foam Injection",
    labelAr: "حقن الفوم",
    badgeClass: "bg-amber-50 border-amber-200 text-amber-700",
    headerClass: "bg-amber-50 border-b border-amber-200 text-amber-700",
    icon: "foam",
  },
  {
    slug: "outer_cover",
    labelEn: "Outer Cover",
    labelAr: "الكسوة الخارجية",
    badgeClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
    headerClass: "bg-indigo-50 border-b border-indigo-200 text-indigo-700",
    icon: "outer",
  },
  {
    slug: "inner_cover",
    labelEn: "Inner Cover",
    labelAr: "الكسوة الداخلية",
    badgeClass: "bg-blue-50 border-blue-200 text-blue-700",
    headerClass: "bg-blue-50 border-b border-blue-200 text-blue-700",
    icon: "inner",
  },
  {
    slug: "bag_packing",
    labelEn: "Bag Packing",
    labelAr: "شنطة التعبئة",
    badgeClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
    headerClass: "bg-emerald-50 border-b border-emerald-200 text-emerald-700",
    icon: "bag",
  },
  {
    slug: "packing",
    labelEn: "Final Packing",
    labelAr: "التعبئة النهائية",
    badgeClass: "bg-slate-100 border-slate-200 text-slate-700",
    headerClass: "bg-slate-50 border-b border-slate-200 text-slate-700",
    icon: "packing",
  },
];

const SHOE_PARTS: PartDef[] = [
  {
    slug: "shoes_upper",
    labelEn: "Upper & Lining",
    labelAr: "وجه الحذاء والبطانة",
    badgeClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
    headerClass: "bg-indigo-50 border-b border-indigo-200 text-indigo-700",
    icon: "outer",
  },
  {
    slug: "shoes_sole",
    labelEn: "Sole & Insole",
    labelAr: "النعل والفرش الداخلي",
    badgeClass: "bg-amber-50 border-amber-200 text-amber-700",
    headerClass: "bg-amber-50 border-b border-amber-200 text-amber-700",
    icon: "foam",
  },
  {
    slug: "shoes_stitching",
    labelEn: "Stitching & Trims",
    labelAr: "الخياطة والإكسسوارات",
    badgeClass: "bg-blue-50 border-blue-200 text-blue-700",
    headerClass: "bg-blue-50 border-b border-blue-200 text-blue-700",
    icon: "inner",
  },
  {
    slug: "shoes_assembly",
    labelEn: "Assembly & Finishing",
    labelAr: "التجميع والتشطيب",
    badgeClass: "bg-rose-50 border-rose-200 text-rose-700",
    headerClass: "bg-rose-50 border-b border-rose-200 text-rose-700",
    icon: "bag",
  },
  {
    slug: "packing",
    labelEn: "Packing & Labels",
    labelAr: "التعبئة والليبول",
    badgeClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
    headerClass: "bg-emerald-50 border-b border-emerald-200 text-emerald-700",
    icon: "packing",
  },
];

const NODE_TYPE_META: Record<
  FlowchartNodeType,
  {
    labelEn: string;
    labelAr: string;
    pillClass: string;
    borderClass: string;
  }
> = {
  start: {
    labelEn: "Start / Input",
    labelAr: "بداية / مدخلات",
    pillClass: "bg-emerald-50 border-emerald-200 text-emerald-700",
    borderClass: "border-emerald-200",
  },
  process: {
    labelEn: "Process Step",
    labelAr: "خطوة تشغيل",
    pillClass: "bg-blue-50 border-blue-200 text-blue-700",
    borderClass: "border-slate-200",
  },
  qc_check: {
    labelEn: "QC Inspection",
    labelAr: "نقطة فحص جودة",
    pillClass: "bg-amber-50 border-amber-200 text-amber-700",
    borderClass: "border-amber-200",
  },
  decision: {
    labelEn: "Decision / Gate",
    labelAr: "قرار / فرز",
    pillClass: "bg-rose-50 border-rose-200 text-rose-700",
    borderClass: "border-rose-200",
  },
  end: {
    labelEn: "Finish / Output",
    labelAr: "نهاية / مخرج",
    pillClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
    borderClass: "border-indigo-200",
  },
};

function renderPartIcon(icon: PartDef["icon"]) {
  switch (icon) {
    case "foam":
      return <Box className="w-3.5 h-3.5 shrink-0" />;
    case "outer":
      return <Scissors className="w-3.5 h-3.5 shrink-0" />;
    case "inner":
      return <ShieldCheck className="w-3.5 h-3.5 shrink-0" />;
    case "bag":
      return <ShoppingBag className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <Package className="w-3.5 h-3.5 shrink-0" />;
  }
}

function renderNodeIcon(nodeType: FlowchartNodeType) {
  switch (nodeType) {
    case "start":
      return <PlayCircle className="w-3.5 h-3.5 shrink-0" />;
    case "qc_check":
      return <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />;
    case "decision":
      return <GitBranch className="w-3.5 h-3.5 shrink-0" />;
    case "end":
      return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <Layers className="w-3.5 h-3.5 shrink-0" />;
  }
}

interface Props {
  modelCode: string;
  categorySlug?: string | null;
}

export function ProductFlowchartTab({ modelCode, categorySlug }: Props) {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const qc = useQueryClient();

  const parts = categorySlug === "shoes" ? SHOE_PARTS : STANDARD_PARTS;
  const [selectedPart, setSelectedPart] = useState<string>(parts[0].slug);

  // Modal state for adding / editing a flowchart step
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStep, setEditingStep] = useState<FlowchartStepRecord | null>(null);
  const [formPart, setFormPart] = useState<string>(parts[0].slug);
  const [formNodeType, setFormNodeType] = useState<FlowchartNodeType>("process");
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formQc, setFormQc] = useState("");
  const [formPhotoFile, setFormPhotoFile] = useState<File | null>(null);
  const [formPhotoPreview, setFormPhotoPreview] = useState<string | null>(null);
  const [formError, setFormError] = useState("");

  // Lightbox zoom state
  const [zoomPhoto, setZoomPhoto] = useState<{ url: string; title: string } | null>(null);

  const { data: allSteps = [], isLoading } = useQuery({
    queryKey: ["specs", "flowchart", modelCode],
    queryFn: () => getProductFlowchart(modelCode),
    enabled: Boolean(modelCode),
  });

  const stepsByPart = useMemo(() => {
    const map = new Map<string, FlowchartStepRecord[]>();
    for (const p of parts) {
      map.set(p.slug, []);
    }
    for (const st of allSteps) {
      const list = map.get(st.partSlug) || [];
      list.push(st);
      map.set(st.partSlug, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.stepOrder - b.stepOrder || a.id - b.id);
    }
    return map;
  }, [allSteps, parts]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["specs", "flowchart", modelCode] });
  };

  const saveStepMut = useMutation({
    mutationFn: async () => {
      if (!formTitle.trim()) {
        throw new Error(isAr ? "عنوان الخطوة مطلوب" : "Step title is required");
      }
      let saved: FlowchartStepRecord;
      if (editingStep) {
        saved = await updateFlowchartStep(modelCode, editingStep.id, {
          partSlug: formPart,
          title: formTitle.trim(),
          description: formDesc.trim(),
          nodeType: formNodeType,
          qcCriteria: formQc.trim(),
        });
      } else {
        saved = await createFlowchartStep(modelCode, {
          partSlug: formPart,
          title: formTitle.trim(),
          description: formDesc.trim(),
          nodeType: formNodeType,
          qcCriteria: formQc.trim(),
        });
      }
      if (formPhotoFile) {
        saved = await uploadFlowchartStepPhoto(modelCode, saved.id, formPhotoFile);
      }
      return saved;
    },
    onSuccess: (saved) => {
      invalidate();
      if (selectedPart !== "all") {
        setSelectedPart(saved.partSlug);
      }
      closeModal();
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : "Failed to save step"),
  });

  const deleteStepMut = useMutation({
    mutationFn: (stepId: number) => deleteFlowchartStep(modelCode, stepId),
    onSuccess: invalidate,
  });

  const uploadPhotoMut = useMutation({
    mutationFn: ({ stepId, file }: { stepId: number; file: File }) =>
      uploadFlowchartStepPhoto(modelCode, stepId, file),
    onSuccess: invalidate,
  });

  const removePhotoMut = useMutation({
    mutationFn: (stepId: number) => deleteFlowchartStepPhoto(modelCode, stepId),
    onSuccess: invalidate,
  });

  const reorderMut = useMutation({
    mutationFn: ({ partSlug, stepIds }: { partSlug: string; stepIds: number[] }) =>
      reorderFlowchartSteps(modelCode, partSlug, stepIds),
    onSuccess: invalidate,
  });

  function openCreateModal(partSlug: string) {
    setEditingStep(null);
    setFormPart(partSlug === "all" ? parts[0].slug : partSlug);
    const currentList = stepsByPart.get(partSlug === "all" ? parts[0].slug : partSlug) || [];
    setFormNodeType(currentList.length === 0 ? "start" : "process");
    setFormTitle("");
    setFormDesc("");
    setFormQc("");
    setFormPhotoFile(null);
    setFormPhotoPreview(null);
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(step: FlowchartStepRecord) {
    setEditingStep(step);
    setFormPart(step.partSlug);
    setFormNodeType(step.nodeType);
    setFormTitle(step.title);
    setFormDesc(step.description);
    setFormQc(step.qcCriteria);
    setFormPhotoFile(null);
    setFormPhotoPreview(step.photoUrl || null);
    setFormError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (formPhotoPreview && formPhotoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(formPhotoPreview);
    }
    setModalOpen(false);
    setEditingStep(null);
    setFormPhotoFile(null);
    setFormPhotoPreview(null);
    setFormError("");
  }

  function handleMoveStep(partSlug: string, steps: FlowchartStepRecord[], index: number, dir: -1 | 1) {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    const ids = steps.map((s) => s.id);
    [ids[index], ids[targetIdx]] = [ids[targetIdx], ids[index]];
    reorderMut.mutate({ partSlug, stepIds: ids });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    saveStepMut.mutate();
  }

  const visibleParts = selectedPart === "all" ? parts : parts.filter((p) => p.slug === selectedPart);

  return (
    <div className="space-y-5">
      {/* Header + Add Step Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <GitBranch className="w-4 h-4 text-indigo-600" />
            <span>
              {isAr
                ? "خريطة خطوات التصنيع والفحص لكل جزء"
                : "Process & QC Flowchart by Product Part"}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAr
              ? "أنشئ خطوات التشغيل والفحص لكل جزء من المنتج مع إمكانية إرفاق صور توضيحية لكل خطوة."
              : "Build visual step-by-step work & inspection flows for each product part with reference photos."}
          </p>
        </div>

        <Can permission="specs:manage">
          <button
            type="button"
            onClick={() => openCreateModal(selectedPart)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition no-print"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? "إضافة خطوة" : "Add Flowchart Step"}</span>
          </button>
        </Can>
      </div>

      {/* Part Selector Pills */}
      <div className="flex flex-wrap items-center gap-2 no-print">
        <button
          type="button"
          onClick={() => setSelectedPart("all")}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
            selectedPart === "all"
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <span>{isAr ? "كل الأجزاء" : "All Parts"}</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
              selectedPart === "all"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {allSteps.length}
          </span>
        </button>

        {parts.map((part) => {
          const count = (stepsByPart.get(part.slug) || []).length;
          const active = selectedPart === part.slug;
          return (
            <button
              key={part.slug}
              type="button"
              onClick={() => setSelectedPart(part.slug)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                active ? "bg-slate-900 text-white border-slate-900" : part.badgeClass
              }`}
            >
              {renderPartIcon(part.icon)}
              <span>{isAr ? part.labelAr : part.labelEn}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  active ? "bg-white/20 text-white" : "bg-black/10"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Flowchart Canvas */}
      {isLoading ? (
        <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
          {isAr ? "جارٍ تحميل الخريطة..." : "Loading flowchart..."}
        </div>
      ) : (
        <div className="space-y-6">
          {visibleParts.map((part) => {
            const steps = stepsByPart.get(part.slug) || [];
            return (
              <div
                key={part.slug}
                className="border border-slate-200 rounded-2xl overflow-hidden bg-white"
              >
                {/* Part Banner */}
                <div
                  className={`px-4 py-3 flex items-center justify-between gap-2 ${part.headerClass}`}
                >
                  <div className="flex items-center gap-2 font-extrabold text-xs uppercase tracking-wide">
                    {renderPartIcon(part.icon)}
                    <span>{isAr ? part.labelAr : part.labelEn}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-white/60 border border-current/20">
                      {steps.length} {isAr ? "خطوة" : steps.length === 1 ? "step" : "steps"}
                    </span>
                    <Can permission="specs:manage">
                      <button
                        type="button"
                        onClick={() => openCreateModal(part.slug)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:opacity-90 transition no-print"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{isAr ? "خطوة جديدة" : "Add Step"}</span>
                      </button>
                    </Can>
                  </div>
                </div>

                {/* Visual Vertical Flow */}
                <div className="p-4 sm:p-5 bg-slate-50/50">
                  {steps.length === 0 ? (
                    <div className="py-8 px-4 rounded-xl border border-dashed border-slate-300 bg-white text-center space-y-2.5">
                      <GitBranch className="w-7 h-7 mx-auto text-slate-400 opacity-60" />
                      <div className="text-xs font-semibold text-slate-600">
                        {isAr
                          ? `لا توجد خطوات مضافة لجزء "${part.labelAr}" بعد.`
                          : `No flowchart steps created for "${part.labelEn}" yet.`}
                      </div>
                      <Can permission="specs:manage">
                        <button
                          type="button"
                          onClick={() => openCreateModal(part.slug)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isAr ? "إنشاء أول خطوة" : "Create First Step"}</span>
                        </button>
                      </Can>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      {steps.map((step, idx) => {
                        const nMeta = NODE_TYPE_META[step.nodeType] || NODE_TYPE_META.process;
                        return (
                          <div key={step.id} className="w-full max-w-2xl flex flex-col items-center">
                            {/* Flowchart Node Card */}
                            <div
                              className={`w-full rounded-2xl bg-white border-2 ${nMeta.borderClass} shadow-xs overflow-hidden transition`}
                            >
                              <div className="p-4 flex flex-col sm:flex-row gap-4">
                                {/* Left / Main Info */}
                                <div className="flex-1 min-w-0 space-y-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-900 text-white text-[11px] font-extrabold shrink-0">
                                      {String(idx + 1).padStart(2, "0")}
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${nMeta.pillClass}`}
                                    >
                                      {renderNodeIcon(step.nodeType)}
                                      <span>{isAr ? nMeta.labelAr : nMeta.labelEn}</span>
                                    </span>
                                  </div>

                                  <h4 className="font-extrabold text-sm text-slate-900">
                                    {step.title}
                                  </h4>

                                  {step.description && (
                                    <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">
                                      {step.description}
                                    </p>
                                  )}

                                  {step.qcCriteria && (
                                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs">
                                      <div className="font-extrabold text-[10px] uppercase tracking-wider mb-0.5 flex items-center gap-1">
                                        <ClipboardCheck className="w-3.5 h-3.5" />
                                        <span>{isAr ? "معيار الفحص (QC)" : "QC Inspection Criteria"}</span>
                                      </div>
                                      <div className="font-semibold whitespace-pre-wrap">
                                        {step.qcCriteria}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Right: Step Photo */}
                                <div className="sm:w-44 shrink-0 flex flex-col gap-2">
                                  {step.photoUrl ? (
                                    <div className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
                                      <img
                                        src={step.photoUrl}
                                        alt={step.title}
                                        loading="lazy"
                                        decoding="async"
                                        onClick={() =>
                                          setZoomPhoto({ url: step.photoUrl!, title: step.title })
                                        }
                                        className="w-full h-full object-cover cursor-zoom-in"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setZoomPhoto({ url: step.photoUrl!, title: step.title })
                                        }
                                        className="absolute bottom-1.5 end-1.5 p-1 rounded-lg bg-slate-900/80 text-white opacity-80 group-hover:opacity-100 transition no-print"
                                        title={isAr ? "تكبير الصورة" : "Zoom Photo"}
                                      >
                                        <ZoomIn className="w-3.5 h-3.5" />
                                      </button>
                                      <Can permission="specs:manage">
                                        <button
                                          type="button"
                                          onClick={() => removePhotoMut.mutate(step.id)}
                                          className="absolute top-1.5 end-1.5 p-1 rounded-lg bg-rose-600/90 text-white opacity-0 group-hover:opacity-100 transition no-print"
                                          title={isAr ? "حذف الصورة" : "Remove Photo"}
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </Can>
                                    </div>
                                  ) : (
                                    <Can permission="specs:manage">
                                      <label className="aspect-[4/3] rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-indigo-400 flex flex-col items-center justify-center gap-1 text-slate-500 hover:text-indigo-600 cursor-pointer transition no-print">
                                        <Camera className="w-5 h-5" />
                                        <span className="text-[11px] font-bold">
                                          {isAr ? "إضافة صورة" : "Add Photo"}
                                        </span>
                                        <input
                                          type="file"
                                          accept="image/jpeg,image/png,image/webp"
                                          className="hidden"
                                          onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            if (f) uploadPhotoMut.mutate({ stepId: step.id, file: f });
                                            e.target.value = "";
                                          }}
                                        />
                                      </label>
                                    </Can>
                                  )}

                                  {step.photoUrl && (
                                    <Can permission="specs:manage">
                                      <label className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-600 hover:text-indigo-600 cursor-pointer transition no-print">
                                        <Upload className="w-3 h-3" />
                                        <span>{isAr ? "تغيير الصورة" : "Replace Photo"}</span>
                                        <input
                                          type="file"
                                          accept="image/jpeg,image/png,image/webp"
                                          className="hidden"
                                          onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            if (f) uploadPhotoMut.mutate({ stepId: step.id, file: f });
                                            e.target.value = "";
                                          }}
                                        />
                                      </label>
                                    </Can>
                                  )}
                                </div>
                              </div>

                              {/* Node Actions Footer */}
                              <Can permission="specs:manage">
                                <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 no-print">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={idx === 0 || reorderMut.isPending}
                                      onClick={() => handleMoveStep(part.slug, steps, idx, -1)}
                                      className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 disabled:opacity-35"
                                      title={isAr ? "تحريك لأعلى" : "Move Up"}
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === steps.length - 1 || reorderMut.isPending}
                                      onClick={() => handleMoveStep(part.slug, steps, idx, 1)}
                                      className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 disabled:opacity-35"
                                      title={isAr ? "تحريك لأسفل" : "Move Down"}
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(step)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700 hover:text-indigo-700"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>{isAr ? "تعديل" : "Edit"}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteStepMut.mutate(step.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>{isAr ? "حذف" : "Delete"}</span>
                                    </button>
                                  </div>
                                </div>
                              </Can>
                            </div>

                            {/* Connector Arrow to Next Step */}
                            {idx < steps.length - 1 && (
                              <div className="flex flex-col items-center py-1 text-slate-400">
                                <div className="w-0.5 h-4 bg-slate-300" />
                                <ArrowDown className="w-4 h-4 -mt-1" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Step Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-900">
                {editingStep
                  ? isAr
                    ? "تعديل خطوة في الخريطة"
                    : "Edit Flowchart Step"
                  : isAr
                  ? "إضافة خطوة جديدة للخريطة"
                  : "Add Flowchart Step"}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isAr ? "الجزء" : "Product Part"}
                  </label>
                  <select
                    value={formPart}
                    onChange={(e) => setFormPart(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                  >
                    {parts.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {isAr ? p.labelAr : p.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isAr ? "نوع الخطوة" : "Node Type"}
                  </label>
                  <select
                    value={formNodeType}
                    onChange={(e) => setFormNodeType(e.target.value as FlowchartNodeType)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                  >
                    {(Object.keys(NODE_TYPE_META) as FlowchartNodeType[]).map((nt) => (
                      <option key={nt} value={nt}>
                        {isAr ? NODE_TYPE_META[nt].labelAr : NODE_TYPE_META[nt].labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "عنوان الخطوة" : "Step Title"}
                </label>
                <input
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder={
                    isAr
                      ? "مثال: قص قماش القطيفة حسب الباترون"
                      : "e.g. Cut outer velvet fabric according to pattern"
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "تفاصيل وتعليمات التشغيل" : "Work Instructions / Details"}
                </label>
                <textarea
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder={
                    isAr
                      ? "اشرح خطوات العمل والأدوات المطلوبة..."
                      : "Describe the process steps, tools, and tolerances..."
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "معيار الفحص والجودة (اختياري)" : "QC Inspection Criteria (Optional)"}
                </label>
                <input
                  value={formQc}
                  onChange={(e) => setFormQc(e.target.value)}
                  placeholder={
                    isAr
                      ? "مثال: التأكد من وزن الفوم ±15 جم وعدم وجود فراغات"
                      : "e.g. Verify net weight ±15g and zero air voids"
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "صورة توضيحية للخطوة (اختياري)" : "Reference Photo (Optional)"}
                </label>
                <div className="flex items-center gap-3">
                  {formPhotoPreview ? (
                    <img
                      src={formPhotoPreview}
                      alt="Preview"
                      className="w-20 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-16 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {formPhotoFile
                        ? formPhotoFile.name
                        : isAr
                        ? "اختيار صورة (JPG / PNG / WebP)"
                        : "Choose Photo (JPG / PNG / WebP)"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setFormPhotoFile(f);
                          setFormPhotoPreview(URL.createObjectURL(f));
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={saveStepMut.isPending}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {saveStepMut.isPending
                    ? isAr
                      ? "جارٍ الحفظ..."
                      : "Saving..."
                    : editingStep
                    ? isAr
                      ? "حفظ التعديلات"
                      : "Save Changes"
                    : isAr
                    ? "إضافة الخطوة"
                    : "Create Step"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photo Lightbox Zoom Modal */}
      {zoomPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4 no-print"
          onClick={() => setZoomPhoto(null)}
        >
          <div
            className="max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 truncate">{zoomPhoto.title}</span>
              <button
                type="button"
                onClick={() => setZoomPhoto(null)}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-950 flex items-center justify-center max-h-[80vh]">
              <img
                src={zoomPhoto.url}
                alt={zoomPhoto.title}
                className="max-h-[75vh] max-w-full object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
