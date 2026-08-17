"""
Dashboard Endpoints
"""
from datetime import datetime, date
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.company import Company
from app.models.search import Search
from app.models.saved_list import SavedList, saved_list_companies
from app.models.export import Export
from app.models.favorite import Favorite
from app.models.api_usage import APIUsage
from app.schemas.dashboard import DashboardResponse, DashboardStats

router = APIRouter()


@router.get("/", response_model=DashboardResponse)
def get_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    today = date.today()

    # Total leads in DB
    total_leads = db.query(Company).count()

    # Searches today
    today_searches = db.query(Search).filter(
        Search.user_id == current_user.id,
        func.date(Search.created_at) == today,
    ).count()

    # Saved leads count
    saved_count = db.query(saved_list_companies).join(
        SavedList, SavedList.id == saved_list_companies.c.saved_list_id
    ).filter(SavedList.user_id == current_user.id).count()

    # Export count
    export_count = db.query(Export).filter(Export.user_id == current_user.id).count()

    # Total searches by user
    total_searches = db.query(Search).filter(Search.user_id == current_user.id).count()

    # Favorites
    favorites_count = db.query(Favorite).filter(Favorite.user_id == current_user.id).count()

    # API calls today
    api_today = db.query(APIUsage).filter(
        APIUsage.user_id == current_user.id,
        func.date(APIUsage.created_at) == today,
    ).count()

    # API calls this month
    api_month = db.query(APIUsage).filter(
        APIUsage.user_id == current_user.id,
        func.extract("month", APIUsage.created_at) == today.month,
        func.extract("year", APIUsage.created_at) == today.year,
    ).count()

    # Top keywords
    top_keywords = (
        db.query(Search.keyword, func.count(Search.id).label("count"))
        .filter(Search.user_id == current_user.id, Search.keyword.isnot(None))
        .group_by(Search.keyword)
        .order_by(func.count(Search.id).desc())
        .limit(5)
        .all()
    )

    # Recent searches
    recent = (
        db.query(Search)
        .filter(Search.user_id == current_user.id)
        .order_by(Search.created_at.desc())
        .limit(5)
        .all()
    )

    # Leads by industry
    by_industry = (
        db.query(Company.industry, func.count(Company.id).label("count"))
        .filter(Company.industry.isnot(None))
        .group_by(Company.industry)
        .order_by(func.count(Company.id).desc())
        .limit(8)
        .all()
    )

    # Leads by country
    by_country = (
        db.query(Company.country, func.count(Company.id).label("count"))
        .filter(Company.country.isnot(None))
        .group_by(Company.country)
        .order_by(func.count(Company.id).desc())
        .limit(8)
        .all()
    )

    # Monthly search trend (last 6 months)
    monthly = (
        db.query(
            func.extract("month", Search.created_at).label("month"),
            func.extract("year", Search.created_at).label("year"),
            func.count(Search.id).label("count"),
        )
        .filter(Search.user_id == current_user.id)
        .group_by("year", "month")
        .order_by("year", "month")
        .limit(6)
        .all()
    )

    return DashboardResponse(
        stats=DashboardStats(
            total_leads=total_leads,
            today_leads=today_searches,
            saved_leads=saved_count,
            export_count=export_count,
            total_searches=total_searches,
            api_calls_today=api_today,
            api_calls_month=api_month,
            favorites_count=favorites_count,
        ),
        top_searches=[{"keyword": k, "count": c} for k, c in top_keywords],
        recent_searches=[{"id": s.id, "keyword": s.keyword or "", "result_count": s.result_count,
                          "created_at": s.created_at.isoformat()} for s in recent],
        leads_by_industry=[{"industry": i, "count": c} for i, c in by_industry],
        leads_by_country=[{"country": co, "count": c} for co, c in by_country],
        monthly_searches=[{"month": int(m), "year": int(y), "count": c} for m, y, c in monthly],
    )
