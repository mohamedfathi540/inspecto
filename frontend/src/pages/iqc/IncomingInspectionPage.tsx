import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  FileSpreadsheet,
  History,
  Plus,
  Printer,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  createIQCInspection,
  deleteIQCInspection,
  downloadInspectionsLogXlsx,
  downloadMaterialChecklistXlsx,
  generateDefaultIQCTemplate,
  generateMissingIQCTemplates,
  getIQCTemplate,
  listIQCInspections,
  listIQCMaterials,
  saveIQCTemplate,
} from "@/api/iqc";
import { Can } from "@/components/auth/Can";
import {
  printBlankMaterialChecklist,
  printCompletedInspectionReport,
} from "@/lib/iqcPrintHelper";
import { useAuthStore } from "@/stores/authStore";
import type {
  IQCChecklistItem,
  IQCCheckStatus,
  IQCDecision,
  IQCInspectionItemResult,
  IQCInspectionRecord,
} from "@/types";

const SECTIONS = [
  { slug: "ALL", en: "All Sections", ar: "كل الأقسام" },
  { slug: "foam_injection", en: "Foam Injection", ar: "حقن الفوم" },
  { slug: "sewing_line", en: "Sewing Line", ar: "خط الحياكة" },
  { slug: "shoes_line", en: "Shoes Line", ar: "خط الأحذية" },
  { slug: "packaging_general", en: "Packaging & General", ar: "التعبئة والعامة" },
];

type TabKey = "specs" | "inspect" | "history";

