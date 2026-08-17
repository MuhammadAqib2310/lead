"""
Email Outreach Tracker Model
"""
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base


class OutreachEmail(Base):
    __tablename__ = "outreach_emails"

    id            = Column(Integer, primary_key=True, index=True)
    user_id       = Column(Integer, ForeignKey("users.id"), nullable=False)
    company_id    = Column(Integer, ForeignKey("companies.id"), nullable=False)
    contact_name  = Column(String(200))
    contact_email = Column(String(255))
    subject       = Column(String(500))
    body          = Column(Text)
    status        = Column(String(30), default="draft")  # draft, sent, replied, bounced
    email_type    = Column(String(30), default="cold")   # cold, followup, proposal
    sent_at       = Column(DateTime)
    replied_at    = Column(DateTime)
    follow_up_date= Column(DateTime)
    notes         = Column(Text)
    created_at    = Column(DateTime, default=datetime.utcnow)

    company = relationship("Company")
