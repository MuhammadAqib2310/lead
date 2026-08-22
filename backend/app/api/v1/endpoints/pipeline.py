"""
Lead Pipeline Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.pipeline import PipelineLead
from app.models.company import Company
from app.core.database import Base
from app.core.database import engine
from app.core.notify import create_notification

# Create table if not exists
Base.metadata.create_all(bind=engine)

router = APIRouter()

STAGES = ["new", "contacted", "interested", "proposal", "closed_won", "closed_lost"]

STAGE_LABELS = {
    "new": "New Leads",
    "contacted": "Contacted",
    "interested": "Interested",
    "proposal": "Proposal Sent",
    "closed_won": "Closed Won",
    "closed_lost": "Closed Lost",
}


class AddToPipeline(BaseModel):
    company_id: int
    stage:      str = "new"
    notes:      Optional[str] = None


class UpdateStage(BaseModel):
    stage: str
    notes: Optional[str] = None


class ReorderBody(BaseModel):
    stage: str
    ordered_ids: List[int]  # pipeline lead IDs in new order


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
                "city":       company.city if company else "",
                "email":      company.email if company else "",
                "website":    company.website if company else "",
                "linkedin":   company.linkedin if company else "",
                "employee_range": company.employee_range if company else "",
                "revenue_range":  company.revenue_range if company else "",
                "ai_score":   company.ai_lead_score if company else 0,
                "stage":      lead.stage,
                "notes":      lead.notes,
                "position":   lead.position,
                "created_at": lead.created_at,
            })
    return board


@router.get("/stats")
def get_pipeline_stats(db: Session = Depends(get_db),
                        current_user: User = Depends(get_current_active_user)):
    leads = db.query(PipelineLead).filter(PipelineLead.user_id == current_user.id).all()
    stats = {s: 0 for s in STAGES}
    for lead in leads:
        if lead.stage in stats:
            stats[lead.stage] += 1
    return {
        "total": len(leads),
        "by_stage": stats,
        "win_rate": round(
            (stats["closed_won"] / max(stats["closed_won"] + stats["closed_lost"], 1)) * 100, 1
        ),
    }


@router.post("/")
def add_to_pipeline(body: AddToPipeline, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_active_user)):
    if body.stage not in STAGES:
        raise HTTPException(400, f"Invalid stage. Use: {STAGES}")

    existing = db.query(PipelineLead).filter(
        PipelineLead.user_id    == current_user.id,
        PipelineLead.company_id == body.company_id,
    ).first()

    company = db.query(Company).filter(Company.id == body.company_id).first()
    company_name = company.name if company else f"Company #{body.company_id}"

    if existing:
        old_stage = existing.stage
        existing.stage = body.stage
        if body.notes:
            existing.notes = body.notes
        db.commit()
        if old_stage != body.stage:
            create_notification(
                db, current_user.id,
                title="Pipeline Stage Updated",
                message=f"{company_name} moved to {STAGE_LABELS.get(body.stage, body.stage)}",
                type="info",
                link="/dashboard/pipeline",
            )
        return {"message": "Stage updated", "id": existing.id}

    # Get max position in this stage
    max_pos = db.query(PipelineLead).filter(
        PipelineLead.user_id == current_user.id,
        PipelineLead.stage   == body.stage,
    ).count()

    pl = PipelineLead(
        user_id=current_user.id,
        company_id=body.company_id,
        stage=body.stage,
        notes=body.notes,
        position=max_pos,
    )
    db.add(pl)
    db.commit()
    db.refresh(pl)

    create_notification(
        db, current_user.id,
        title="Lead Added to Pipeline",
        message=f"{company_name} added to {STAGE_LABELS.get(body.stage, body.stage)}",
        type="success",
        link="/dashboard/pipeline",
    )
    return {"message": "Added to pipeline", "id": pl.id}


@router.put("/reorder")
def reorder_stage(body: ReorderBody, db: Session = Depends(get_db),
                  current_user: User = Depends(get_current_active_user)):
    """Update position of cards within a stage (for drag-and-drop)"""
    for idx, lead_id in enumerate(body.ordered_ids):
        pl = db.query(PipelineLead).filter(
            PipelineLead.id      == lead_id,
            PipelineLead.user_id == current_user.id,
        ).first()
        if pl:
            pl.stage    = body.stage
            pl.position = idx
    db.commit()
    return {"message": "Reordered"}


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
        raise HTTPException(400, "Invalid stage")

    old_stage    = pl.stage
    company      = db.query(Company).filter(Company.id == pl.company_id).first()
    company_name = company.name if company else f"Lead #{lead_id}"

    pl.stage = body.stage
    if body.notes is not None:
        pl.notes = body.notes

    # Update position to end of new stage
    if old_stage != body.stage:
        new_pos = db.query(PipelineLead).filter(
            PipelineLead.user_id == current_user.id,
            PipelineLead.stage   == body.stage,
        ).count()
        pl.position = new_pos

    db.commit()

    if old_stage != body.stage:
        create_notification(
            db, current_user.id,
            title="Pipeline Stage Changed",
            message=f"{company_name} moved from {STAGE_LABELS.get(old_stage, old_stage)} → {STAGE_LABELS.get(body.stage, body.stage)}",
            type="info",
            link="/dashboard/pipeline",
        )
        if body.stage == "closed_won":
            create_notification(
                db, current_user.id,
                title="🎉 Deal Closed Won!",
                message=f"Congratulations! {company_name} is now Closed Won.",
                type="success",
                link="/dashboard/pipeline",
            )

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
