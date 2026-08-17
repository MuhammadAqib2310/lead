"""
Celery Background Tasks
"""
from app.core.celery_app import celery_app
from app.core.database import SessionLocal
from app.models.subscription import Subscription
from datetime import datetime


@celery_app.task(name="app.tasks.reset_monthly_usage")
def reset_monthly_usage():
    """Reset monthly usage counters for subscriptions that have renewed."""
    db = SessionLocal()
    try:
        now = datetime.utcnow()
        subs = db.query(Subscription).filter(
            Subscription.current_period_start <= now,
            Subscription.status == "active",
        ).all()
        reset_count = 0
        for sub in subs:
            if sub.current_period_start and sub.current_period_start.month != now.month:
                sub.searches_used = 0
                sub.exports_used = 0
                sub.ai_used = 0
                reset_count += 1
        db.commit()
        return f"Reset {reset_count} subscriptions"
    finally:
        db.close()


@celery_app.task(name="app.tasks.send_email_task")
def send_email_task(to_email: str, subject: str, html_body: str):
    """Async email sending task."""
    from app.services.email_service import send_email
    send_email(to_email, subject, html_body)
    return f"Email sent to {to_email}"
