"""
Celery Background Tasks
"""
import asyncio
import json
from datetime import datetime
from app.core.celery_app import celery_app
from app.core.database import SessionLocal
from app.models.subscription import Subscription
from app.models.company import Company
from sqlalchemy import func


# ── Default discovery config (overrideable via DB settings) ──────────────────
DEFAULT_INDUSTRIES = [
    "SaaS", "Fintech", "Technology", "E-commerce",
    "Healthcare", "AI & Machine Learning", "Cybersecurity",
]
DEFAULT_COUNTRIES = ["United States", "United Kingdom", "Canada", "Australia"]


# ── Existing task ─────────────────────────────────────────────────────────────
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
                sub.exports_used  = 0
                sub.ai_used       = 0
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


# ── Daily Lead Discovery ──────────────────────────────────────────────────────
@celery_app.task(name="app.tasks.daily_lead_discovery", bind=True, max_retries=2)
def daily_lead_discovery(self, industries=None, countries=None, limit_per_combo=8):
    """
    Daily scheduled task: discover and add new leads automatically.
    Runs every day at 2 AM UTC.
    """
    from app.services.lead_discovery_service import run_discovery

    industries = industries or DEFAULT_INDUSTRIES
    countries  = countries  or DEFAULT_COUNTRIES

    db = SessionLocal()
    stats = {
        "started_at":  datetime.utcnow().isoformat(),
        "added":       0,
        "skipped":     0,
        "errors":      0,
        "total_found": 0,
    }

    try:
        # Run async discovery in sync celery context
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        leads = loop.run_until_complete(
            run_discovery(industries, countries, limit_per_combo)
        )
        loop.close()

        stats["total_found"] = len(leads)

        for lead_data in leads:
            try:
                name = (lead_data.get("name") or "").strip()
                if not name or len(name) < 2:
                    stats["skipped"] += 1
                    continue

                # Check for existing company (by name or website)
                website = lead_data.get("website") or ""
                existing = None

                if website:
                    # Clean domain from URL
                    import re
                    domain_match = re.search(r"(?:https?://)?(?:www\.)?([^/\s]+)", website)
                    if domain_match:
                        domain = domain_match.group(1)
                        existing = db.query(Company).filter(
                            Company.website.ilike(f"%{domain}%")
                        ).first()

                if not existing:
                    existing = db.query(Company).filter(
                        func.lower(Company.name) == name.lower()
                    ).first()

                if existing:
                    # Update AI scores if better data available
                    if lead_data.get("ai_lead_score", 0) > (existing.ai_lead_score or 0):
                        existing.ai_lead_score       = lead_data["ai_lead_score"]
                        existing.buying_intent_score = lead_data.get("buying_intent_score", 50)
                        existing.updated_at = datetime.utcnow()
                    stats["skipped"] += 1
                    continue

                # Add new company
                new_company = Company(
                    name                = name,
                    website             = lead_data.get("website"),
                    email               = lead_data.get("email"),
                    phone               = lead_data.get("phone"),
                    description         = lead_data.get("description"),
                    industry            = lead_data.get("industry"),
                    country             = lead_data.get("country"),
                    city                = lead_data.get("city"),
                    address             = lead_data.get("address"),
                    linkedin            = lead_data.get("linkedin"),
                    twitter             = lead_data.get("twitter"),
                    ai_lead_score       = lead_data.get("ai_lead_score", 50.0),
                    buying_intent_score = lead_data.get("buying_intent_score", 50.0),
                    created_at          = datetime.utcnow(),
                )
                db.add(new_company)
                stats["added"] += 1

                # Commit in batches of 50
                if stats["added"] % 50 == 0:
                    db.commit()

            except Exception as e:
                stats["errors"] += 1
                print(f"[Discovery] Error saving lead: {e}")
                continue

        db.commit()
        stats["finished_at"] = datetime.utcnow().isoformat()

        # Save run log
        _save_discovery_log(db, stats, industries, countries)

        print(f"[Discovery] Done: {stats}")
        return stats

    except Exception as e:
        db.rollback()
        stats["error"] = str(e)
        print(f"[Discovery] Task failed: {e}")
        raise self.retry(exc=e, countdown=60 * 30)  # retry in 30 min
    finally:
        db.close()


def _save_discovery_log(db, stats: dict, industries: list, countries: list):
    """Save discovery run to a JSON log file for the admin UI."""
    import os, json
    log_path = "discovery_logs.json"
    logs = []
    if os.path.exists(log_path):
        try:
            with open(log_path, "r") as f:
                logs = json.load(f)
        except Exception:
            logs = []

    logs.insert(0, {
        **stats,
        "industries": industries,
        "countries":  countries,
    })
    # Keep only last 30 runs
    logs = logs[:30]
    try:
        with open(log_path, "w") as f:
            json.dump(logs, f, indent=2)
    except Exception:
        pass
