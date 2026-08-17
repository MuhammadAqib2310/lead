"""
Company / Lead Model
"""
from datetime import datetime
from sqlalchemy import Column, DateTime, Float, Integer, String, Text, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base


class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), index=True, nullable=False)
    website = Column(String(500))
    email = Column(String(255), index=True)
    phone = Column(String(50))
    linkedin = Column(String(500))
    facebook = Column(String(500))
    instagram = Column(String(500))
    twitter = Column(String(500))

    # Address
    address = Column(String(500))
    city = Column(String(100), index=True)
    state = Column(String(100), index=True)
    country = Column(String(100), index=True)
    postal_code = Column(String(20))

    # Business Info
    industry = Column(String(200), index=True)
    employee_count = Column(Integer)
    employee_range = Column(String(50))  # e.g., "11-50"
    revenue = Column(Float)
    revenue_range = Column(String(50))  # e.g., "$1M-$10M"
    company_size = Column(String(50))
    description = Column(Text)
    founded_year = Column(Integer)
    technologies = Column(JSON)  # list of tech stack

    # AI Scores
    ai_lead_score = Column(Float, default=0.0)
    buying_intent_score = Column(Float, default=0.0)
    company_summary = Column(Text)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    contacts = relationship("Contact", back_populates="company")
    favorites = relationship("Favorite", back_populates="company")
