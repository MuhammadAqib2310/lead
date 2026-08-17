"""
API Usage Tracking Model
"""
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Float
from sqlalchemy.orm import relationship
from app.core.database import Base


class APIUsage(Base):
    __tablename__ = "api_usage"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    endpoint = Column(String(255))
    method = Column(String(10))
    status_code = Column(Integer)
    response_time_ms = Column(Float)
    ip_address = Column(String(50))
    user_agent = Column(String(500))
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="api_usage")


class Log(Base):
    __tablename__ = "logs"

    id = Column(Integer, primary_key=True, index=True)
    level = Column(String(20))  # DEBUG, INFO, WARNING, ERROR, CRITICAL
    message = Column(String(1000))
    module = Column(String(100))
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    extra = Column(String(2000))
    created_at = Column(DateTime, default=datetime.utcnow)
