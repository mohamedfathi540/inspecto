import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ClipboardCheck,
  ClipboardList,
  FlaskConical,
  Layers,
  PlusCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getActiveBatch, getHealth } from "@/api/foamLine";
import { listFactorySections } from "@/api/materials";
import { getCategories } from "@/api/specs";
import { Can } from "@/components/auth/Can";
import { useAuthStore } from "@/stores/authStore";

export function FactoryHubPage() {
  const user = useAuthStore((s) => s.user);
  const isAr = useAuthStore((s) => s.locale === "ar");
  const hasPerm = useAuthStore((s) => s.hasPermission);

  const { data: health } = useQuery({
    queryKey: ["health"],
    queryFn: getHealth,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["specs", "categories"],
    queryFn: getCategories,
    enabled: hasPerm("specs:view"),
  });

  const { data: sections = [] } = useQuery({
    queryKey: ["materials", "sections"],
    queryFn: listFactorySections,
    enabled: hasPerm("materials:view"),
  });

  const { data: activeBatch } = useQuery({
    queryKey: ["foam", "active-batch"],
    queryFn: getActiveBatch,
    enabled: hasPerm("materials:view") || hasPerm("workstation:view"),
  });

  const totalMaterials = sections.reduce((sum, s) => sum + s.materialsCount, 0);

  return (
    <div className="space-y-6">
      {/* Greeting Banner & Live KPIs */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 rounded-3xl p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-blue-200 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? "بوابة المصنع — Inspecto" : "Inspecto"}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {isAr ? `مرحباً، ${user?.full_name || ""}` : `Welcome back, ${user?.full_name || ""}`}
            </h1>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-xs rounded-2xl px-4 py-3 border border-white/10">
              <div className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">
                {isAr ? "الموديلات" : "Models"}
              </div>
              <div className="text-2xl font-extrabold mt-0.5">{health?.modelsCount ?? "—"}</div>
            </div>
            <div className="bg-white/10 backdrop-blur-xs rounded-2xl px-4 py-3 border border-white/10">
              <div className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">
                {isAr ? "أقسام الخامات" : "Sections"}
              </div>
              <div className="text-2xl font-extrabold mt-0.5">{sections.length || 4}</div>
            </div>
            <div className="bg-white/10 backdrop-blur-xs rounded-2xl px-4 py-3 border border-white/10">
              <div className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">
                {isAr ? "إجمالي الخامات" : "Materials"}
              </div>
              <div className="text-2xl font-extrabold mt-0.5">{totalMaterials || "—"}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Module Launcher Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 1. Foam Line QC & Barcode */}
        <Can anyOf={["workstation:view", "boxes:view", "lookup:view", "reports:view"]}>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-blue-300 transition p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FlaskConical className="w-6 h-6" />
                </div>
                {activeBatch ? (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                    {isAr ? `أمر نشط: ${activeBatch.productionNumber}` : `Active Batch: ${activeBatch.productionNumber}`}
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                    {isAr ? "خط الفوم" : "Foam Line"}
                  </span>
                )}
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 mt-4">
                {isAr ? "خط الفوم — الجودة والباركود" : "Foam Line QC & Barcode"}
              </h2>

              <div className="flex flex-wrap gap-2 mt-4">
                <Link
                  to="/foam-line"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-xs font-semibold text-slate-700 transition"
                >
                  {isAr ? "محطة الفحص" : "Workstation"}
                </Link>
                <Link
                  to="/foam-line/boxes"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-xs font-semibold text-slate-700 transition"
                >
                  {isAr ? "تعبئة الكراتين" : "Box Packing"}
                </Link>
                <Link
                  to="/foam-line/traceability"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-xs font-semibold text-slate-700 transition"
                >
                  {isAr ? "التتبع" : "Traceability"}
                </Link>
                <Link
                  to="/foam-line/batches"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-xs font-semibold text-slate-700 transition"
                >
                  {isAr ? "أوامر التشغيل" : "Batches"}
                </Link>
                <Link
                  to="/foam-line/control-sheet"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-xs font-semibold text-slate-700 transition"
                >
                  {isAr ? "لوحة الأوامر (A4)" : "Control Sheet (A4)"}
                </Link>
              </div>
            </div>

            <Link
              to="/foam-line"
              className="mt-6 inline-flex items-center justify-between w-full px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-sm font-bold transition"
            >
              <span>{isAr ? "فتح خط الفوم" : "Open Foam Line QC"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Can>

        {/* 2. Product Full Specifications */}
        <Can permission="specs:view">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-300 transition p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold">
                  ISO 13485
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 mt-4">
                {isAr ? "المواصفات الكاملة للمنتجات" : "Product Full Specifications"}
              </h2>

              <div className="flex flex-wrap gap-2 mt-4">
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    to={`/specs?category=${cat.slug}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-xs font-semibold text-slate-700 transition"
                  >
                    <span>{isAr ? cat.nameAr : cat.nameEn}</span>
                    <span className="px-1.5 py-0.2 rounded bg-white text-slate-600 text-[10px] font-bold">
                      {cat.modelsCount}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <Link
              to="/specs"
              className="mt-6 inline-flex items-center justify-between w-full px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-bold transition"
            >
              <span>{isAr ? "تصفح المواصفات" : "Open Product Specs"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Can>

        {/* 3. 4-Section Factory Materials Master */}
        <Can permission="materials:view">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-emerald-300 transition p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Layers className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  {isAr ? "متزامن مع خط الفوم" : "Live-Synced with Foam Line"}
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 mt-4">
                {isAr ? "دليل خامات المصنع (4 أقسام)" : "Factory Materials Master"}
              </h2>

              <div className="flex flex-wrap gap-2 mt-4">
                {sections.map((sec) => (
                  <Link
                    key={sec.slug}
                    to={`/materials?section=${sec.slug}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-xs font-semibold text-slate-700 transition"
                  >
                    <span>{isAr ? sec.nameAr || sec.nameEn : sec.nameEn}</span>
                    <span className="px-1.5 py-0.2 rounded bg-white text-slate-600 text-[10px] font-bold">
                      {sec.materialsCount}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <Link
              to="/materials"
              className="mt-6 inline-flex items-center justify-between w-full px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-sm font-bold transition"
            >
              <span>{isAr ? "إدارة الخامات" : "Open Materials Master"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Can>

        {/* 4. Incoming Material Inspection (IQC) */}
        <Can permission="iqc:view">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-teal-300 transition p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center">
                  <ClipboardCheck className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold">
                  IQC Forms &amp; Specs
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 mt-4">
                {isAr ? "فحص الخامات الواردة (IQC)" : "Incoming Material Inspection (IQC)"}
              </h2>

              <div className="flex flex-wrap gap-2 mt-4">
                <Link
                  to="/iqc?tab=specs"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-xs font-semibold text-slate-700 transition"
                >
                  {isAr ? "مواصفات القبول والرفض" : "Approve / Reject Specs"}
                </Link>
                <Link
                  to="/iqc?tab=inspect"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-xs font-semibold text-slate-700 transition"
                >
                  {isAr ? "فحص رسالة جديدة" : "Inspect Incoming Lot"}
                </Link>
                <Link
                  to="/iqc?tab=history"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-xs font-semibold text-slate-700 transition"
                >
                  {isAr ? "سجل الفحوصات والتصدير" : "Inspection Log & Export"}
                </Link>
              </div>
            </div>

            <Link
              to="/iqc"
              className="mt-6 inline-flex items-center justify-between w-full px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-teal-600 text-white text-sm font-bold transition"
            >
              <span>{isAr ? "فتح نظام فحص الوارد" : "Open Incoming Inspection"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Can>

        {/* 4. Admin & Governance */}
        <Can adminOnly>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-amber-300 transition p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
                  RBAC &amp; Audit
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 mt-4">
                {isAr ? "الإدارة وسجل النشاط" : "Admin & Governance"}
              </h2>

              <div className="flex flex-wrap gap-2 mt-4">
                <Link
                  to="/admin/users"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 hover:text-amber-700 text-xs font-semibold text-slate-700 transition"
                >
                  {isAr ? "المستخدمين" : "User Management"}
                </Link>
                <Link
                  to="/admin/audit-logs"
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 hover:text-amber-700 text-xs font-semibold text-slate-700 transition"
                >
                  {isAr ? "سجل النشاط" : "Activity Audit Log"}
                </Link>
              </div>
            </div>

            <Link
              to="/admin/users"
              className="mt-6 inline-flex items-center justify-between w-full px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-amber-600 text-white text-sm font-bold transition"
            >
              <span>{isAr ? "فتح لوحة الإدارة" : "Open Admin Console"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </Can>
      </div>

      {/* Extensibility Placeholder Slot (Admin Only) */}
      <Can adminOnly>
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-100/60 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-500 flex items-center justify-center">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                {isAr ? "جاهز لإضافة خطوط إنتاج جديدة" : "Ready for Additional Factory Lines"}
              </h3>
              <p className="text-xs text-slate-500">
                {isAr
                  ? "يمكن ربط خطوط جديدة مثل Sewing QC أو Shoes QC مباشرة في بوابة المصنع مع نفس نظام الصلاحيات."
                  : "Future modules (e.g., Sewing QC, Shoes QC, Maintenance) plug directly into this Hub with shared RBAC and Materials."}
              </p>
            </div>
          </div>
          <Link
            to="/materials"
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-xs font-bold text-slate-700 shrink-0"
          >
            {isAr ? "تهيئة أقسام الخامات" : "Configure Material Sections"}
          </Link>
        </div>
      </Can>
    </div>
  );
}
