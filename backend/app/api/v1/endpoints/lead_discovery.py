"""
Lead Discovery API
Manage and trigger daily auto lead discovery
"""
import os
import json
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_active_user, get_current_admin_user
from app.models.user import User

router = APIRouter()

# Default config (in production, store in DB or Redis)
DEFAULT_CONFIG = {
    "enabled":         True,
    "schedule":        "02:00",        # UTC time
    "industries":      ["SaaS", "Fintech", "Technology", "E-commerce",
                        "Healthcare", "AI & Machine Learning", "Cybersecurity"],
    "countries":       ["United States", "United Kingdom", "Canada", "Australia"],
    "limit_per_combo": 8,
    "last_run":        None,
    "next_run":        None,
}

CONFIG_PATH = "discovery_config.json"
LOGS_PATH   = "discovery_logs.json"


def _load_config() -> dict:
    if os.path.exists(CONFIG_PATH):
        try:
            with open(CONFIG_PATH) as f:
                return {**DEFAULT_CONFIG, **json.load(f)}
        except Exception:
            pass
    return DEFAULT_CONFIG.copy()


def _save_config(config: dict):
    with open(CONFIG_PATH, "w") as f:
        json.dump(config, f, indent=2)


def _load_logs() -> list:
    if os.path.exists(LOGS_PATH):
        try:
            with open(LOGS_PATH) as f:
                return json.load(f)
        except Exception:
            pass
    return []


# ── Schemas ──────────────────────────────────────────────────────────────────

class DiscoveryConfig(BaseModel):
    enabled:         bool
    schedule:        str            # "HH:MM" UTC
    industries:      List[str]
    countries:       List[str]
    limit_per_combo: int = 8


class ManualRunRequest(BaseModel):
    industries:      Optional[List[str]] = None
    countries:       Optional[List[str]] = None
    limit_per_combo: int = 5


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/config")
def get_config(current_user: User = Depends(get_current_active_user)):
    """Get current discovery configuration."""
    return _load_config()


@router.put("/config")
def update_config(
    body: DiscoveryConfig,
    current_user: User = Depends(get_current_admin_user),
):
    """Update discovery configuration (admin only)."""
    config = _load_config()
    config.update(body.dict())
    _save_config(config)
    return {"message": "Configuration updated", "config": config}


@router.get("/logs")
def get_logs(
    limit: int = 10,
    current_user: User = Depends(get_current_active_user),
):
    """Get recent discovery run logs."""
    logs = _load_logs()
    return {"logs": logs[:limit], "total": len(logs)}


@router.get("/status")
def get_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get discovery status + stats."""
    from app.models.company import Company
    from sqlalchemy import func

    config = _load_config()
    logs   = _load_logs()

    # Companies added in last 24h
    from datetime import timedelta
    yesterday = datetime.utcnow() - timedelta(hours=24)
    recent_count = db.query(func.count(Company.id)).filter(
        Company.created_at >= yesterday
    ).scalar()

    # Companies added in last 7 days
    week_ago = datetime.utcnow() - timedelta(days=7)
    week_count = db.query(func.count(Company.id)).filter(
        Company.created_at >= week_ago
    ).scalar()

    total = db.query(func.count(Company.id)).scalar()

    return {
        "enabled":          config.get("enabled", True),
        "schedule":         config.get("schedule", "02:00"),
        "last_run":         logs[0].get("started_at") if logs else None,
        "last_run_added":   logs[0].get("added", 0)   if logs else 0,
        "last_run_found":   logs[0].get("total_found", 0) if logs else 0,
        "leads_last_24h":   recent_count,
        "leads_last_7d":    week_count,
        "total_leads":      total,
        "industries":       config.get("industries", []),
        "countries":        config.get("countries", []),
        "runs_completed":   len(logs),
    }


@router.post("/run-now")
def run_discovery_now(
    body: ManualRunRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_admin_user),
):
    """Manually trigger a discovery run (admin only). Runs in background."""
    config = _load_config()
    industries = body.industries or config.get("industries", DEFAULT_CONFIG["industries"])
    countries  = body.countries  or config.get("countries",  DEFAULT_CONFIG["countries"])

    # Try Celery first, fall back to background task
    try:
        from app.tasks import daily_lead_discovery
        task = daily_lead_discovery.delay(
            industries=industries,
            countries=countries,
            limit_per_combo=body.limit_per_combo,
        )
        return {
            "message":    "Discovery started via Celery",
            "task_id":    task.id,
            "industries": industries,
            "countries":  countries,
        }
    except Exception:
        # Celery not available — run in FastAPI background task
        async def _run():
            import asyncio
            from app.services.lead_discovery_service import run_discovery
            from app.core.database import SessionLocal
            from app.models.company import Company
            from sqlalchemy import func

            db  = SessionLocal()
            stats = {"started_at": datetime.utcnow().isoformat(), "added": 0, "skipped": 0, "errors": 0}
            try:
                leads = await run_discovery(industries, countries, body.limit_per_combo)
                stats["total_found"] = len(leads)
                for ld in leads:
                    name = (ld.get("name") or "").strip()
                    if not name:
                        continue
                    ex = db.query(Company).filter(
                        func.lower(Company.name) == name.lower()
                    ).first()
                    if ex:
                        stats["skipped"] += 1
                        continue
                    db.add(Company(
                        name=name,
                        website=ld.get("website"),
                        description=ld.get("description"),
                        industry=ld.get("industry"),
                        country=ld.get("country"),
                        city=ld.get("city"),
                        phone=ld.get("phone"),
                        ai_lead_score=ld.get("ai_lead_score", 50),
                        buying_intent_score=ld.get("buying_intent_score", 50),
                        created_at=datetime.utcnow(),
                    ))
                    stats["added"] += 1
                db.commit()
                stats["finished_at"] = datetime.utcnow().isoformat()

                # Save log
                logs = _load_logs()
                logs.insert(0, {**stats, "industries": industries, "countries": countries})
                with open(LOGS_PATH, "w") as f:
                    json.dump(logs[:30], f, indent=2)

            except Exception as e:
                db.rollback()
                print(f"[Discovery BG] Error: {e}")
            finally:
                db.close()

        background_tasks.add_task(_run)
        return {
            "message":    "Discovery started in background (Celery unavailable)",
            "industries": industries,
            "countries":  countries,
        }
