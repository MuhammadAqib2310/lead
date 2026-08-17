"""
Contact / Decision Maker Model
"""
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from app.core.database import Base


class Contact(Base):
    __tablename__ = "contacts"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    first_name = Column(String(100))
    last_name = Column(String(100))
    full_name = Column(String(200), index=True)
    job_title = Column(String(200))
    email = Column(String(255), index=True)
    phone = Column(String(50))
    linkedin = Column(String(500))
    twitter = Column(String(500))
    department = Column(String(100))
    seniority = Column(String(50))  # C-Suite, VP, Director, Manager
    is_decision_maker = Column(Integer, default=0)  # boolean as int
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    company = relationship("Company", back_populates="contacts")
