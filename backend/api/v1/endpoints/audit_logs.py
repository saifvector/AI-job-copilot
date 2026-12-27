import uuid
from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, Query, status
from core.dependencies import get_audit_log_service, get_authenticated_claims
from schemas.audit_log import AuditLogListResponse, AuditLogResponse
from services.audit_log_service import AuditLogService

router = APIRouter(prefix="/audit-logs", tags=["Audit Logging & Compliance"])


@router.get(
    "",
    response_model=AuditLogListResponse,
    status_code=status.HTTP_200_OK,
    summary="Query Security and Compliance Audit Logs",
    description="Returns audit logs strictly scoped to the authenticated user (admins may filter across users).",
)
async def list_audit_logs(
    user_id: Optional[uuid.UUID] = Query(None, description="Admin-only: filter logs by user UUID"),
    action: Optional[str] = Query(None, description="Filter by event action"),
    resource: Optional[str] = Query(None, description="Filter by resource type"),
    limit: int = Query(50, ge=1, le=200, description="Items per page"),
    offset: int = Query(0, ge=0, description="Item offset"),
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    audit_service: AuditLogService = Depends(get_audit_log_service),
) -> AuditLogListResponse:
    actor_id = uuid.UUID(claims["sub"])
    effective_user_id = user_id if claims.get("role") == "admin" else actor_id

    items, total = await audit_service.list_logs(
        user_id=effective_user_id,
        action=action,
        resource=resource,
        limit=limit,
        offset=offset,
    )
    return AuditLogListResponse(
        total=total,
        items=[AuditLogResponse.model_validate(item) for item in items],
        limit=limit,
        offset=offset,
    )
