import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";

interface PermissionRouteProps {
  permission?: string;
  anyOf?: string[];
  adminOnly?: boolean;
  children: ReactNode;
}

export function PermissionRoute({
  permission,
  anyOf,
  adminOnly = false,
  children,
}: PermissionRouteProps) {
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly) {
    return user.role === "admin" ? <>{children}</> : <Navigate to="/unauthorized" replace />;
  }

  if (user.role === "admin") {
    return <>{children}</>;
  }

  const owned = new Set(user.permissions || []);
  if (permission && !owned.has(permission)) {
    return <Navigate to="/unauthorized" replace />;
  }
  if (anyOf && anyOf.length > 0 && !anyOf.some((p) => owned.has(p))) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
