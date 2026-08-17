"""
Subscription & Billing Schemas
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class SubscriptionResponse(BaseModel):
    id: int
    plan: str
    status: str
    current_period_end: Optional[datetime] = None
    cancel_at_period_end: bool
    monthly_search_limit: int
    monthly_export_limit: int
    monthly_ai_limit: int
    searches_used: int
    exports_used: int
    ai_used: int

    class Config:
        from_attributes = True


class PlanInfo(BaseModel):
    name: str
    price_monthly: float
    price_yearly: float
    search_limit: int
    export_limit: int
    ai_limit: int
    features: list


class CreateCheckoutSession(BaseModel):
    plan: str  # starter, pro, enterprise
    billing_cycle: str = "monthly"  # monthly, yearly


class CheckoutSessionResponse(BaseModel):
    checkout_url: str
    session_id: str


class PaymentResponse(BaseModel):
    id: int
    amount: float
    currency: str
    status: str
    description: Optional[str] = None
    plan: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
