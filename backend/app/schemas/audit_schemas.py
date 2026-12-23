from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict


class AuditLogItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    log_id: int
    actor_user_id: Optional[int] = None
    actor_username: str
    actor_full_name: str
    action: str
    entity_type: str
    entity_id: Optional[str] = None
    details: Optional[Dict[str, Any]] = None
    ip_address: Optional[str] = None
    created_at: str


class AuditLogPageResponse(BaseModel):
    items: List[AuditLogItem]
    total: int
    limit: int
    offset: int
