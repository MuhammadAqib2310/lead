"""
Celery Configuration for Background Tasks
"""
from celery import Celery
from celery.schedules import crontab
from app.core.config import settings

celery_app = Celery(
    "leadgen",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["app.tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    beat_schedule={
        # Reset monthly usage — runs daily
        "reset-monthly-usage": {
            "task":     "app.tasks.reset_monthly_usage",
            "schedule": crontab(hour=0, minute=0),  # midnight UTC
        },
        # Daily lead discovery — runs at 2 AM UTC
        "daily-lead-discovery": {
            "task":     "app.tasks.daily_lead_discovery",
            "schedule": crontab(hour=2, minute=0),  # 2 AM UTC every day
            "kwargs":   {
                "industries":      None,  # uses DEFAULT_INDUSTRIES from tasks.py
                "countries":       None,  # uses DEFAULT_COUNTRIES
                "limit_per_combo": 8,
            },
        },
    },
)
