"""
User Model
"""
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text, Enum
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class UserRole(str, enum.Enum):
    admin = "admin"
    user = "user"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255))
    company = Column(String(255))
    phone = Column(String(50))
    avatar_url = Column(String(500))
    role = Column(Enum(UserRole), default=UserRole.user)
    is_active = Column(Boolean, default=True)
    is_superuser = Column(Boolean, default=False)
    is_verified = Column(Boolean, default=False)
    api_key = Column(String(64), unique=True, index=True)
    theme = Column(String(20), default="light")
    language = Column(String(10), default="en")
    timezone = Column(String(50), default="UTC")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login = Column(DateTime)

    # Relationships
    subscription = relationship("Subscription", back_populates="user", uselist=False)
    searches = relationship("Search", back_populates="user")
    saved_lists = relationship("SavedList", back_populates="user")
    exports = relationship("Export", back_populates="user")
    notifications = relationship("Notification", back_populates="user")
    payments = relationship("Payment", back_populates="user")
    favorites = relationship("Favorite", back_populates="user")
    api_usage = relationship("APIUsage", back_populates="user")
