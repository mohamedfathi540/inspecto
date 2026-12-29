import { useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ClipboardCheck,
  ClipboardList,
  Download,
  FlaskConical,
  Globe,
  KeyRound,
  LayoutGrid,
  Layers,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { exportBackupJson, importBackupJson } from "@/api/foamLine";
import { Can } from "@/components/auth/Can";
import { queryClient } from "@/lib/queryClient";
import { useAuthStore } from "@/stores/authStore";

const FOAM_PERMS = [
  "workstation:view",
  "boxes:view",
  "lookup:view",
  "reports:view",
  "materials:view",
  "control_sheet:view",
];

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const locale = useAuthStore((s) => s.locale);
  const theme = useAuthStore((s) => s.theme);
  const soundEnabled = useAuthStore((s) => s.soundEnabled);
  const setLocale = useAuthStore((s) => s.setLocale);
  const toggleTheme = useAuthStore((s) => s.toggleTheme);
  const toggleSound = useAuthStore((s) => s.toggleSound);
  const logout = useAuthStore((s) => s.logout);
  const isAr = locale === "ar";

  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState("");

  function handleLogout() {
    logout();
    queryClient.clear();
    navigate("/login", { replace: true });
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwdError("");
    setPwdSuccess("");
    try {
      await apiClient.post("/v1/auth/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPwdSuccess(isAr ? "تم تحديث كلمة المرور بنجاح" : "Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setTimeout(() => setPwdOpen(false), 1200);
    } catch (err) {
      setPwdError(err instanceof Error ? err.message : "Failed to update password");
    }
  }

  async function handleImportBackup(file: File) {
    setPwdError("");
    setPwdSuccess("");
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await importBackupJson(parsed);
      queryClient.invalidateQueries();
      setPwdSuccess(isAr ? "تم استعادة النسخة الاحتياطية بنجاح" : "Backup restored successfully");
    } catch (err) {
      setPwdError(err instanceof Error ? err.message : "Failed to import backup JSON");
    }
  }

  const navPillClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
      isActive
        ? "bg-slate-900 text-white shadow-sm"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  const inFoam = location.pathname.startsWith("/foam-line");
  const inAdmin = location.pathname.startsWith("/admin");

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 no-print">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand -> returns to Factory Hub (/) */}
          <div className="flex items-center gap-4 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
              <img
                src="/favicon.svg"
                alt="Inspecto"
                className="w-9 h-9 rounded-xl shadow-sm shrink-0"
              />
              <span className="font-extrabold text-lg tracking-tight text-slate-900 leading-none">
                Inspecto
              </span>
            </Link>

            {/* Module Switcher */}
            <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/80">
              <NavLink to="/" end className={navPillClass}>
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{isAr ? "بوابة المصنع" : "Hub"}</span>
              </NavLink>

              <Can anyOf={FOAM_PERMS}>
                <NavLink to="/foam-line" className={navPillClass}>
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>{isAr ? "خط الفوم QC" : "Foam Line QC"}</span>
                </NavLink>
              </Can>

              <Can permission="specs:view">
                <NavLink to="/specs" className={navPillClass}>
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>{isAr ? "مواصفات المنتجات" : "Product Specs"}</span>
                </NavLink>
              </Can>

              <Can permission="materials:view">
                <NavLink to="/materials" className={navPillClass}>
                  <Layers className="w-3.5 h-3.5" />
                  <span>{isAr ? "خامات المصنع" : "Materials Master"}</span>
                </NavLink>
              </Can>

              <Can permission="iqc:view">
                <NavLink to="/iqc" className={navPillClass}>
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>{isAr ? "فحص الخامات الواردة" : "Incoming QC"}</span>
                </NavLink>
              </Can>

              <Can adminOnly>
                <NavLink to="/admin/users" className={navPillClass}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{isAr ? "الإدارة" : "Admin"}</span>
                </NavLink>
              </Can>
            </nav>
          </div>

          {/* Right Controls: Unified Preferences Pill (Language | Beep | Dark Mode) + Account + Logout */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center h-9 p-0.5 rounded-xl border border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => setLocale(isAr ? "en" : "ar")}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg hover:bg-slate-100 text-xs font-bold text-slate-700 transition"
                title="Switch Language / تغيير اللغة"
              >
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                <span>{isAr ? "EN" : "العربية"}</span>
              </button>

              <span className="h-4 w-px bg-slate-200" />

              <button
                type="button"
                onClick={toggleSound}
                className="h-8 w-8 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center transition"
                title={soundEnabled ? "Scanner Beep: ON" : "Scanner Beep: OFF"}
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
              </button>

              <span className="h-4 w-px bg-slate-200" />

              <button
                type="button"
                onClick={toggleTheme}
                className="h-8 w-8 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center transition"
                title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              >
                {theme === "dark" ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-600" />
                )}
              </button>
            </div>

            {user && (
              <div className="hidden sm:flex items-center gap-2 px-3 h-9 rounded-xl border border-slate-200 bg-white">
                <span className="text-xs font-bold text-slate-800 max-w-[140px] truncate">
                  {user.full_name}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold uppercase">
                  {user.role}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPwdError("");
                    setPwdSuccess("");
                    setPwdOpen(true);
                  }}
                  title={isAr ? "الحساب وكلمة المرور والنسخ الاحتياطي" : "Account, Password & Backup"}
                  className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isAr ? "خروج" : "Sign Out"}</span>
            </button>
          </div>
        </div>

        {/* Contextual Secondary Sub-Navigation */}
        {inFoam && (
          <div className="border-t border-slate-200 bg-slate-50/90">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto">
              <NavLink to="/foam-line" end className={navPillClass}>
                {isAr ? "محطة الطباعة والفحص" : "Workstation & 1-Scan"}
              </NavLink>
              <Can permission="boxes:view">
                <NavLink to="/foam-line/boxes" className={navPillClass}>
                  {isAr ? "تعبئة الكراتين" : "Box Packing"}
                </NavLink>
              </Can>
              <Can permission="lookup:view">
                <NavLink to="/foam-line/traceability" className={navPillClass}>
                  {isAr ? "تتبع الباركود" : "Traceability"}
                </NavLink>
              </Can>
              <Can permission="materials:view">
                <NavLink to="/foam-line/batches" className={navPillClass}>
                  {isAr ? "أوامر التشغيل" : "Production Batches"}
                </NavLink>
              </Can>
              <Can permission="reports:view">
                <NavLink to="/foam-line/reports" className={navPillClass}>
                  {isAr ? "التقارير اليومية" : "Reports & Archive"}
                </NavLink>
              </Can>
              <Can permission="control_sheet:view">
                <NavLink to="/foam-line/control-sheet" className={navPillClass}>
                  {isAr ? "لوحة الأوامر (A4)" : "Control Sheet (A4)"}
                </NavLink>
              </Can>
            </div>
          </div>
        )}

        {inAdmin && (
          <div className="border-t border-slate-200 bg-slate-50/90">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2 flex items-center gap-2">
              <NavLink to="/admin/users" className={navPillClass}>
                {isAr ? "المستخدمين والصلاحيات" : "Users & RBAC"}
              </NavLink>
              <NavLink to="/admin/audit-logs" className={navPillClass}>
                {isAr ? "سجل النشاط" : "Activity Audit Log"}
              </NavLink>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6">
        <Outlet />
      </main>

      {/* Account, Change Password & Backup Modal */}
      {pwdOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                {isAr ? "إعدادات الحساب والنسخ الاحتياطي" : "Account, Password & Backup"}
              </h3>
              <button
                type="button"
                onClick={() => setPwdOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="p-5 space-y-4">
              {pwdError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {pwdError}
                </div>
              )}
              {pwdSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                  {pwdSuccess}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isAr ? "كلمة المرور الحالية" : "Current Password"}
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isAr ? "كلمة المرور الجديدة (8 أحرف على الأقل)" : "New Password (min 8 chars)"}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  {isAr ? "تحديث كلمة المرور" : "Update Password"}
                </button>
              </div>

              <Can permission="backup:manage">
                <div className="pt-4 border-t border-slate-200 space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    {isAr ? "النسخ الاحتياطي (JSON)" : "Database Backup & Restore"}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => exportBackupJson()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isAr ? "تصدير JSON" : "Export Backup JSON"}</span>
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isAr ? "استيراد JSON" : "Restore Backup JSON"}</span>
                      <input
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleImportBackup(f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>
              </Can>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
