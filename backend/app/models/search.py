"""
Search History Model
"""
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Integer, JSON, String
from sqlalchemy.orm import relationship
from app.core.database import Base


class Search(Base):
    __tablename__ = "searches"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    query = Column(JSON)  # stores all filter params
    result_count = Column(Integer, default=0)
    keyword = Column(String(255))
    industry = Column(String(200))
    country = Column(String(100))
    state = Column(String(100))
    city = Column(String(100))
    zip_code = Column(String(20))
    company_size = Column(String(50))
    revenue_range = Column(String(50))
    employee_count_min = Column(Integer)
    employee_count_max = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="searches")
