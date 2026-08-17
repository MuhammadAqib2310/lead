"""
AI Feature Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.company import Company
from app.models.subscription import Subscription
from app.schemas.ai import (
    ColdEmailRequest, ColdEmailResponse,
    FollowUpEmailRequest, FollowUpEmailResponse,
    CompanySummaryRequest, CompanySummaryResponse,
    AIScoreRequest, AIScoreResponse,
)
from app.services.ai_service import (
    generate_cold_email, generate_followup_email,
    generate_company_summary, calculate_ai_scores,
)

router = APIRouter()


def check_ai_limit(user_id: int, db: Session):
    sub = db.query(Subscription).filter(Subscription.user_id == user_id).first()
    if sub and sub.ai_used >= sub.monthly_ai_limit:
        raise HTTPException(status_code=429, detail="Monthly AI credit limit reached. Please upgrade your plan.")
    if sub:
        sub.ai_used += 1
        db.commit()


def get_company_or_404(company_id: int, db: Session) -> Company:
    c = db.query(Company).filter(Company.id == company_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Company not found")
    return c


@router.post("/cold-email", response_model=ColdEmailResponse)
def cold_email(body: ColdEmailRequest, db: Session = Depends(get_db),
               current_user: User = Depends(get_current_active_user)):
    check_ai_limit(current_user.id, db)
    company = get_company_or_404(body.company_id, db)
    result = generate_cold_email(
        company_name=company.name,
        industry=company.industry or "your industry",
        contact_name=body.contact_name,
        sender_name=body.sender_name,
        sender_company=body.sender_company,
        value_proposition=body.value_proposition,
    )
    return ColdEmailResponse(**result)


@router.post("/follow-up-email", response_model=FollowUpEmailResponse)
def followup_email(body: FollowUpEmailRequest, db: Session = Depends(get_db),
                   current_user: User = Depends(get_current_active_user)):
    check_ai_limit(current_user.id, db)
    company = get_company_or_404(body.company_id, db)
    result = generate_followup_email(
        company_name=company.name,
        original_subject=body.original_email_subject,
        days_since=body.days_since_original,
        contact_name=body.contact_name,
        sender_name=body.sender_name,
    )
    return FollowUpEmailResponse(**result)


@router.post("/company-summary", response_model=CompanySummaryResponse)
def company_summary(body: CompanySummaryRequest, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_active_user)):
    check_ai_limit(current_user.id, db)
    company = get_company_or_404(body.company_id, db)
    result = generate_company_summary(
        company_name=company.name,
        industry=company.industry or "",
        description=company.description or "",
        employee_count=company.employee_count,
        revenue_range=company.revenue_range,
    )
    if "summary" in result:
        company.company_summary = result["summary"]
        db.commit()
    return CompanySummaryResponse(**result)


@router.post("/score", response_model=AIScoreResponse)
def ai_score(body: AIScoreRequest, db: Session = Depends(get_db),
             current_user: User = Depends(get_current_active_user)):
    check_ai_limit(current_user.id, db)
    company = get_company_or_404(body.company_id, db)
    result = calculate_ai_scores(
        company_name=company.name,
        industry=company.industry or "",
        employee_count=company.employee_count,
        revenue_range=company.revenue_range,
        description=company.description,
        technologies=company.technologies,
    )
    company.ai_lead_score = result.get("ai_lead_score", 0)
    company.buying_intent_score = result.get("buying_intent_score", 0)
    db.commit()
    return AIScoreResponse(**result)


# --- AI Lead Qualification ---
from pydantic import BaseModel as PydanticBase
from typing import List as TypingList


class QualifyLeadsRequest(PydanticBase):
    criteria: str
    company_ids: TypingList[int] = []
    industry: str = ""
    country: str = ""
    employee_min: int = 0
    limit: int = 20


class QualifiedLead(PydanticBase):
    id: int
    name: str
    industry: str = ""
    country: str = ""
    employee_count: int = 0
    score: float
    match_reason: str
    qualified: bool


@router.post("/qualify-leads")
def qualify_leads(body: QualifyLeadsRequest, db: Session = Depends(get_db),
                  current_user: User = Depends(get_current_active_user)):
    """AI-powered lead qualification: user describes criteria → AI scores & ranks leads"""
    from app.services.ai_service import ai_qualify_leads
    check_ai_limit(current_user.id, db)

    query = db.query(Company)
    if body.company_ids:
        query = query.filter(Company.id.in_(body.company_ids))
    else:
        if body.industry:
            query = query.filter(Company.industry.ilike(f"%{body.industry}%"))
        if body.country:
            query = query.filter(Company.country.ilike(f"%{body.country}%"))
        if body.employee_min:
            query = query.filter(Company.employee_count >= body.employee_min)
    
    companies = query.limit(body.limit).all()
    if not companies:
        return {"qualified_leads": [], "total": 0, "criteria": body.criteria}

    companies_data = [{
        "id": c.id, "name": c.name, "industry": c.industry or "",
        "employee_count": c.employee_count or 0, "country": c.country or "",
        "revenue_range": c.revenue_range, "description": c.description,
    } for c in companies]

    scores = ai_qualify_leads(body.criteria, companies_data)
    
    # Map scores back to companies
    score_map = {s["id"]: s for s in scores}
    result = []
    for c in companies:
        score_data = score_map.get(c.id, {"score": 50, "match_reason": "", "qualified": True})
        result.append({
            "id": c.id,
            "name": c.name,
            "industry": c.industry or "",
            "country": c.country or "",
            "employee_count": c.employee_count or 0,
            "score": score_data.get("score", 50),
            "match_reason": score_data.get("match_reason", ""),
            "qualified": score_data.get("qualified", True),
        })
    
    result.sort(key=lambda x: x["score"], reverse=True)
    return {"qualified_leads": result, "total": len(result), "criteria": body.criteria}
