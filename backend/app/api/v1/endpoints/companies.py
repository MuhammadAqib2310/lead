"""
Company Detail Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.company import Company
from app.models.contact import Contact
from app.schemas.company import CompanyResponse, CompanyCreate

router = APIRouter()


@router.get("/{company_id}", response_model=CompanyResponse)
def get_company(company_id: int, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_active_user)):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return company


@router.get("/{company_id}/contacts")
def get_decision_makers(company_id: int, db: Session = Depends(get_db),
                         current_user: User = Depends(get_current_active_user)):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    contacts = db.query(Contact).filter(Contact.company_id == company_id).all()
    return [
        {
            "id": c.id,
            "full_name": c.full_name,
            "job_title": c.job_title,
            "email": c.email,
            "phone": c.phone,
            "linkedin": c.linkedin,
            "department": c.department,
            "seniority": c.seniority,
            "is_decision_maker": c.is_decision_maker,
        }
        for c in contacts
    ]


@router.post("/", response_model=CompanyResponse, status_code=201)
def create_company(company_in: CompanyCreate, db: Session = Depends(get_db),
                   current_user: User = Depends(get_current_active_user)):
    """Create a company lead — available to all users (e.g. from Chrome extension)"""
    # Check for duplicate by website or name+email
    if company_in.website:
        existing = db.query(Company).filter(
            Company.website == company_in.website
        ).first()
        if existing:
            return existing  # Return existing instead of error (idempotent)
    company = Company(**company_in.dict(exclude_unset=True))
    db.add(company)
    db.commit()
    db.refresh(company)
    return company
