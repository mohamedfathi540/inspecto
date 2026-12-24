import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { useAuthStore } from "@/stores/authStore";

export function UnauthorizedPage() {
  const isAr = useAuthStore((s) => s.locale === "ar");

  return (
    <div className="max-w-lg mx-auto my-16 bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
        <ShieldAlert className="w-8 h-8" />
      </div>
      <h2 className="text-xl font-extrabold text-slate-900">
        {isAr ? "صلاحية غير كافية" : "Access Restricted"}
      </h2>
      <p className="text-sm text-slate-600 mt-2">
        {isAr
          ? "حسابك لا يملك الصلاحيات اللازمة لفتح هذه الصفحة. تواصل مع مدير النظام إذا كنت تحتاج الوصول."
          : "Your account does not have the required permission to access this module or page."}
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 mt-6 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{isAr ? "العودة إلى بوابة المصنع" : "Return to Factory Hub"}</span>
      </Link>
    </div>
  );
}
