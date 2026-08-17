"""
Dashboard Schemas
"""
from typing import List
from pydantic import BaseModel


class DashboardStats(BaseModel):
    total_leads: int
    today_leads: int
    saved_leads: int
    export_count: int
    total_searches: int
    api_calls_today: int
    api_calls_month: int
    favorites_count: int


class SearchAnalyticsItem(BaseModel):
    keyword: str
    count: int


class RecentSearch(BaseModel):
    id: int
    keyword: str
    result_count: int
    created_at: str


class DashboardResponse(BaseModel):
    stats: DashboardStats
    top_searches: List[SearchAnalyticsItem]
    recent_searches: List[RecentSearch]
    leads_by_industry: List[dict]
    leads_by_country: List[dict]
    monthly_searches: List[dict]
