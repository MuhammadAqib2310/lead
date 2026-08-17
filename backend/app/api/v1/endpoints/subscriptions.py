"""
Billing & Subscription Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.core.config import settings
from app.models.user import User
from app.models.subscription import Subscription, Payment
from app.schemas.subscription import (
    SubscriptionResponse, CreateCheckoutSession, CheckoutSessionResponse, PaymentResponse
)
from app.services.stripe_service import (
    get_or_create_customer, create_checkout_session, cancel_subscription, PLAN_PRICES, PLAN_DETAILS
)

router = APIRouter()


@router.get("/plans")
def get_plans():
    return PLAN_DETAILS


@router.get("/my-subscription", response_model=SubscriptionResponse)
def get_subscription(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    sub = db.query(Subscription).filter(Subscription.user_id == current_user.id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="No subscription found")
    return sub


@router.post("/checkout", response_model=CheckoutSessionResponse)
def create_checkout(body: CreateCheckoutSession, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_active_user)):
    if not settings.STRIPE_SECRET_KEY:
        raise HTTPException(status_code=503, detail="Stripe not configured")
    price_id = PLAN_PRICES.get(body.plan, {}).get(body.billing_cycle)
    if not price_id:
        raise HTTPException(status_code=400, detail="Invalid plan or billing cycle")
    customer_id = get_or_create_customer(current_user.email, current_user.full_name or "")
    result = create_checkout_session(
        customer_id=customer_id,
        price_id=price_id,
        plan=body.plan,
        success_url=f"{settings.FRONTEND_URL}/billing/success",
        cancel_url=f"{settings.FRONTEND_URL}/billing",
    )
    return CheckoutSessionResponse(**result)


@router.post("/cancel")
def cancel_plan(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    sub = db.query(Subscription).filter(Subscription.user_id == current_user.id).first()
    if not sub or not sub.stripe_subscription_id:
        raise HTTPException(status_code=400, detail="No active subscription to cancel")
    success = cancel_subscription(sub.stripe_subscription_id)
    if success:
        sub.cancel_at_period_end = True
        db.commit()
        return {"message": "Subscription will be cancelled at end of billing period"}
    raise HTTPException(status_code=500, detail="Failed to cancel subscription")


@router.get("/payments", response_model=list)
def get_payments(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    payments = db.query(Payment).filter(Payment.user_id == current_user.id)\
                 .order_by(Payment.created_at.desc()).limit(20).all()
    return [PaymentResponse.from_orm(p) for p in payments]
