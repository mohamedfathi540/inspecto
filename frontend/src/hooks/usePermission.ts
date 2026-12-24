import { useAuthStore } from "@/stores/authStore";

export function usePermission(permission: string): boolean {
  const user = useAuthStore((s) => s.user);
  if (!user) return false;
  if (user.role === "admin") return true;
  return (user.permissions || []).includes(permission);
}

export function useAnyPermission(permissions: string[]): boolean {
  const user = useAuthStore((s) => s.user);
  if (!user) return false;
  if (user.role === "admin") return true;
  const set = new Set(user.permissions || []);
  return permissions.some((p) => set.has(p));
}

export function useIsAdmin(): boolean {
  return useAuthStore((s) => s.user?.role === "admin");
}
