"""
Export Model
"""
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Integer, JSON, String
from sqlalchemy.orm import relationship
from app.core.database import Base


class Export(Base):
    __tablename__ = "exports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    file_name = Column(String(255))
    file_format = Column(String(20))  # csv, excel, json, pdf
    file_url = Column(String(500))
    record_count = Column(Integer, default=0)
    filters = Column(JSON)
    status = Column(String(20), default="pending")  # pending, processing, done, failed
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime)

    user = relationship("User", back_populates="exports")