export function IncomingInspectionPage() {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const hasPerm = useAuthStore((s) => s.hasPermission);
  const canManage = hasPerm("iqc:manage");
  const qc = useQueryClient();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get("tab") as TabKey) || "specs";
  const [activeTab, setActiveTab] = useState<TabKey>(
    ["specs", "inspect", "history"].includes(initialTab) ? initialTab : "specs"
  );

  // Filters
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedMaterialId, setSelectedMaterialId] = useState<number | null>(null);

  // Template editing state
  const [isEditing, setIsEditing] = useState(false);
  const [docCode, setDocCode] = useState("");
  const [revision, setRevision] = useState("1.0");
  const [approveSpecs, setApproveSpecs] = useState("");
  const [rejectSpecs, setRejectSpecs] = useState("");
  const [samplingPlan, setSamplingPlan] = useState("");
  const [toolsRequired, setToolsRequired] = useState("");
  const [storageConditions, setStorageConditions] = useState("");
  const [checklistItems, setChecklistItems] = useState<IQCChecklistItem[]>([]);

  // Live inspection form state
  const [inspSupplier, setInspSupplier] = useState("");
  const [inspLot, setInspLot] = useState("");
  const [inspPo, setInspPo] = useState("");
  const [inspReceivedQty, setInspReceivedQty] = useState<string>("");
  const [inspInspectedQty, setInspInspectedQty] = useState<string>("");
  const [inspUnit, setInspUnit] = useState("kg");
  const [inspDecision, setInspDecision] = useState<IQCDecision>("APPROVED");
  const [inspOverallNotes, setInspOverallNotes] = useState("");
  const [inspResults, setInspResults] = useState<IQCInspectionItemResult[]>([]);
  const [lastSavedRecord, setLastSavedRecord] = useState<IQCInspectionRecord | null>(null);

  // History filters & delete modal
  const [histDecision, setHistDecision] = useState("ALL");
  const [histSearch, setHistSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<IQCInspectionRecord | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  function notify(type: "ok" | "err", msg: string) {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  }

  function switchTab(tab: TabKey) {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  }

  // Queries
  const { data: materials = [], isLoading: loadingMats } = useQuery({
    queryKey: ["iqc", "materials", sectionFilter, search],
    queryFn: () =>
      listIQCMaterials({
        section: sectionFilter !== "ALL" ? sectionFilter : undefined,
        search: search.trim() || undefined,
      }),
  });

  // Auto-select first material when list loads
  useEffect(() => {
    if (selectedMaterialId === null && materials.length > 0) {
      setSelectedMaterialId(materials[0].materialId);
    }
  }, [materials, selectedMaterialId]);

  const { data: template, isLoading: loadingTpl } = useQuery({
    queryKey: ["iqc", "template", selectedMaterialId],
    queryFn: () => getIQCTemplate(selectedMaterialId!),
    enabled: selectedMaterialId !== null,
  });

  // Sync editor & live inspection form when template changes
  useEffect(() => {
    if (!template) return;
    setDocCode(template.docCode);
    setRevision(template.revision || "1.0");
    setApproveSpecs(template.approveSpecs || "");
    setRejectSpecs(template.rejectSpecs || "");
    setSamplingPlan(template.samplingPlan || "");
    setToolsRequired(template.toolsRequired || "");
    setStorageConditions(template.storageConditions || "");
    setChecklistItems(template.checklistItems || []);
    setIsEditing(false);

    // Prepare live inspection checklist rows
    setInspSupplier(template.supplier || "");
    setInspUnit(template.unit || "kg");
    setInspResults(
      (template.checklistItems || []).map((item) => ({
        itemId: item.id,
        titleEn: item.titleEn,
        titleAr: item.titleAr,
        howToCheck: item.howToCheck,
        approveCriteria: item.approveCriteria,
        rejectCriteria: item.rejectCriteria,
        testTool: item.testTool,
        status: "PASS",
        measuredValue: "",
        notes: "",
      }))
    );
  }, [template]);

  const { data: inspections = [], isLoading: loadingHist } = useQuery({
    queryKey: ["iqc", "inspections", sectionFilter, histDecision, histSearch],
    queryFn: () =>
      listIQCInspections({
        section: sectionFilter !== "ALL" ? sectionFilter : undefined,
        decision: histDecision !== "ALL" ? histDecision : undefined,
        search: histSearch.trim() || undefined,
      }),
  });

  // Mutations
  const saveTplMut = useMutation({
    mutationFn: () =>
      saveIQCTemplate(selectedMaterialId!, {
        docCode: docCode.trim() || undefined,
        revision: revision.trim() || "1.0",
        approveSpecs,
        rejectSpecs,
        samplingPlan,
        toolsRequired,
        storageConditions,
        checklistItems,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["iqc"] });
      setIsEditing(false);
      notify("ok", isAr ? "تم حفظ مواصفات وقائمة فحص الخامة بنجاح" : "Material IQC specs & checklist saved");
    },
    onError: (e: Error) => notify("err", e.message),
  });

  const genDefaultMut = useMutation({
    mutationFn: () => generateDefaultIQCTemplate(selectedMaterialId!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["iqc"] });
      notify("ok", isAr ? "تم توليد نموذج الفحص القياسي لهذه الخامة" : "Standard tailored checklist generated");
    },
    onError: (e: Error) => notify("err", e.message),
  });

  const genMissingMut = useMutation({
    mutationFn: () => generateMissingIQCTemplates(),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["iqc"] });
      notify(
        "ok",
        isAr
          ? `تم توليد ${res.created} نموذج فحص قياسي للخامات غير المُعدة`
          : `Generated ${res.created} tailored starter checklists for unconfigured materials`
      );
    },
    onError: (e: Error) => notify("err", e.message),
  });

  const createInspMut = useMutation({
    mutationFn: () =>
      createIQCInspection({
        materialId: selectedMaterialId!,
        supplier: inspSupplier.trim(),
        lotNumber: inspLot.trim(),
        poNumber: inspPo.trim(),
        receivedQty: Number(inspReceivedQty) || 0,
        unit: inspUnit.trim() || "kg",
        inspectedQty: Number(inspInspectedQty) || 0,
        decision: inspDecision,
        results: inspResults,
        overallNotes: inspOverallNotes.trim(),
      }),
    onSuccess: (rec) => {
      qc.invalidateQueries({ queryKey: ["iqc"] });
      setLastSavedRecord(rec);
      setInspLot("");
      setInspPo("");
      setInspReceivedQty("");
      setInspInspectedQty("");
      setInspOverallNotes("");
      notify(
        "ok",
        isAr ? `تم تسجيل الفحص ${rec.inspectionNumber}` : `Saved incoming inspection ${rec.inspectionNumber}`
      );
    },
    onError: (e: Error) => notify("err", e.message),
  });

  const deleteInspMut = useMutation({
    mutationFn: (id: number) => deleteIQCInspection(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["iqc"] });
      setDeleteTarget(null);
      notify("ok", isAr ? "تم حذف سجل الفحص" : "Inspection record deleted");
    },
    onError: (e: Error) => notify("err", e.message),
  });

  // KPIs
  const kpis = useMemo(() => {
    const configured = materials.filter((m) => m.hasTemplate).length;
    const totalInsp = materials.reduce((s, m) => s + m.totalInspections, 0);
    const approved = materials.reduce((s, m) => s + m.approvedCount, 0);
    const rejected = materials.reduce((s, m) => s + m.rejectedCount, 0);
    return { total: materials.length, configured, totalInsp, approved, rejected };
  }, [materials]);

  // Checklist editor helpers
  function addChecklistRow() {
    setChecklistItems((prev) => [
      ...prev,
      {
        id: `chk-${Date.now()}`,
        titleEn: "",
        titleAr: "",
        howToCheck: "",
        approveCriteria: "",
        rejectCriteria: "",
        testTool: "",
        required: true,
      },
    ]);
  }

  function updateChecklistRow(idx: number, patch: Partial<IQCChecklistItem>) {
    setChecklistItems((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  }

  function removeChecklistRow(idx: number) {
    setChecklistItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateInspResult(idx: number, patch: Partial<IQCInspectionItemResult>) {
    setInspResults((prev) => {
      const next = prev.map((r, i) => (i === idx ? { ...r, ...patch } : r));
      const anyFail = next.some((r) => r.status === "FAIL");
      if (anyFail && inspDecision === "APPROVED") {
        setInspDecision("REJECTED");
      }
      return next;
    });
  }

  function decisionBadge(dec?: string | null) {
    if (dec === "APPROVED") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
          <CheckCircle2 className="w-3 h-3" />
          {isAr ? "مقبول" : "APPROVED"}
        </span>
      );
    }
    if (dec === "REJECTED") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
          <XCircle className="w-3 h-3" />
          {isAr ? "مرفوض" : "REJECTED"}
        </span>
      );
    }
    if (dec === "CONDITIONAL") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
          <AlertTriangle className="w-3 h-3" />
          {isAr ? "مشروط" : "CONDITIONAL"}
        </span>
      );
    }
    return null;
  }

  return (
    <div className="space-y-5">
      {/* Toast Banner */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 ${
            toast.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <span>{toast.msg}</span>
          <button type="button" onClick={() => setToast(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header & KPI Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-600">
              <ClipboardCheck className="w-4 h-4" />
              <span>{isAr ? "نظام جودة الخامات الواردة (IQC)" : "Incoming Quality Control (IQC)"}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              {isAr
                ? "فحص الخامات الواردة — مواصفات القبول والرفض وقوائم الفحص"
                : "Incoming Material Inspection — Approve/Reject Specs & Checklists"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Can permission="iqc:manage">
              <button
                type="button"
                disabled={genMissingMut.isPending}
                onClick={() => genMissingMut.mutate()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {genMissingMut.isPending
                    ? isAr
                      ? "جاري التوليد..."
                      : "Generating..."
                    : isAr
                      ? "توليد النماذج القياسية لكل الخامات"
                      : "Generate Missing Standard Forms"}
                </span>
              </button>
            </Can>
            <button
              type="button"
              onClick={() =>
                downloadInspectionsLogXlsx({
                  section: sectionFilter !== "ALL" ? sectionFilter : undefined,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isAr ? "تصدير سجل الفحوصات (.xlsx)" : "Export Log (.xlsx)"}</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="text-[11px] font-bold uppercase text-slate-500">
              {isAr ? "الخامات المُعدة للفحص" : "Configured Checklists"}
            </div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">
              {kpis.configured} <span className="text-xs font-semibold text-slate-500">/ {kpis.total}</span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="text-[11px] font-bold uppercase text-slate-500">
              {isAr ? "إجمالي الفحوصات" : "Total Inspections"}
            </div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">{kpis.totalInsp}</div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <div className="text-[11px] font-bold uppercase text-emerald-700">
              {isAr ? "رسائل مقبولة" : "Approved Lots"}
            </div>
            <div className="text-xl font-extrabold text-emerald-800 mt-0.5">{kpis.approved}</div>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
            <div className="text-[11px] font-bold uppercase text-rose-700">
              {isAr ? "رسائل مرفوضة" : "Rejected Lots"}
            </div>
            <div className="text-xl font-extrabold text-rose-800 mt-0.5">{kpis.rejected}</div>
          </div>
        </div>

        {/* Navigation Tabs + Section Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mt-5 pt-4 border-t border-slate-200">
          <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 w-fit">
            <button
              type="button"
              onClick={() => switchTab("specs")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === "specs" ? "bg-slate-900 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>{isAr ? "مواصفات وقوائم الفحص" : "Material Specs & Checklists"}</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab("inspect")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === "inspect" ? "bg-slate-900 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isAr ? "فحص رسالة واردة" : "Inspect Incoming Lot"}</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab("history")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === "history" ? "bg-slate-900 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>{isAr ? "سجل الفحوصات" : "Inspection History"}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SECTIONS.map((s) => (
              <button
                key={s.slug}
                type="button"
                onClick={() => setSectionFilter(s.slug)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                  sectionFilter === s.slug
                    ? "bg-teal-600 text-white border-teal-600"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {isAr ? s.ar : s.en}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: MATERIAL SPECS & UNIQUE CHECKLIST FORM                          */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "specs" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Panel: Materials List */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col max-h-[780px]">
            <div className="p-3.5 border-b border-slate-200">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isAr ? "بحث بكود أو اسم الخامة..." : "Search material code, name, supplier..."}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium"
                />
              </div>
              <div className="text-[11px] text-slate-500 font-semibold mt-2">
                {loadingMats
                  ? isAr
                    ? "جاري التحميل..."
                    : "Loading..."
                  : isAr
                    ? `${materials.length} خامة متاحة`
                    : `${materials.length} materials`}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {materials.map((m) => {
                const active = m.materialId === selectedMaterialId;
                return (
                  <button
                    key={m.materialId}
                    type="button"
                    onClick={() => setSelectedMaterialId(m.materialId)}
                    className={`w-full text-start px-4 py-3 transition ${
                      active ? "bg-teal-50 border-s-4 border-teal-600" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold text-slate-900">{m.materialCode}</span>
                      {m.hasTemplate ? (
                        <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[10px] font-bold">
                          {m.checklistCount} {isAr ? "نقاط" : "checks"}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">
                          {isAr ? "غير مُعد" : "No form"}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-slate-700 mt-0.5 line-clamp-1" dir="auto">
                      {m.materialName}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-[10px] text-slate-500 truncate">
                        {m.subCategory || m.sectionSlug}
                      </span>
                      {decisionBadge(m.lastDecision)}
                    </div>
                  </button>
                );
              })}
              {!loadingMats && materials.length === 0 && (
                <div className="p-8 text-center text-xs text-slate-500">
                  {isAr ? "لا توجد خامات مطابقة للبحث" : "No materials match your filter"}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Selected Material Unique Checklist Form */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-5">
            {loadingTpl || !template ? (
              <div className="py-20 text-center text-sm text-slate-500">
                {isAr ? "اختر خامة من القائمة لعرض نموذج الفحص الخاص بها" : "Select a material to view its unique IQC form"}
              </div>
            ) : (
              <>
                {/* Form Header & Action Buttons */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-mono text-xs font-extrabold">
                        {template.materialCode}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 font-mono text-xs font-bold">
                        {template.docCode} · Rev {template.revision}
                      </span>
                      {template.subCategory && (
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold">
                          {template.subCategory}
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-extrabold text-slate-900 mt-2" dir="auto">
                      {template.materialName}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canManage && (
                      <button
                        type="button"
                        disabled={genDefaultMut.isPending}
                        onClick={() => genDefaultMut.mutate()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition"
                        title={isAr ? "توليد مواصفات وقائمة فحص قياسية لهذه الخامة" : "Auto-generate tailored starter specs & checklist"}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isAr ? "توليد نموذج قياسي" : "Auto-Generate"}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => printBlankMaterialChecklist(template, isAr)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
                    >
                      <Printer className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isAr ? "طباعة النموذج (A4)" : "Print Form (A4)"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadMaterialChecklistXlsx(template.materialId, template.docCode)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isAr ? "تصدير Excel" : "Export .xlsx"}</span>
                    </button>

                    {canManage && !isEditing && (
                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{isAr ? "تعديل" : "Edit"}</span>
                      </button>
                    )}

                    {canManage && isEditing && (
                      <>
                        <button
                          type="button"
                          onClick={() => setIsEditing(false)}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                        >
                          {isAr ? "إلغاء" : "Cancel"}
                        </button>
                        <button
                          type="button"
                          disabled={saveTplMut.isPending}
                          onClick={() => saveTplMut.mutate()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{isAr ? "حفظ التعديلات" : "Save Form"}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Metadata Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <label className="block text-[11px] font-bold uppercase text-slate-500">
                      {isAr ? "كود النموذج / الإصدار" : "Doc Code / Revision"}
                    </label>
                    {isEditing ? (
                      <div className="flex gap-2 mt-1">
                        <input
                          value={docCode}
                          onChange={(e) => setDocCode(e.target.value)}
                          className="w-2/3 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold"
                        />
                        <input
                          value={revision}
                          onChange={(e) => setRevision(e.target.value)}
                          className="w-1/3 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold"
                        />
                      </div>
                    ) : (
                      <div className="text-xs font-extrabold text-slate-900 mt-1 font-mono">
                        {template.docCode} (Rev {template.revision})
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <label className="block text-[11px] font-bold uppercase text-slate-500">
                      {isAr ? "خطة أخذ العينات" : "Sampling Plan"}
                    </label>
                    {isEditing ? (
                      <input
                        value={samplingPlan}
                        onChange={(e) => setSamplingPlan(e.target.value)}
                        className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        placeholder="e.g. AQL 2.5 / 10% of rolls"
                      />
                    ) : (
                      <div className="text-xs font-semibold text-slate-800 mt-1" dir="auto">
                        {template.samplingPlan || "—"}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <label className="block text-[11px] font-bold uppercase text-slate-500">
                      {isAr ? "أدوات الفحص المطلوبة" : "Tools Required"}
                    </label>
                    {isEditing ? (
                      <input
                        value={toolsRequired}
                        onChange={(e) => setToolsRequired(e.target.value)}
                        className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        placeholder="Caliper, GSM Cutter, Scale..."
                      />
                    ) : (
                      <div className="text-xs font-semibold text-slate-800 mt-1" dir="auto">
                        {template.toolsRequired || "—"}
                      </div>
                    )}
                  </div>
                </div>

                {/* Specs to Approve vs Specs to Reject */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-xs uppercase tracking-wide mb-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>{isAr ? "مواصفات القبول (Specs to Approve)" : "Specs to Approve (Acceptance Criteria)"}</span>
                    </div>
                    {isEditing ? (
                      <textarea
                        rows={5}
                        value={approveSpecs}
                        onChange={(e) => setApproveSpecs(e.target.value)}
                        className="w-full rounded-xl border border-emerald-300 bg-white p-2.5 text-xs leading-relaxed"
                        placeholder={isAr ? "اكتب شروط قبول الخامة..." : "Enter clear acceptance specifications..."}
                      />
                    ) : (
                      <div className="text-xs text-emerald-950 whitespace-pre-line leading-relaxed" dir="auto">
                        {template.approveSpecs || (isAr ? "لم يتم تحديد مواصفات القبول بعد." : "Not configured yet. Click Auto-Generate or Edit.")}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                    <div className="flex items-center gap-2 text-rose-800 font-extrabold text-xs uppercase tracking-wide mb-2">
                      <XCircle className="w-4 h-4 text-rose-600" />
                      <span>{isAr ? "مواصفات الرفض (Specs to Reject)" : "Specs to Reject (Rejection Criteria)"}</span>
                    </div>
                    {isEditing ? (
                      <textarea
                        rows={5}
                        value={rejectSpecs}
                        onChange={(e) => setRejectSpecs(e.target.value)}
                        className="w-full rounded-xl border border-rose-300 bg-white p-2.5 text-xs leading-relaxed"
                        placeholder={isAr ? "اكتب أسباب وشروط رفض الخامة..." : "Enter clear rejection conditions..."}
                      />
                    ) : (
                      <div className="text-xs text-rose-950 whitespace-pre-line leading-relaxed" dir="auto">
                        {template.rejectSpecs || (isAr ? "لم يتم تحديد مواصفات الرفض بعد." : "Not configured yet. Click Auto-Generate or Edit.")}
                      </div>
                    )}
                  </div>
                </div>

                {/* Unique Step-by-Step Checklist ("How to Check") */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {isAr
                        ? `قائمة الفحص التفصيلية — كيف تفحص هذه الخامة (${checklistItems.length})`
                        : `Unique Inspection Checklist — How To Check (${checklistItems.length})`}
                    </h3>
                    <div className="flex items-center gap-2">
                      {isEditing && (
                        <button
                          type="button"
                          onClick={addChecklistRow}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isAr ? "إضافة نقطة فحص" : "Add Check Point"}</span>
                        </button>
                      )}
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => switchTab("inspect")}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isAr ? "ابدأ فحص رسالة لهذه الخامة" : "Inspect Incoming Lot →"}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {checklistItems.length === 0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center">
                      <p className="text-xs text-slate-500 font-semibold">
                        {isAr
                          ? "لا توجد نقاط فحص لهذه الخامة بعد. اضغط «توليد نموذج قياسي» لإنشاء قائمة فحص مخصصة تلقائياً."
                          : "No checklist steps yet. Click 'Auto-Generate' to create a tailored step-by-step checklist for this material."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {checklistItems.map((item, idx) => (
                        <div
                          key={item.id || idx}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                        >
                          {isEditing ? (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-extrabold text-teal-700">#{idx + 1}</span>
                                <button
                                  type="button"
                                  onClick={() => removeChecklistRow(idx)}
                                  className="p-1 rounded-lg text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <input
                                  value={item.titleEn}
                                  onChange={(e) => updateChecklistRow(idx, { titleEn: e.target.value })}
                                  placeholder="Check Point (English)"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold"
                                />
                                <input
                                  value={item.titleAr}
                                  onChange={(e) => updateChecklistRow(idx, { titleAr: e.target.value })}
                                  placeholder="نقطة الفحص (عربي)"
                                  dir="rtl"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold"
                                />
                                <input
                                  value={item.testTool}
                                  onChange={(e) => updateChecklistRow(idx, { testTool: e.target.value })}
                                  placeholder="Tool / Gauge"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                                />
                              </div>
                              <textarea
                                rows={2}
                                value={item.howToCheck}
                                onChange={(e) => updateChecklistRow(idx, { howToCheck: e.target.value })}
                                placeholder="How to check (step-by-step inspection method)..."
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                              />
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <input
                                  value={item.approveCriteria}
                                  onChange={(e) => updateChecklistRow(idx, { approveCriteria: e.target.value })}
                                  placeholder="Approve Criteria (Pass)"
                                  className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs"
                                />
                                <input
                                  value={item.rejectCriteria}
                                  onChange={(e) => updateChecklistRow(idx, { rejectCriteria: e.target.value })}
                                  placeholder="Reject Criteria (Fail)"
                                  className="px-2.5 py-1.5 rounded-lg border border-rose-300 bg-white text-xs"
                                />
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                                    {idx + 1}
                                  </span>
                                  <div>
                                    <div className="text-xs font-extrabold text-slate-900" dir="rtl">
                                      {item.titleAr || item.titleEn}
                                    </div>
                                    {item.titleAr && item.titleEn && (
                                      <div className="text-[11px] font-semibold text-slate-500" dir="ltr">
                                        {item.titleEn}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                {item.testTool && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
                                    {item.testTool}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-700 bg-white rounded-lg border border-slate-200 p-2.5" dir="rtl">
                                <span className="font-extrabold text-slate-900">طريقة الفحص: </span>
                                {item.howToCheck || "—"}
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]" dir="rtl">
                                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-emerald-900">
                                  <span className="font-extrabold">معيار القبول: </span>
                                  {item.approveCriteria || "—"}
                                </div>
                                <div className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-rose-900">
                                  <span className="font-extrabold">معيار الرفض: </span>
                                  {item.rejectCriteria || "—"}
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Storage Conditions */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <label className="block text-[11px] font-bold uppercase text-slate-500">
                    {isAr ? "شروط التخزين بعد القبول" : "Storage Conditions"}
                  </label>
                  {isEditing ? (
                    <input
                      value={storageConditions}
                      onChange={(e) => setStorageConditions(e.target.value)}
                      className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  ) : (
                    <div className="text-xs font-semibold text-slate-700 mt-1" dir="auto">
                      {template.storageConditions || "—"}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: LIVE INCOMING LOT INSPECTION FORM                               */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "inspect" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-5">
          {lastSavedRecord && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-bold text-emerald-900">
                {isAr
                  ? `تم حفظ تقرير الفحص ${lastSavedRecord.inspectionNumber} (${lastSavedRecord.materialCode}) بنجاح.`
                  : `Saved inspection report ${lastSavedRecord.inspectionNumber} (${lastSavedRecord.materialCode}).`}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printCompletedInspectionReport(lastSavedRecord, isAr)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isAr ? "طباعة التقرير" : "Print Report"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLastSavedRecord(null)}
                  className="p-1 text-emerald-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Material Selector & Shipment Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAr ? "الخامة الواردة *" : "Incoming Material *"}
              </label>
              <select
                value={selectedMaterialId ?? ""}
                onChange={(e) => setSelectedMaterialId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
              >
                {materials.map((m) => (
                  <option key={m.materialId} value={m.materialId}>
                    {m.materialCode} — {m.materialName} ({m.subCategory || m.sectionSlug})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAr ? "المورد" : "Supplier"}
              </label>
              <input
                value={inspSupplier}
                onChange={(e) => setInspSupplier(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                placeholder={isAr ? "اسم المورد" : "Supplier name"}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAr ? "رقم التشغيلة / اللوط *" : "Lot / Batch # *"}
              </label>
              <input
                value={inspLot}
                onChange={(e) => setInspLot(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold"
                placeholder="e.g. LOT-2026-12-01"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isAr ? "رقم أمر الشراء / الفاتورة" : "PO / Invoice #"}
              </label>
              <input
                value={inspPo}
                onChange={(e) => setInspPo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                placeholder="PO-..."
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "الكمية الواردة" : "Received"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={inspReceivedQty}
                  onChange={(e) => setInspReceivedQty(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "المفحوصة" : "Inspected"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={inspInspectedQty}
                  onChange={(e) => setInspInspectedQty(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isAr ? "الوحدة" : "Unit"}
                </label>
                <input
                  value={inspUnit}
                  onChange={(e) => setInspUnit(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Quick Reference: Approve vs Reject Specs */}
          {template && (template.approveSpecs || template.rejectSpecs) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950 whitespace-pre-line">
                <div className="font-extrabold text-emerald-800 mb-1">
                  {isAr ? "✓ مواصفات القبول" : "✓ Specs to Approve"}
                </div>
                {template.approveSpecs || "—"}
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-950 whitespace-pre-line">
                <div className="font-extrabold text-rose-800 mb-1">
                  {isAr ? "✕ مواصفات الرفض" : "✕ Specs to Reject"}
                </div>
                {template.rejectSpecs || "—"}
              </div>
            </div>
          )}

          {/* Checklist Execution */}
          {inspResults.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-bold text-amber-900">
                {isAr
                  ? "هذه الخامة ليس لها قائمة فحص بعد. يمكنك توليد نموذج قياسي فوراً."
                  : "This material has no checklist yet. Generate its tailored standard checklist first."}
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={() => genDefaultMut.mutate()}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0"
                >
                  {isAr ? "توليد قائمة الفحص" : "Generate Checklist"}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {inspResults.map((row, idx) => (
                <div
                  key={row.itemId || idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <div dir="rtl">
                      <div className="text-xs font-extrabold text-slate-900">
                        {idx + 1}. {row.titleAr || row.titleEn}
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">{row.howToCheck}</div>
                    </div>
                    <div className="inline-flex items-center gap-1 shrink-0">
                      {(["PASS", "FAIL", "NA"] as IQCCheckStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateInspResult(idx, { status: st })}
                          className={`px-3 py-1 rounded-lg text-xs font-extrabold border transition ${
                            row.status === st
                              ? st === "PASS"
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : st === "FAIL"
                                  ? "bg-rose-600 text-white border-rose-600"
                                  : "bg-slate-700 text-white border-slate-700"
                              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {st === "PASS" ? "مقبول" : st === "FAIL" ? "مرفوض" : "لا ينطبق"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={row.measuredValue}
                      onChange={(e) => updateInspResult(idx, { measuredValue: e.target.value })}
                      placeholder={isAr ? "القيمة المقاسة (اختياري)..." : "Measured value (e.g. 240 GSM, 152 cm)..."}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      value={row.notes}
                      onChange={(e) => updateInspResult(idx, { notes: e.target.value })}
                      placeholder={isAr ? "ملاحظات نقطة الفحص..." : "Notes for this check point..."}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Final Decision & Save */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-slate-800">
                  {isAr ? "القرار النهائي:" : "Final Lot Decision:"}
                </span>
                {(["APPROVED", "CONDITIONAL", "REJECTED"] as IQCDecision[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setInspDecision(d)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition ${
                      inspDecision === d
                        ? d === "APPROVED"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : d === "REJECTED"
                            ? "bg-rose-600 text-white border-rose-600"
                            : "bg-amber-500 text-white border-amber-500"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {d === "APPROVED"
                      ? isAr
                        ? "مقبول (APPROVED)"
                        : "APPROVED"
                      : d === "REJECTED"
                        ? isAr
                          ? "مرفوض (REJECTED)"
                          : "REJECTED"
                        : isAr
                          ? "قبول مشروط (CONDITIONAL)"
                          : "CONDITIONAL"}
                  </button>
                ))}
              </div>

              <Can permission="iqc:manage">
                <button
                  type="button"
                  disabled={!selectedMaterialId || !inspLot.trim() || createInspMut.isPending}
                  onClick={() => createInspMut.mutate()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-600 disabled:opacity-50 text-white text-xs font-extrabold transition"
                >
                  <Save className="w-4 h-4" />
                  <span>{isAr ? "حفظ تقرير الفحص" : "Save Inspection Record"}</span>
                </button>
              </Can>
            </div>

            <textarea
              rows={2}
              value={inspOverallNotes}
              onChange={(e) => setInspOverallNotes(e.target.value)}
              placeholder={isAr ? "ملاحظات عامة / سبب الرفض أو القبول المشروط..." : "Overall notes / corrective action or quarantine reason..."}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: INSPECTION HISTORY & EXPORT                                     */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "history" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={histSearch}
                onChange={(e) => setHistSearch(e.target.value)}
                placeholder={isAr ? "بحث برقم الفحص، اللوط، المورد، أو الخامة..." : "Search inspection #, lot #, supplier, material..."}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {["ALL", "APPROVED", "CONDITIONAL", "REJECTED"].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setHistDecision(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                    histDecision === d
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-extrabold text-start">{isAr ? "رقم الفحص" : "Inspection #"}</th>
                  <th className="px-4 py-3 font-extrabold text-start">{isAr ? "التاريخ" : "Date"}</th>
                  <th className="px-4 py-3 font-extrabold text-start">{isAr ? "الخامة" : "Material"}</th>
                  <th className="px-4 py-3 font-extrabold text-start">{isAr ? "المورد / اللوط" : "Supplier / Lot #"}</th>
                  <th className="px-4 py-3 font-extrabold text-start">{isAr ? "الكمية" : "Qty"}</th>
                  <th className="px-4 py-3 font-extrabold text-start">{isAr ? "القرار" : "Decision"}</th>
                  <th className="px-4 py-3 font-extrabold text-start">{isAr ? "المفتش" : "Inspector"}</th>
                  <th className="px-4 py-3 font-extrabold text-end">{isAr ? "إجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inspections.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono font-extrabold text-slate-900">{rec.inspectionNumber}</td>
                    <td className="px-4 py-3 text-slate-600">{(rec.inspectedAt || "").slice(0, 10)}</td>
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold text-slate-900">{rec.materialCode}</div>
                      <div className="text-[11px] text-slate-500 max-w-[220px] truncate" dir="auto">
                        {rec.materialName}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{rec.supplier || "—"}</div>
                      <div className="font-mono text-[11px] text-slate-500">Lot: {rec.lotNumber}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">
                      {rec.receivedQty} {rec.unit}
                    </td>
                    <td className="px-4 py-3">{decisionBadge(rec.decision)}</td>
                    <td className="px-4 py-3 text-slate-600">{rec.inspector}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => printCompletedInspectionReport(rec, isAr)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold"
                          title={isAr ? "طباعة التقرير" : "Print Report"}
                        >
                          <Printer className="w-3.5 h-3.5 text-blue-600" />
                          <span>{isAr ? "طباعة" : "Print"}</span>
                        </button>
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rec)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            title={isAr ? "حذف" : "Delete"}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!loadingHist && inspections.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                      {isAr ? "لا توجد فحوصات مسجلة بعد." : "No incoming inspections recorded yet."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inline Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">
              {isAr ? "تأكيد حذف سجل الفحص" : "Confirm Delete Inspection"}
            </h3>
            <p className="text-xs text-slate-600">
              {isAr
                ? `هل تريد حذف تقرير الفحص ${deleteTarget.inspectionNumber} (${deleteTarget.materialCode})؟`
                : `Delete inspection record ${deleteTarget.inspectionNumber} (${deleteTarget.materialCode})?`}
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
                disabled={deleteInspMut.isPending}
                onClick={() => deleteInspMut.mutate(deleteTarget.id)}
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
