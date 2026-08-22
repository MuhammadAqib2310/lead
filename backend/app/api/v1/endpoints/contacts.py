"""
Contact / People Search Endpoint
Search decision makers (CEOs, CTOs, VPs) directly
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, and_
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.contact import Contact
from app.models.company import Company
import math

router = APIRouter()


@router.get("/search")
def search_contacts(
    keyword:     str = Query(None),
    job_title:   str = Query(None),
    seniority:   str = Query(None),
    department:  str = Query(None),
    country:     str = Query(None),
    industry:    str = Query(None),
    decision_maker_only: bool = Query(False),
    page:        int = Query(1, ge=1),
    page_size:   int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(Contact).join(Company, Contact.company_id == Company.id)
    filters = []

    if keyword:
        filters.append(or_(
            Contact.full_name.ilike(f"%{keyword}%"),
            Contact.job_title.ilike(f"%{keyword}%"),
            Contact.email.ilike(f"%{keyword}%"),
            Company.name.ilike(f"%{keyword}%"),
        ))
    if job_title:
        filters.append(Contact.job_title.ilike(f"%{job_title}%"))
    if seniority:
        filters.append(Contact.seniority.ilike(f"%{seniority}%"))
    if department:
        filters.append(Contact.department.ilike(f"%{department}%"))
    if country:
        filters.append(Company.country.ilike(f"%{country}%"))
    if industry:
        filters.append(Company.industry.ilike(f"%{industry}%"))
    if decision_maker_only:
        filters.append(Contact.is_decision_maker == 1)

    if filters:
        query = query.filter(and_(*filters))

    total   = query.count()
    results = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "total":       total,
        "page":        page,
        "page_size":   page_size,
        "total_pages": math.ceil(total / page_size) if total else 0,
        "results": [
            {
                "id":               c.id,
                "full_name":        c.full_name,
                "first_name":       c.first_name,
                "last_name":        c.last_name,
                "job_title":        c.job_title,
                "email":            c.email,
                "phone":            c.phone,
                "linkedin":         c.linkedin,
                "seniority":        c.seniority,
                "department":       c.department,
                "is_decision_maker":c.is_decision_maker,
                "company": {
                    "id":       c.company.id,
                    "name":     c.company.name,
                    "industry": c.company.industry,
                    "country":  c.company.country,
                    "city":     c.company.city,
                    "website":  c.company.website,
                } if c.company else None,
            }
            for c in results
        ],
    }


@router.get("/titles")
def get_common_titles(db: Session = Depends(get_db),
                      current_user: User = Depends(get_current_active_user)):
    """Return list of common job titles for autocomplete"""
    from sqlalchemy import func, distinct
    titles = db.query(Contact.job_title)\
               .filter(Contact.job_title != None)\
               .group_by(Contact.job_title)\
               .order_by(func.count(Contact.job_title).desc())\
               .limit(50).all()
    return [t[0] for t in titles if t[0]]
