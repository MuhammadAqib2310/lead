"""
Lead Pipeline Model
"""
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class PipelineLead(Base):
    __tablename__ = "pipeline_leads"

    id         = Column(Integer, primary_key=True, index=True)
    user_id    = Column(Integer, ForeignKey("users.id"), nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    stage      = Column(String(50), default="new")   # new, contacted, interested, proposal, closed_won, closed_lost
    notes      = Column(Text)
    position   = Column(Integer, default=0)           # order within stage
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    company = relationship("Company")
