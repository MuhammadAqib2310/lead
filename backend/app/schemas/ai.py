"""
AI Feature Schemas
"""
from typing import Optional
from pydantic import BaseModel


class ColdEmailRequest(BaseModel):
    company_id: int
    contact_name: Optional[str] = None
    sender_name: str
    sender_company: str
    value_proposition: Optional[str] = None


class ColdEmailResponse(BaseModel):
    subject: str
    body: str
    personalized_first_line: str


class FollowUpEmailRequest(BaseModel):
    company_id: int
    original_email_subject: str
    days_since_original: int = 3
    contact_name: Optional[str] = None
    sender_name: str


class FollowUpEmailResponse(BaseModel):
    subject: str
    body: str


class CompanySummaryRequest(BaseModel):
    company_id: int


class CompanySummaryResponse(BaseModel):
    summary: str
    key_insights: list
    talking_points: list


class AIScoreRequest(BaseModel):
    company_id: int


class AIScoreResponse(BaseModel):
    ai_lead_score: float
    buying_intent_score: float
    score_breakdown: dict
    recommendation: str
