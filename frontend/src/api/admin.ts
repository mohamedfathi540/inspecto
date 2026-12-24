import { apiClient } from "./client";
import type { AuditLogItem, AuthUser, UserRole } from "@/types";

export interface PermissionCatalogItem {
  key: string;
  label: string;
  group: string;
  description: string;
}

export async function listUsers(): Promise<AuthUser[]> {
  const res = await apiClient.get<AuthUser[]>("/v1/admin/users");
  return res.data;
}

export async function getPermissionCatalog(): Promise<{
  permissions: PermissionCatalogItem[];
  role_presets: Record<string, string[]>;
}> {
  const res = await apiClient.get("/v1/admin/users/permissions-catalog");
  return res.data;
}

export async function createUser(payload: {
  username: string;
  full_name: string;
  password: string;
  role: UserRole;
  permissions?: string[];
  is_active?: boolean;
}): Promise<AuthUser> {
  const res = await apiClient.post<AuthUser>("/v1/admin/users", payload);
  return res.data;
}

export async function updateUser(
  userId: number,
  payload: {
    full_name?: string;
    role?: UserRole;
    permissions?: string[];
    is_active?: boolean;
  }
): Promise<AuthUser> {
  const res = await apiClient.put<AuthUser>(`/v1/admin/users/${userId}`, payload);
  return res.data;
}

export async function resetUserPassword(userId: number, new_password: string): Promise<void> {
  await apiClient.post(`/v1/admin/users/${userId}/reset-password`, { new_password });
}

export async function deleteUser(userId: number): Promise<void> {
  await apiClient.delete(`/v1/admin/users/${userId}`);
}

export async function listAuditLogs(params?: {
  action?: string;
  actor_username?: string;
  entity_type?: string;
  limit?: number;
  offset?: number;
}): Promise<{ total: number; items: AuditLogItem[] }> {
  const res = await apiClient.get<{ total: number; items: AuditLogItem[] }>("/v1/admin/audit-logs", {
    params,
  });
  return res.data;
}

export async function exportAuditLogsCsv(params?: {
  action?: string;
  actor_username?: string;
  entity_type?: string;
}): Promise<void> {
  const res = await apiClient.get("/v1/admin/audit-logs/export", {
    params,
    responseType: "blob",
  });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = `inspecto_audit_logs_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
