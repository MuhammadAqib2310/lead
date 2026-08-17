"""
Saved List Schemas
"""
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class SavedListCreate(BaseModel):
    name: str
    description: Optional[str] = None
    color: Optional[str] = "#3B82F6"
    icon: Optional[str] = "list"


class SavedListUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None
    icon: Optional[str] = None


class SavedListResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    color: str
    icon: str
    lead_count: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AddLeadsToList(BaseModel):
    company_ids: List[int]
