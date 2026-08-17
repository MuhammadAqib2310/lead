"""
Stripe Webhook Handler
"""
from fastapi import APIRouter, Depends, HTTPException, Request, Header
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.subscription import Subscription, Payment
from app.models.user import User
from app.services.stripe_service import construct_webhook_event, PLAN_LIMITS

router = APIRouter()


@router.post("/stripe")
async def stripe_webhook(
    request: Request,
    stripe_signature: str = Header(None),
    db: Session = Depends(get_db),
):
    payload = await request.body()
    try:
        event = construct_webhook_event(payload, stripe_signature)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Webhook error: {str(e)}")

    event_type = event["type"]
    data = event["data"]["object"]

    if event_type == "checkout.session.completed":
        customer_id = data.get("customer")
        plan = data.get("metadata", {}).get("plan", "starter")
        stripe_sub_id = data.get("subscription")

        user = db.query(User).join(Subscription).filter(
            Subscription.stripe_customer_id == customer_id
        ).first()

        if not user:
            # find by email
            email = data.get("customer_details", {}).get("email")
            if email:
                user = db.query(User).filter(User.email == email).first()

        if user:
            limits = PLAN_LIMITS.get(plan, PLAN_LIMITS["starter"])
            sub = db.query(Subscription).filter(Subscription.user_id == user.id).first()
            if sub:
                sub.plan = plan
                sub.status = "active"
                sub.stripe_subscription_id = stripe_sub_id
                sub.stripe_customer_id = customer_id
                sub.monthly_search_limit = limits["search"]
                sub.monthly_export_limit = limits["export"]
                sub.monthly_ai_limit = limits["ai"]
                db.commit()

    elif event_type == "invoice.payment_succeeded":
        user_email = data.get("customer_email")
        if user_email:
            user = db.query(User).filter(User.email == user_email).first()
            if user:
                payment = Payment(
                    user_id=user.id,
                    stripe_invoice_id=data.get("id"),
                    amount=data.get("amount_paid", 0) / 100,
                    currency=data.get("currency", "usd"),
                    status="succeeded",
                    description="Subscription payment",
                )
                db.add(payment)
                # Reset monthly usage
                sub = db.query(Subscription).filter(Subscription.user_id == user.id).first()
                if sub:
                    sub.searches_used = 0
                    sub.exports_used = 0
                    sub.ai_used = 0
                db.commit()

    elif event_type == "customer.subscription.deleted":
        stripe_sub_id = data.get("id")
        sub = db.query(Subscription).filter(Subscription.stripe_subscription_id == stripe_sub_id).first()
        if sub:
            sub.plan = "free"
            sub.status = "canceled"
            sub.stripe_subscription_id = None
            sub.monthly_search_limit = PLAN_LIMITS["free"]["search"]
            sub.monthly_export_limit = PLAN_LIMITS["free"]["export"]
            sub.monthly_ai_limit = PLAN_LIMITS["free"]["ai"]
            db.commit()

    return {"status": "ok"}
