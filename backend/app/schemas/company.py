"""
Company / Lead Schemas
"""
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class ContactBase(BaseModel):
    full_name: Optional[str] = None
    job_title: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    linkedin: Optional[str] = None
    department: Optional[str] = None
    seniority: Optional[str] = None
    is_decision_maker: Optional[int] = 0


class ContactResponse(ContactBase):
    id: int
    company_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class CompanyBase(BaseModel):
    name: str
    website: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    linkedin: Optional[str] = None
    facebook: Optional[str] = None
    instagram: Optional[str] = None
    twitter: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    postal_code: Optional[str] = None
    industry: Optional[str] = None
    employee_count: Optional[int] = None
    employee_range: Optional[str] = None
    revenue: Optional[float] = None
    revenue_range: Optional[str] = None
    company_size: Optional[str] = None
    description: Optional[str] = None
    founded_year: Optional[int] = None


class CompanyCreate(CompanyBase):
    pass


class CompanyResponse(CompanyBase):
    id: int
    ai_lead_score: Optional[float] = None
    buying_intent_score: Optional[float] = None
    company_summary: Optional[str] = None
    contacts: List[ContactResponse] = []
    created_at: datetime

    class Config:
        from_attributes = True


class CompanyListResponse(BaseModel):
    id: int
    name: str
    website: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    industry: Optional[str] = None
    employee_range: Optional[str] = None
    revenue_range: Optional[str] = None
    ai_lead_score: Optional[float] = None
    buying_intent_score: Optional[float] = None

    class Config:
        from_attributes = True


class SearchFilters(BaseModel):
    keyword: Optional[str] = None
    industry: Optional[str] = None
    country: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    zip_code: Optional[str] = None
    company_size: Optional[str] = None
    revenue_range: Optional[str] = None
    employee_min: Optional[int] = None
    employee_max: Optional[int] = None
    page: int = 1
    page_size: int = 20
    sort_by: Optional[str] = "name"
    sort_order: Optional[str] = "asc"


class PaginatedCompanyResponse(BaseModel):
    total: int
    page: int
    page_size: int
    total_pages: int
    results: List[CompanyListResponse]
