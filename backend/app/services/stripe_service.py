"""
Stripe Billing Service
"""
import stripe
from app.core.config import settings

stripe.api_key = settings.STRIPE_SECRET_KEY

PLAN_PRICES = {
    "starter": {"monthly": settings.STRIPE_PRICE_STARTER, "yearly": settings.STRIPE_PRICE_STARTER},
    "pro": {"monthly": settings.STRIPE_PRICE_PRO, "yearly": settings.STRIPE_PRICE_PRO},
    "enterprise": {"monthly": settings.STRIPE_PRICE_ENTERPRISE, "yearly": settings.STRIPE_PRICE_ENTERPRISE},
}

PLAN_LIMITS = {
    "free":       {"search": 50,    "export": 10,   "ai": 5},
    "starter":    {"search": 500,   "export": 100,  "ai": 50},
    "pro":        {"search": 5000,  "export": 1000, "ai": 500},
    "enterprise": {"search": 99999, "export": 9999, "ai": 9999},
}

PLAN_DETAILS = [
    {"name": "free",       "price_monthly": 0,    "price_yearly": 0,
     "search_limit": 50,   "export_limit": 10,    "ai_limit": 5,
     "features": ["50 searches/mo", "10 exports/mo", "5 AI credits/mo", "Basic filters"]},
    {"name": "starter",    "price_monthly": 49,   "price_yearly": 470,
     "search_limit": 500,  "export_limit": 100,   "ai_limit": 50,
     "features": ["500 searches/mo", "100 exports/mo", "50 AI credits/mo", "Advanced filters", "Email support"]},
    {"name": "pro",        "price_monthly": 149,  "price_yearly": 1430,
     "search_limit": 5000, "export_limit": 1000,  "ai_limit": 500,
     "features": ["5000 searches/mo", "1000 exports/mo", "500 AI credits/mo", "API access", "Priority support"]},
    {"name": "enterprise", "price_monthly": 499,  "price_yearly": 4790,
     "search_limit": 99999,"export_limit": 9999,  "ai_limit": 9999,
     "features": ["Unlimited searches", "Unlimited exports", "Unlimited AI", "Dedicated support", "Custom integrations"]},
]


def get_or_create_customer(email: str, name: str = "") -> str:
    customers = stripe.Customer.list(email=email, limit=1)
    if customers.data:
        return customers.data[0].id
    customer = stripe.Customer.create(email=email, name=name)
    return customer.id


def create_checkout_session(customer_id: str, price_id: str, plan: str,
                             success_url: str, cancel_url: str) -> dict:
    session = stripe.checkout.Session.create(
        customer=customer_id,
        payment_method_types=["card"],
        line_items=[{"price": price_id, "quantity": 1}],
        mode="subscription",
        success_url=success_url + "?session_id={CHECKOUT_SESSION_ID}",
        cancel_url=cancel_url,
        metadata={"plan": plan},
    )
    return {"checkout_url": session.url, "session_id": session.id}


def cancel_subscription(stripe_subscription_id: str) -> bool:
    try:
        stripe.Subscription.modify(stripe_subscription_id, cancel_at_period_end=True)
        return True
    except Exception:
        return False


def construct_webhook_event(payload: bytes, sig_header: str):
    return stripe.Webhook.construct_event(payload, sig_header, settings.STRIPE_WEBHOOK_SECRET)
