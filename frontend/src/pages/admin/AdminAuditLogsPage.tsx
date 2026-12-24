import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Search } from "lucide-react";
import { exportAuditLogsCsv, listAuditLogs } from "@/api/admin";

export function AdminAuditLogsPage() {
  const [action, setAction] = useState("");
  const [actor, setActor] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "audit-logs", action, actor],
    queryFn: () =>
      listAuditLogs({
        action: action.trim() || undefined,
        actor_username: actor.trim() || undefined,
        limit: 100,
      }),
  });

  const items = data?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Activity Audit Log</h1>
          <p className="text-sm text-slate-600">
            Append-only record of authentication, spec imports/edits, photo uploads, materials, and BOM changes.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportAuditLogsCsv({
              action: action.trim() || undefined,
              actor_username: actor.trim() || undefined,
            })
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            value={action}
            onChange={(e) => setAction(e.target.value)}
            placeholder="Filter action (e.g. spec.imported, photo.uploaded, bom.updated)"
            className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <input
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          placeholder="Actor username"
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm w-48"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
              <tr>
                <th className="p-3 text-start">Timestamp</th>
                <th className="p-3 text-start">Actor</th>
                <th className="p-3 text-start">Action</th>
                <th className="p-3 text-start">Entity</th>
                <th className="p-3 text-start">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    Loading audit logs...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    No audit entries found.
                  </td>
                </tr>
              ) : (
                items.map((log) => (
                  <tr key={log.log_id}>
                    <td className="p-3 whitespace-nowrap font-mono text-slate-500">
                      {log.created_at.replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="p-3 font-bold text-slate-900">{log.actor_username}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono font-bold">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-slate-700">
                      {log.entity_type}
                      {log.entity_id ? ` #${log.entity_id}` : ""}
                    </td>
                    <td className="p-3 font-mono text-[11px] text-slate-500 max-w-md truncate">
                      {log.details ? JSON.stringify(log.details) : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
