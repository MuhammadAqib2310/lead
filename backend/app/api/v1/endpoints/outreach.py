"""
Email Outreach Tracker Endpoints
"""
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.core.database import get_db, Base, engine
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.outreach import OutreachEmail

Base.metadata.create_all(bind=engine)
router = APIRouter()


class CreateOutreach(BaseModel):
    company_id:    int
    contact_name:  Optional[str] = None
    contact_email: Optional[str] = None
    subject:       str
    body:          str
    email_type:    str = "cold"
    follow_up_date:Optional[str] = None
    notes:         Optional[str] = None


class UpdateOutreach(BaseModel):
    status:        Optional[str] = None
    notes:         Optional[str] = None
    follow_up_date:Optional[str] = None


@router.get("/")
def get_outreach(db: Session = Depends(get_db),
                 current_user: User = Depends(get_current_active_user)):
    emails = db.query(OutreachEmail)\
               .filter(OutreachEmail.user_id == current_user.id)\
               .order_by(OutreachEmail.created_at.desc())\
               .limit(100).all()
    return [
        {
            "id":            e.id,
            "company_id":    e.company_id,
            "company_name":  e.company.name if e.company else "",
            "contact_name":  e.contact_name,
            "contact_email": e.contact_email,
            "subject":       e.subject,
            "status":        e.status,
            "email_type":    e.email_type,
            "sent_at":       e.sent_at,
            "follow_up_date":e.follow_up_date,
            "notes":         e.notes,
            "created_at":    e.created_at,
        }
        for e in emails
    ]


@router.get("/stats")
def outreach_stats(db: Session = Depends(get_db),
                   current_user: User = Depends(get_current_active_user)):
    q = db.query(OutreachEmail).filter(OutreachEmail.user_id == current_user.id)
    return {
        "total":    q.count(),
        "sent":     q.filter(OutreachEmail.status == "sent").count(),
        "replied":  q.filter(OutreachEmail.status == "replied").count(),
        "draft":    q.filter(OutreachEmail.status == "draft").count(),
        "bounced":  q.filter(OutreachEmail.status == "bounced").count(),
    }


@router.post("/", status_code=201)
def create_outreach(body: CreateOutreach, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_active_user)):
    e = OutreachEmail(
        user_id=current_user.id,
        company_id=body.company_id,
        contact_name=body.contact_name,
        contact_email=body.contact_email,
        subject=body.subject,
        body=body.body,
        email_type=body.email_type,
        notes=body.notes,
        status="draft",
    )
    if body.follow_up_date:
        try:
            e.follow_up_date = datetime.fromisoformat(body.follow_up_date)
        except Exception:
            pass
    db.add(e)
    db.commit()
    db.refresh(e)
    return {"id": e.id, "message": "Email saved"}


@router.put("/{email_id}/send")
def mark_sent(email_id: int, db: Session = Depends(get_db),
              current_user: User = Depends(get_current_active_user)):
    e = db.query(OutreachEmail).filter(
        OutreachEmail.id == email_id, OutreachEmail.user_id == current_user.id
    ).first()
    if not e: raise HTTPException(404, "Not found")
    e.status = "sent"
    e.sent_at = datetime.utcnow()
    db.commit()
    return {"message": "Marked as sent"}


@router.put("/{email_id}")
def update_outreach(email_id: int, body: UpdateOutreach,
                    db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_active_user)):
    e = db.query(OutreachEmail).filter(
        OutreachEmail.id == email_id, OutreachEmail.user_id == current_user.id
    ).first()
    if not e: raise HTTPException(404, "Not found")
    if body.status:
        e.status = body.status
        if body.status == "replied": e.replied_at = datetime.utcnow()
    if body.notes is not None: e.notes = body.notes
    if body.follow_up_date:
        try: e.follow_up_date = datetime.fromisoformat(body.follow_up_date)
        except Exception: pass
    db.commit()
    return {"message": "Updated"}


@router.delete("/{email_id}")
def delete_outreach(email_id: int, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_active_user)):
    e = db.query(OutreachEmail).filter(
        OutreachEmail.id == email_id, OutreachEmail.user_id == current_user.id
    ).first()
    if e:
        db.delete(e)
        db.commit()
    return {"message": "Deleted"}
