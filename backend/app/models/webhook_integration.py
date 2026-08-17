"""
Webhook Integration Model (Zapier / HubSpot / Slack / Custom)
"""
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class WebhookIntegration(Base):
    __tablename__ = "webhook_integrations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(255), nullable=False)
    integration_type = Column(String(50), nullable=False)  # zapier, hubspot, slack, salesforce, custom
    webhook_url = Column(String(1000), nullable=False)
    secret_key = Column(String(255))
    is_active = Column(Boolean, default=True)
    events = Column(JSON, default=list)  # ["lead_added", "lead_moved", "email_sent"]
    custom_headers = Column(JSON, default=dict)
    last_triggered_at = Column(DateTime)
    trigger_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User")


class WebhookLog(Base):
    __tablename__ = "webhook_logs"

    id = Column(Integer, primary_key=True, index=True)
    webhook_id = Column(Integer, ForeignKey("webhook_integrations.id", ondelete="CASCADE"), nullable=False)
    event = Column(String(100))
    payload = Column(JSON)
    response_status = Column(Integer)
    response_body = Column(Text)
    success = Column(Boolean, default=False)
    triggered_at = Column(DateTime, default=datetime.utcnow)

    webhook = relationship("WebhookIntegration")
