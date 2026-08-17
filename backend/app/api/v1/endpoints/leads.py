"""
Lead Search Endpoints
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.company import Company
from app.models.search import Search
from app.models.subscription import Subscription
from app.schemas.company import SearchFilters, PaginatedCompanyResponse, CompanyListResponse
from fastapi import HTTPException
import math

router = APIRouter()


def check_search_limit(user_id: int, db: Session):
    sub = db.query(Subscription).filter(Subscription.user_id == user_id).first()
    if sub and sub.searches_used >= sub.monthly_search_limit:
        raise HTTPException(status_code=429, detail="Monthly search limit reached. Please upgrade your plan.")
    if sub:
        sub.searches_used += 1
        db.commit()


@router.get("/search", response_model=PaginatedCompanyResponse)
def search_leads(
    keyword: str = Query(None),
    industry: str = Query(None),
    country: str = Query(None),
    state: str = Query(None),
    city: str = Query(None),
    zip_code: str = Query(None),
    company_size: str = Query(None),
    revenue_range: str = Query(None),
    employee_min: int = Query(None),
    employee_max: int = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort_by: str = Query("name"),
    sort_order: str = Query("asc"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    check_search_limit(current_user.id, db)

    query = db.query(Company)
    filters = []

    if keyword:
        filters.append(or_(
            Company.name.ilike(f"%{keyword}%"),
            Company.description.ilike(f"%{keyword}%"),
            Company.industry.ilike(f"%{keyword}%"),
            Company.email.ilike(f"%{keyword}%"),
        ))
    if industry:
        filters.append(Company.industry.ilike(f"%{industry}%"))
    if country:
        filters.append(Company.country.ilike(f"%{country}%"))
    if state:
        filters.append(Company.state.ilike(f"%{state}%"))
    if city:
        filters.append(Company.city.ilike(f"%{city}%"))
    if zip_code:
        filters.append(Company.postal_code == zip_code)
    if company_size:
        filters.append(Company.company_size == company_size)
    if revenue_range:
        filters.append(Company.revenue_range == revenue_range)
    if employee_min is not None:
        filters.append(Company.employee_count >= employee_min)
    if employee_max is not None:
        filters.append(Company.employee_count <= employee_max)

    if filters:
        query = query.filter(and_(*filters))

    # Sorting
    sort_col = getattr(Company, sort_by, Company.name)
    if sort_order == "desc":
        query = query.order_by(sort_col.desc())
    else:
        query = query.order_by(sort_col.asc())

    total = query.count()
    results = query.offset((page - 1) * page_size).limit(page_size).all()

    # Save search history
    search = Search(
        user_id=current_user.id,
        keyword=keyword,
        industry=industry,
        country=country,
        state=state,
        city=city,
        zip_code=zip_code,
        company_size=company_size,
        revenue_range=revenue_range,
        employee_count_min=employee_min,
        employee_count_max=employee_max,
        result_count=total,
        query={
            "keyword": keyword, "industry": industry, "country": country,
            "state": state, "city": city,
        },
    )
    db.add(search)
    db.commit()

    return PaginatedCompanyResponse(
        total=total,
        page=page,
        page_size=page_size,
        total_pages=math.ceil(total / page_size) if total else 0,
        results=[CompanyListResponse.from_orm(c) for c in results],
    )
