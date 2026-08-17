"""
Webhook Integrations Endpoints (Zapier, HubSpot, Slack, Salesforce, Custom)
"""
import httpx
import secrets
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel, HttpUrl
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.webhook_integration import WebhookIntegration, WebhookLog
from app.models.user import User

router = APIRouter()


# --- Schemas ---
class IntegrationCreate(BaseModel):
    name: str
    integration_type: str  # zapier, hubspot, slack, salesforce, custom
    webhook_url: str
    events: List[str] = ["lead_added"]
    custom_headers: Optional[dict] = {}


class IntegrationUpdate(BaseModel):
    name: Optional[str] = None
    webhook_url: Optional[str] = None
    events: Optional[List[str]] = None
    is_active: Optional[bool] = None
    custom_headers: Optional[dict] = None


class IntegrationResponse(BaseModel):
    id: int
    name: str
    integration_type: str
    webhook_url: str
    is_active: bool
    events: List[str]
    trigger_count: int
    last_triggered_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


VALID_EVENTS = [
    "lead_added", "lead_moved", "lead_assigned", "email_sent",
    "pipeline_updated", "export_done", "note_added", "lead_qualified"
]

VALID_TYPES = ["zapier", "hubspot", "slack", "salesforce", "custom"]


@router.post("/", response_model=IntegrationResponse)
def create_integration(body: IntegrationCreate, db: Session = Depends(get_db),
                       current_user: User = Depends(get_current_active_user)):
    if body.integration_type not in VALID_TYPES:
        raise HTTPException(status_code=400, detail=f"Invalid type. Choose from: {VALID_TYPES}")
    integration = WebhookIntegration(
        user_id=current_user.id,
        name=body.name,
        integration_type=body.integration_type,
        webhook_url=body.webhook_url,
        events=body.events,
        custom_headers=body.custom_headers or {},
        secret_key=secrets.token_hex(16),
    )
    db.add(integration)
    db.commit()
    db.refresh(integration)
    return integration


@router.get("/", response_model=List[IntegrationResponse])
def get_integrations(db: Session = Depends(get_db),
                     current_user: User = Depends(get_current_active_user)):
    return db.query(WebhookIntegration).filter(WebhookIntegration.user_id == current_user.id).all()


@router.put("/{integration_id}", response_model=IntegrationResponse)
def update_integration(integration_id: int, body: IntegrationUpdate,
                       db: Session = Depends(get_db),
                       current_user: User = Depends(get_current_active_user)):
    integration = _get_integration_or_404(integration_id, current_user.id, db)
    for field, value in body.dict(exclude_unset=True).items():
        setattr(integration, field, value)
    integration.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(integration)
    return integration


@router.delete("/{integration_id}")
def delete_integration(integration_id: int, db: Session = Depends(get_db),
                       current_user: User = Depends(get_current_active_user)):
    integration = _get_integration_or_404(integration_id, current_user.id, db)
    db.delete(integration)
    db.commit()
    return {"message": "Integration deleted"}


@router.post("/{integration_id}/test")
async def test_integration(integration_id: int, background_tasks: BackgroundTasks,
                           db: Session = Depends(get_db),
                           current_user: User = Depends(get_current_active_user)):
    integration = _get_integration_or_404(integration_id, current_user.id, db)
    payload = {
        "event": "test",
        "timestamp": datetime.utcnow().isoformat(),
        "data": {"message": "This is a test webhook from LeadGen SaaS", "user": current_user.email}
    }
    background_tasks.add_task(_fire_webhook, integration, "test", payload, db)
    return {"message": "Test webhook sent"}


@router.get("/{integration_id}/logs")
def get_logs(integration_id: int, limit: int = 20, db: Session = Depends(get_db),
             current_user: User = Depends(get_current_active_user)):
    _get_integration_or_404(integration_id, current_user.id, db)
    logs = db.query(WebhookLog).filter(
        WebhookLog.webhook_id == integration_id
    ).order_by(WebhookLog.triggered_at.desc()).limit(limit).all()
    return [
        {
            "id": l.id,
            "event": l.event,
            "response_status": l.response_status,
            "success": l.success,
            "triggered_at": l.triggered_at.isoformat(),
        }
        for l in logs
    ]


@router.get("/events/available")
def get_available_events(current_user: User = Depends(get_current_active_user)):
    return {"events": VALID_EVENTS, "types": VALID_TYPES}


# --- Helpers ---
def _get_integration_or_404(integration_id: int, user_id: int, db: Session) -> WebhookIntegration:
    i = db.query(WebhookIntegration).filter(
        WebhookIntegration.id == integration_id,
        WebhookIntegration.user_id == user_id
    ).first()
    if not i:
        raise HTTPException(status_code=404, detail="Integration not found")
    return i


async def _fire_webhook(integration: WebhookIntegration, event: str, payload: dict, db: Session):
    """Fire webhook and log result"""
    headers = {"Content-Type": "application/json", "X-LeadGen-Event": event}
    if integration.custom_headers:
        headers.update(integration.custom_headers)
    # Special formatting for Slack
    if integration.integration_type == "slack":
        payload = {"text": f"*LeadGen Event: {event}*\n{payload.get('data', {}).get('message', '')}"}

    success = False
    status_code = None
    response_body = None
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(integration.webhook_url, json=payload, headers=headers)
            status_code = resp.status_code
            response_body = resp.text[:500]
            success = resp.status_code < 400
    except Exception as e:
        response_body = str(e)[:500]

    log = WebhookLog(
        webhook_id=integration.id,
        event=event,
        payload=payload,
        response_status=status_code,
        response_body=response_body,
        success=success,
    )
    db.add(log)
    integration.trigger_count += 1
    integration.last_triggered_at = datetime.utcnow()
    db.commit()


async def trigger_webhook_event(user_id: int, event: str, data: dict, db: Session):
    """Called from other endpoints to fire matching webhooks"""
    integrations = db.query(WebhookIntegration).filter(
        WebhookIntegration.user_id == user_id,
        WebhookIntegration.is_active == True,
    ).all()
    for integration in integrations:
        if event in (integration.events or []):
            payload = {"event": event, "timestamp": datetime.utcnow().isoformat(), "data": data}
            await _fire_webhook(integration, event, payload, db)
