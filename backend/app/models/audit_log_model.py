"""Append-only SQLite Repository for Activity Audit Logs (no update/delete methods)."""

import json
import sqlite3
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from ..database import get_conn


def _row_to_audit(row: sqlite3.Row) -> Dict[str, Any]:
    details = None
    if row["details_json"]:
        try:
            details = json.loads(row["details_json"])
        except Exception:
            details = None
    return {
        "log_id": int(row["log_id"]),
        "actor_user_id": int(row["actor_user_id"]) if row["actor_user_id"] is not None else None,
        "actor_username": row["actor_username"],
        "actor_full_name": row["actor_full_name"],
        "action": row["action"],
        "entity_type": row["entity_type"],
        "entity_id": row["entity_id"],
        "details": details,
        "ip_address": row["ip_address"],
        "created_at": row["created_at"],
    }


class AuditLogModel:
    """Append-only audit log repository."""

    @classmethod
    def create_instance(cls) -> "AuditLogModel":
        return cls()

    def create_log(
        self,
        *,
        actor_user_id: Optional[int],
        actor_username: str,
        actor_full_name: str,
        action: str,
        entity_type: str,
        entity_id: Optional[str] = None,
        details: Optional[Dict[str, Any]] = None,
        ip_address: Optional[str] = None,
    ) -> Dict[str, Any]:
        now_iso = datetime.now(timezone.utc).isoformat()
        details_json = json.dumps(details, ensure_ascii=False) if details is not None else None
        conn = get_conn()
        try:
            cur = conn.cursor()
            cur.execute(
                """
                INSERT INTO audit_logs (
                    actor_user_id, actor_username, actor_full_name,
                    action, entity_type, entity_id, details_json, ip_address, created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    actor_user_id,
                    actor_username,
                    actor_full_name,
                    action,
                    entity_type,
                    entity_id,
                    details_json,
                    ip_address,
                    now_iso,
                ),
            )
            new_id = cur.lastrowid
            conn.commit()
            row = cur.execute("SELECT * FROM audit_logs WHERE log_id = ?", (new_id,)).fetchone()
            return _row_to_audit(row)
        finally:
            conn.close()

    def query_logs(
        self,
        *,
        username: Optional[str] = None,
        action: Optional[str] = None,
        entity_type: Optional[str] = None,
        date_from: Optional[str] = None,
        date_to: Optional[str] = None,
        search: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> Tuple[List[Dict[str, Any]], int]:
        clauses: List[str] = []
        params: List[Any] = []

        if username and username.strip():
            clauses.append("LOWER(actor_username) = ?")
            params.append(username.strip().lower())
        if action and action.strip():
            clauses.append("action = ?")
            params.append(action.strip())
        if entity_type and entity_type.strip():
            clauses.append("entity_type = ?")
            params.append(entity_type.strip())
        if date_from and date_from.strip():
            clauses.append("substr(created_at, 1, 10) >= ?")
            params.append(date_from.strip()[:10])
        if date_to and date_to.strip():
            clauses.append("substr(created_at, 1, 10) <= ?")
            params.append(date_to.strip()[:10])
        if search and search.strip():
            like = f"%{search.strip().lower()}%"
            clauses.append(
                "(LOWER(COALESCE(entity_id, '')) LIKE ? OR LOWER(actor_username) LIKE ? "
                "OR LOWER(actor_full_name) LIKE ? OR LOWER(COALESCE(details_json, '')) LIKE ?)"
            )
            params.extend([like, like, like, like])

        where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        conn = get_conn()
        try:
            total = int(
                conn.execute(f"SELECT COUNT(*) FROM audit_logs {where_sql}", params).fetchone()[0]
            )
            rows = conn.execute(
                f"SELECT * FROM audit_logs {where_sql} ORDER BY created_at DESC, log_id DESC LIMIT ? OFFSET ?",
                params + [int(limit), int(offset)],
            ).fetchall()
            return ([_row_to_audit(r) for r in rows], total)
        finally:
            conn.close()
