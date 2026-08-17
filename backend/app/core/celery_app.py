"""
Celery Configuration for Background Tasks
"""
from celery import Celery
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
        "reset-monthly-usage": {
            "task": "app.tasks.reset_monthly_usage",
            "schedule": 60 * 60 * 24,  # daily check
        },
    },
)
