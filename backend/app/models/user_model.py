"""SQLite Repository for internal company users."""

import json
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from ..database import get_conn


def _row_to_user(row: sqlite3.Row) -> Dict[str, Any]:
    try:
        perms = json.loads(row["permissions_json"] or "[]")
        if not isinstance(perms, list):
            perms = []
    except Exception:
        perms = []

    return {
        "user_id": int(row["user_id"]),
        "user_uuid": row["user_uuid"],
        "username": row["username"],
        "full_name": row["full_name"],
        "hashed_password": row["hashed_password"],
        "role": row["role"],
        "permissions": perms,
        "is_active": bool(row["is_active"]),
        "token_version": int(row["token_version"]),
        "last_login_at": row["last_login_at"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


class UserModel:
    """Repository encapsulating all SQL operations on the `users` table."""

    ALLOWED_UPDATE_FIELDS = {
        "full_name": "full_name",
        "role": "role",
        "permissions": "permissions_json",
        "is_active": "is_active",
        "hashed_password": "hashed_password",
        "token_version": "token_version",
        "last_login_at": "last_login_at",
    }

    @classmethod
    def create_instance(cls) -> "UserModel":
        return cls()

    def get_user_by_id(self, user_id: int) -> Optional[Dict[str, Any]]:
        conn = get_conn()
        row = conn.execute("SELECT * FROM users WHERE user_id = ?", (int(user_id),)).fetchone()
        conn.close()
        return _row_to_user(row) if row else None

    def get_user_by_username(self, username: str) -> Optional[Dict[str, Any]]:
        clean = (username or "").strip().lower()
        if not clean:
            return None
        conn = get_conn()
        row = conn.execute("SELECT * FROM users WHERE username = ?", (clean,)).fetchone()
        conn.close()
        return _row_to_user(row) if row else None

    def list_users(self) -> List[Dict[str, Any]]:
        conn = get_conn()
        rows = conn.execute("SELECT * FROM users ORDER BY created_at ASC, user_id ASC").fetchall()
        conn.close()
        return [_row_to_user(r) for r in rows]

    def has_any_admin(self) -> bool:
        conn = get_conn()
        row = conn.execute("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1").fetchone()
        conn.close()
        return row is not None

    def create_user(
        self,
        username: str,
        full_name: str,
        hashed_password: str,
        role: str = "operator",
        permissions: Optional[List[str]] = None,
        is_active: bool = True,
    ) -> Dict[str, Any]:
        now_iso = datetime.now(timezone.utc).isoformat()
        clean_username = username.strip().lower()
        user_uuid = str(uuid.uuid4())
        perms_json = json.dumps(permissions or [])
        conn = get_conn()
        try:
            cur = conn.cursor()
            cur.execute(
                """
                INSERT INTO users (
                    user_uuid, username, full_name, hashed_password,
                    role, permissions_json, is_active, token_version,
                    last_login_at, created_at, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, 1, NULL, ?, ?)
                """,
                (
                    user_uuid,
                    clean_username,
                    full_name.strip(),
                    hashed_password,
                    role,
                    perms_json,
                    1 if is_active else 0,
                    now_iso,
                    now_iso,
                ),
            )
            new_id = cur.lastrowid
            conn.commit()
            row = cur.execute("SELECT * FROM users WHERE user_id = ?", (new_id,)).fetchone()
            return _row_to_user(row)
        except sqlite3.IntegrityError:
            conn.rollback()
            raise ValueError("Username already exists")
        finally:
            conn.close()

    def update_user(self, user_id: int, **fields: Any) -> Optional[Dict[str, Any]]:
        updates: List[str] = []
        params: List[Any] = []
        for key, value in fields.items():
            if key not in self.ALLOWED_UPDATE_FIELDS:
                continue
            col = self.ALLOWED_UPDATE_FIELDS[key]
            if key == "permissions":
                value = json.dumps(value or [])
            elif key == "is_active":
                value = 1 if value else 0
            updates.append(f"{col} = ?")
            params.append(value)

        if not updates:
            return self.get_user_by_id(user_id)

        now_iso = datetime.now(timezone.utc).isoformat()
        updates.append("updated_at = ?")
        params.append(now_iso)
        params.append(int(user_id))

        conn = get_conn()
        try:
            cur = conn.cursor()
            cur.execute(f"UPDATE users SET {', '.join(updates)} WHERE user_id = ?", params)
            if cur.rowcount == 0:
                conn.rollback()
                return None
            conn.commit()
            row = cur.execute("SELECT * FROM users WHERE user_id = ?", (int(user_id),)).fetchone()
            return _row_to_user(row)
        finally:
            conn.close()

    def delete_user(self, user_id: int) -> bool:
        conn = get_conn()
        cur = conn.execute("DELETE FROM users WHERE user_id = ?", (int(user_id),))
        conn.commit()
        deleted = cur.rowcount > 0
        conn.close()
        return deleted
