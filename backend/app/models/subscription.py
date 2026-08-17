"""
Subscription & Payment Models
"""
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from app.core.database import Base


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    plan = Column(String(50), default="free")  # free, starter, pro, enterprise
    status = Column(String(50), default="active")  # active, canceled, past_due, trialing
    stripe_subscription_id = Column(String(255), unique=True)
    stripe_customer_id = Column(String(255))
    current_period_start = Column(DateTime)
    current_period_end = Column(DateTime)
    cancel_at_period_end = Column(Boolean, default=False)

    # Plan limits
    monthly_search_limit = Column(Integer, default=50)
    monthly_export_limit = Column(Integer, default=10)
    monthly_ai_limit = Column(Integer, default=5)
    searches_used = Column(Integer, default=0)
    exports_used = Column(Integer, default=0)
    ai_used = Column(Integer, default=0)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="subscription")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    stripe_payment_intent_id = Column(String(255), unique=True)
    stripe_invoice_id = Column(String(255))
    amount = Column(Float)
    currency = Column(String(10), default="usd")
    status = Column(String(50))  # succeeded, pending, failed
    description = Column(String(500))
    plan = Column(String(50))
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="payments")
