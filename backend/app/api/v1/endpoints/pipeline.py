"""
Lead Pipeline Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.pipeline import PipelineLead
from app.models.company import Company
from app.core.database import Base
from app.core.database import engine

# Create table if not exists
Base.metadata.create_all(bind=engine)

router = APIRouter()

STAGES = ["new", "contacted", "interested", "proposal", "closed_won", "closed_lost"]


class AddToPipeline(BaseModel):
    company_id: int
    stage:      str = "new"
    notes:      Optional[str] = None


class UpdateStage(BaseModel):
    stage: str
    notes: Optional[str] = None


@router.get("/")
def get_pipeline(db: Session = Depends(get_db),
                 current_user: User = Depends(get_current_active_user)):
    leads = db.query(PipelineLead).filter(
        PipelineLead.user_id == current_user.id
    ).order_by(PipelineLead.position).all()

    # Group by stage
    board: dict = {s: [] for s in STAGES}
    for lead in leads:
        company = lead.company
        if lead.stage in board:
            board[lead.stage].append({
                "id":         lead.id,
                "company_id": lead.company_id,
                "name":       company.name if company else "Unknown",
                "industry":   company.industry if company else "",
                "country":    company.country if company else "",
                "email":      company.email if company else "",
                "website":    company.website if company else "",
                "ai_score":   company.ai_lead_score if company else 0,
                "stage":      lead.stage,
                "notes":      lead.notes,
                "created_at": lead.created_at,
            })
    return board


@router.post("/")
def add_to_pipeline(body: AddToPipeline, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_active_user)):
    if body.stage not in STAGES:
        raise HTTPException(400, f"Invalid stage. Use: {STAGES}")

    existing = db.query(PipelineLead).filter(
        PipelineLead.user_id    == current_user.id,
        PipelineLead.company_id == body.company_id,
    ).first()

    if existing:
        existing.stage = body.stage
        if body.notes: existing.notes = body.notes
        db.commit()
        return {"message": "Stage updated", "id": existing.id}

    pl = PipelineLead(
        user_id=current_user.id,
        company_id=body.company_id,
        stage=body.stage,
        notes=body.notes,
    )
    db.add(pl)
    db.commit()
    db.refresh(pl)
    return {"message": "Added to pipeline", "id": pl.id}


@router.put("/{lead_id}")
def update_stage(lead_id: int, body: UpdateStage,
                 db: Session = Depends(get_db),
                 current_user: User = Depends(get_current_active_user)):
    pl = db.query(PipelineLead).filter(
        PipelineLead.id      == lead_id,
        PipelineLead.user_id == current_user.id,
    ).first()
    if not pl:
        raise HTTPException(404, "Not found")
    if body.stage not in STAGES:
        raise HTTPException(400, f"Invalid stage")
    pl.stage = body.stage
    if body.notes is not None:
        pl.notes = body.notes
    db.commit()
    return {"message": "Updated"}


@router.delete("/{lead_id}")
def remove_from_pipeline(lead_id: int, db: Session = Depends(get_db),
                          current_user: User = Depends(get_current_active_user)):
    pl = db.query(PipelineLead).filter(
        PipelineLead.id      == lead_id,
        PipelineLead.user_id == current_user.id,
    ).first()
    if pl:
        db.delete(pl)
        db.commit()
    return {"message": "Removed"}
