import type { ReactNode } from "react";
import { useAuthStore } from "@/stores/authStore";

interface CanProps {
  permission?: string;
  anyOf?: string[];
  adminOnly?: boolean;
  fallback?: ReactNode;
  children: ReactNode;
}

export function Can({
  permission,
  anyOf,
  adminOnly = false,
  fallback = null,
  children,
}: CanProps) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <>{fallback}</>;

  if (adminOnly) {
    return user.role === "admin" ? <>{children}</> : <>{fallback}</>;
  }

  if (user.role === "admin") {
    return <>{children}</>;
  }

  const perms = new Set(user.permissions || []);
  if (permission && !perms.has(permission)) {
    return <>{fallback}</>;
  }
  if (anyOf && anyOf.length > 0 && !anyOf.some((p) => perms.has(p))) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
