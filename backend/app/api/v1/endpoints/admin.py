"""
Admin Panel Endpoints
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db
from app.core.deps import get_current_superuser
from app.models.user import User
from app.models.company import Company
from app.models.search import Search
from app.models.export import Export
from app.models.subscription import Subscription, Payment
from app.models.api_usage import APIUsage, Log
from app.schemas.user import UserResponse

router = APIRouter()


@router.get("/stats")
def admin_stats(db: Session = Depends(get_db), _: User = Depends(get_current_superuser)):
    return {
        "total_users": db.query(User).count(),
        "active_users": db.query(User).filter(User.is_active == True).count(),
        "total_companies": db.query(Company).count(),
        "total_searches": db.query(Search).count(),
        "total_exports": db.query(Export).count(),
        "paying_users": db.query(Subscription).filter(Subscription.plan != "free").count(),
        "total_revenue": db.query(func.sum(Payment.amount)).filter(Payment.status == "succeeded").scalar() or 0,
    }


@router.get("/users")
def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20),
    search: str = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_superuser),
):
    q = db.query(User)
    if search:
        q = q.filter(User.email.ilike(f"%{search}%"))
    total = q.count()
    users = q.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {
        "total": total,
        "results": [
            {
                "id": u.id, "email": u.email, "full_name": u.full_name,
                "role": u.role, "is_active": u.is_active, "is_verified": u.is_verified,
                "created_at": u.created_at, "last_login": u.last_login,
                "plan": u.subscription.plan if u.subscription else "free",
            }
            for u in users
        ],
    }


@router.put("/users/{user_id}/toggle-active")
def toggle_user_active(user_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_superuser)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = not user.is_active
    db.commit()
    return {"id": user.id, "is_active": user.is_active}


@router.get("/api-usage")
def api_usage_report(db: Session = Depends(get_db), _: User = Depends(get_current_superuser)):
    usage = (
        db.query(APIUsage.endpoint, func.count(APIUsage.id).label("count"),
                 func.avg(APIUsage.response_time_ms).label("avg_ms"))
        .group_by(APIUsage.endpoint)
        .order_by(func.count(APIUsage.id).desc())
        .limit(20)
        .all()
    )
    return [{"endpoint": e, "count": c, "avg_response_ms": round(a or 0, 2)} for e, c, a in usage]


@router.get("/payments")
def list_payments(db: Session = Depends(get_db), _: User = Depends(get_current_superuser)):
    payments = db.query(Payment).order_by(Payment.created_at.desc()).limit(50).all()
    return [{"id": p.id, "user_id": p.user_id, "amount": p.amount, "currency": p.currency,
             "status": p.status, "plan": p.plan, "created_at": p.created_at} for p in payments]


@router.get("/subscriptions")
def list_subscriptions(db: Session = Depends(get_db), _: User = Depends(get_current_superuser)):
    subs = db.query(Subscription).order_by(Subscription.created_at.desc()).limit(100).all()
    return [{"id": s.id, "user_id": s.user_id, "plan": s.plan, "status": s.status,
             "searches_used": s.searches_used, "exports_used": s.exports_used,
             "current_period_end": s.current_period_end} for s in subs]


@router.get("/logs")
def get_logs(
    level: str = Query(None),
    limit: int = Query(100),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_superuser),
):
    q = db.query(Log)
    if level:
        q = q.filter(Log.level == level.upper())
    logs = q.order_by(Log.created_at.desc()).limit(limit).all()
    return [{"id": l.id, "level": l.level, "message": l.message,
             "module": l.module, "created_at": l.created_at} for l in logs]
