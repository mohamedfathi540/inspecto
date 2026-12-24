import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Shield, Trash2, X } from "lucide-react";
import { createUser, deleteUser, getPermissionCatalog, listUsers, updateUser } from "@/api/admin";
import type { AuthUser, UserRole } from "@/types";

const ROLES: UserRole[] = ["admin", "supervisor", "operator", "warehouse", "viewer"];

export function AdminUsersPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AuthUser | null>(null);

  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("operator");
  const [perms, setPerms] = useState<string[]>([]);
  const [error, setError] = useState("");

  const { data: users = [] } = useQuery({ queryKey: ["admin", "users"], queryFn: listUsers });
  const { data: catalog } = useQuery({
    queryKey: ["admin", "perm-catalog"],
    queryFn: getPermissionCatalog,
  });

  const saveMut = useMutation({
    mutationFn: () => {
      if (editing) {
        return updateUser(editing.user_id, {
          full_name: fullName.trim(),
          role,
          permissions: perms,
        });
      }
      return createUser({
        username: username.trim().toLowerCase(),
        full_name: fullName.trim(),
        password,
        role,
        permissions: perms.length > 0 ? perms : undefined,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      setModalOpen(false);
    },
    onError: (err) => setError(err instanceof Error ? err.message : "Failed to save user"),
  });

  const delMut = useMutation({
    mutationFn: (id: number) => deleteUser(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });

  function openCreate() {
    setEditing(null);
    setUsername("");
    setFullName("");
    setPassword("");
    setRole("operator");
    setPerms(catalog?.role_presets?.operator || []);
    setError("");
    setModalOpen(true);
  }

  function openEdit(u: AuthUser) {
    setEditing(u);
    setUsername(u.username);
    setFullName(u.full_name);
    setPassword("");
    setRole(u.role);
    setPerms(u.permissions || []);
    setError("");
    setModalOpen(true);
  }

  function handleRoleChange(nextRole: UserRole) {
    setRole(nextRole);
    if (catalog?.role_presets?.[nextRole]) {
      setPerms(catalog.role_presets[nextRole]);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    saveMut.mutate();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">User Management &amp; RBAC</h1>
          <p className="text-sm text-slate-600">
            Assign roles and granular permissions across Foam Line, Product Specs, Materials, and Admin.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          <span>Add User</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-start">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-bold">
            <tr>
              <th className="px-4 py-3 text-start">Username</th>
              <th className="px-4 py-3 text-start">Full Name</th>
              <th className="px-4 py-3 text-start">Role</th>
              <th className="px-4 py-3 text-start">Permissions</th>
              <th className="px-4 py-3 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.user_id}>
                <td className="px-4 py-3 font-bold text-slate-900">{u.username}</td>
                <td className="px-4 py-3">{u.full_name}</td>
                <td className="px-4 py-3">
                  <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold uppercase">
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {u.role === "admin" ? "All permissions" : `${u.permissions.length} granted`}
                </td>
                <td className="px-4 py-3 text-end space-x-2">
                  <button
                    type="button"
                    onClick={() => openEdit(u)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-bold"
                  >
                    Edit
                  </button>
                  {u.username !== "admin" && (
                    <button
                      type="button"
                      onClick={() => delMut.mutate(u.user_id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 inline-flex"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-slate-900">
                <Shield className="w-4 h-4 text-blue-600" />
                <span>{editing ? `Edit User: ${editing.username}` : "Create Internal User"}</span>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Username *</label>
                  <input
                    required
                    disabled={Boolean(editing)}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                {!editing && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Password *</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Role Preset</label>
                  <select
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white uppercase"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {catalog && role !== "admin" && (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold uppercase text-slate-600">
                    Granular Permissions
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-3 rounded-xl bg-slate-50 border border-slate-200">
                    {catalog.permissions.map((p) => {
                      const checked = perms.includes(p.key);
                      return (
                        <label
                          key={p.key}
                          className="flex items-start gap-2 text-xs cursor-pointer p-1.5 rounded-lg hover:bg-white"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setPerms(
                                e.target.checked
                                  ? [...perms, p.key]
                                  : perms.filter((k) => k !== p.key)
                              )
                            }
                            className="mt-0.5 rounded border-slate-300"
                          />
                          <span>
                            <strong className="block text-slate-800">{p.label}</strong>
                            <span className="text-[11px] text-slate-500">{p.key}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMut.isPending}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  Save User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
