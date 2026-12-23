"""Reusable Audit Service: IP extraction, secret sanitization, and append-only persistence."""

from typing import Any, Dict, Optional
from fastapi import Request

from ..helpers.audit_actions import AuditAction
from ..models.audit_log_model import AuditLogModel

SENSITIVE_KEY_TOKENS = ("password", "token", "secret")


def extract_client_ip(request: Optional[Request]) -> Optional[str]:
    if request is None:
        return None
    xff = request.headers.get("x-forwarded-for")
    if xff:
        first = xff.split(",")[0].strip()
        if first:
            return first[:64]
    if request.client and request.client.host:
        return str(request.client.host)[:64]
    return None


def _sanitize_value(obj: Any) -> Any:
    if isinstance(obj, dict):
        cleaned: Dict[str, Any] = {}
        for k, v in obj.items():
            key_lower = str(k).lower()
            if any(tok in key_lower for tok in SENSITIVE_KEY_TOKENS):
                continue
            cleaned[str(k)] = _sanitize_value(v)
        return cleaned
    if isinstance(obj, list):
        return [_sanitize_value(item) for item in obj]
    return obj


def record_audit(
    *,
    actor: Dict[str, Any],
    action: AuditAction | str,
    entity_type: str,
    entity_id: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None,
    request: Optional[Request] = None,
) -> Dict[str, Any]:
    """Sanitize details and append an immutable audit log record."""
    action_val = action.value if isinstance(action, AuditAction) else str(action)
    safe_details = _sanitize_value(details) if details is not None else None
    repo = AuditLogModel.create_instance()
    return repo.create_log(
        actor_user_id=actor.get("user_id"),
        actor_username=str(actor.get("username") or "system"),
        actor_full_name=str(actor.get("full_name") or actor.get("username") or "System"),
        action=action_val,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id is not None else None,
        details=safe_details,
        ip_address=extract_client_ip(request),
    )
