"""
Saved Lists Model
"""
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, Table
from sqlalchemy.orm import relationship
from app.core.database import Base

# Association table for SavedList <-> Company (many-to-many)
saved_list_companies = Table(
    "saved_list_companies",
    Base.metadata,
    Column("saved_list_id", Integer, ForeignKey("saved_lists.id"), primary_key=True),
    Column("company_id", Integer, ForeignKey("companies.id"), primary_key=True),
)


class SavedList(Base):
    __tablename__ = "saved_lists"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    color = Column(String(20), default="#3B82F6")
    icon = Column(String(50), default="list")
    lead_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="saved_lists")
    companies = relationship("Company", secondary=saved_list_companies)
