"""
Team Collaboration Endpoints
"""
import secrets
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.team import Team, TeamMember, TeamRole, LeadNote, LeadAssignment, ActivityLog
from app.models.user import User

router = APIRouter()


# --- Schemas ---
class TeamCreate(BaseModel):
    name: str
    description: Optional[str] = None


class TeamResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    owner_id: int
    invite_code: str
    member_count: int
    created_at: datetime

    class Config:
        from_attributes = True


class MemberResponse(BaseModel):
    id: int
    user_id: int
    email: str
    full_name: Optional[str]
    role: str
    joined_at: datetime

    class Config:
        from_attributes = True


class NoteCreate(BaseModel):
    content: str


class NoteResponse(BaseModel):
    id: int
    company_id: int
    user_id: int
    author_name: Optional[str]
    content: str
    created_at: datetime

    class Config:
        from_attributes = True


class AssignLeadRequest(BaseModel):
    assigned_to_id: int
    notes: Optional[str] = None


class LogActivity(BaseModel):
    action: str
    entity_type: Optional[str] = None
    entity_id: Optional[int] = None
    description: Optional[str] = None


# --- Team CRUD ---
@router.post("/", response_model=TeamResponse)
def create_team(body: TeamCreate, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_active_user)):
    team = Team(
        name=body.name,
        description=body.description,
        owner_id=current_user.id,
        invite_code=secrets.token_urlsafe(16),
    )
    db.add(team)
    db.flush()
    # Owner is also a member
    member = TeamMember(team_id=team.id, user_id=current_user.id, role=TeamRole.owner)
    db.add(member)
    db.commit()
    db.refresh(team)
    return _team_response(team, db)


@router.get("/", response_model=List[TeamResponse])
def get_my_teams(db: Session = Depends(get_db),
                 current_user: User = Depends(get_current_active_user)):
    memberships = db.query(TeamMember).filter(TeamMember.user_id == current_user.id).all()
    teams = [db.query(Team).filter(Team.id == m.team_id).first() for m in memberships]
    return [_team_response(t, db) for t in teams if t]


@router.get("/{team_id}", response_model=TeamResponse)
def get_team(team_id: int, db: Session = Depends(get_db),
             current_user: User = Depends(get_current_active_user)):
    team = _get_team_or_403(team_id, current_user.id, db)
    return _team_response(team, db)


@router.delete("/{team_id}")
def delete_team(team_id: int, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_active_user)):
    team = db.query(Team).filter(Team.id == team_id, Team.owner_id == current_user.id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found or you're not the owner")
    db.delete(team)
    db.commit()
    return {"message": "Team deleted"}


# --- Members ---
@router.get("/{team_id}/members", response_model=List[MemberResponse])
def get_members(team_id: int, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_active_user)):
    _get_team_or_403(team_id, current_user.id, db)
    members = db.query(TeamMember).filter(TeamMember.team_id == team_id).all()
    result = []
    for m in members:
        u = db.query(User).filter(User.id == m.user_id).first()
        result.append(MemberResponse(
            id=m.id,
            user_id=m.user_id,
            email=u.email if u else "",
            full_name=u.full_name if u else None,
            role=m.role.value,
            joined_at=m.joined_at,
        ))
    return result


@router.post("/join/{invite_code}")
def join_team(invite_code: str, db: Session = Depends(get_db),
              current_user: User = Depends(get_current_active_user)):
    team = db.query(Team).filter(Team.invite_code == invite_code).first()
    if not team:
        raise HTTPException(status_code=404, detail="Invalid invite code")
    existing = db.query(TeamMember).filter(
        TeamMember.team_id == team.id,
        TeamMember.user_id == current_user.id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already a member")
    member = TeamMember(team_id=team.id, user_id=current_user.id, role=TeamRole.member)
    db.add(member)
    db.commit()
    return {"message": f"Joined team '{team.name}'", "team_id": team.id}


@router.delete("/{team_id}/members/{user_id}")
def remove_member(team_id: int, user_id: int, db: Session = Depends(get_db),
                  current_user: User = Depends(get_current_active_user)):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    if team.owner_id != current_user.id and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    member = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == user_id
    ).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    db.delete(member)
    db.commit()
    return {"message": "Member removed"}


# --- Lead Notes ---
@router.get("/leads/{company_id}/notes", response_model=List[NoteResponse])
def get_lead_notes(company_id: int, db: Session = Depends(get_db),
                   current_user: User = Depends(get_current_active_user)):
    notes = db.query(LeadNote).filter(LeadNote.company_id == company_id).order_by(LeadNote.created_at.desc()).all()
    result = []
    for n in notes:
        u = db.query(User).filter(User.id == n.user_id).first()
        result.append(NoteResponse(
            id=n.id,
            company_id=n.company_id,
            user_id=n.user_id,
            author_name=u.full_name or u.email if u else None,
            content=n.content,
            created_at=n.created_at,
        ))
    return result


@router.post("/leads/{company_id}/notes", response_model=NoteResponse)
def add_lead_note(company_id: int, body: NoteCreate, db: Session = Depends(get_db),
                  current_user: User = Depends(get_current_active_user)):
    note = LeadNote(company_id=company_id, user_id=current_user.id, content=body.content)
    db.add(note)
    db.commit()
    db.refresh(note)
    return NoteResponse(
        id=note.id,
        company_id=note.company_id,
        user_id=note.user_id,
        author_name=current_user.full_name or current_user.email,
        content=note.content,
        created_at=note.created_at,
    )


@router.delete("/leads/notes/{note_id}")
def delete_note(note_id: int, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_active_user)):
    note = db.query(LeadNote).filter(LeadNote.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    if note.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    db.delete(note)
    db.commit()
    return {"message": "Note deleted"}


# --- Lead Assignment ---
@router.post("/{team_id}/leads/{company_id}/assign")
def assign_lead(team_id: int, company_id: int, body: AssignLeadRequest,
                db: Session = Depends(get_db),
                current_user: User = Depends(get_current_active_user)):
    _get_team_or_403(team_id, current_user.id, db)
    # Remove existing assignment
    existing = db.query(LeadAssignment).filter(
        LeadAssignment.company_id == company_id,
        LeadAssignment.team_id == team_id
    ).first()
    if existing:
        db.delete(existing)
    assignment = LeadAssignment(
        company_id=company_id,
        assigned_to_id=body.assigned_to_id,
        assigned_by_id=current_user.id,
        team_id=team_id,
        notes=body.notes,
    )
    db.add(assignment)
    # Log activity
    log = ActivityLog(
        user_id=current_user.id,
        team_id=team_id,
        action="lead_assigned",
        entity_type="company",
        entity_id=company_id,
        description=f"Lead assigned to user #{body.assigned_to_id}",
    )
    db.add(log)
    db.commit()
    return {"message": "Lead assigned successfully"}


@router.get("/{team_id}/leads/assigned")
def get_assigned_leads(team_id: int, db: Session = Depends(get_db),
                       current_user: User = Depends(get_current_active_user)):
    _get_team_or_403(team_id, current_user.id, db)
    assignments = db.query(LeadAssignment).filter(LeadAssignment.team_id == team_id).all()
    result = []
    for a in assignments:
        assignee = db.query(User).filter(User.id == a.assigned_to_id).first()
        result.append({
            "id": a.id,
            "company_id": a.company_id,
            "assigned_to": {"id": a.assigned_to_id, "name": assignee.full_name or assignee.email if assignee else ""},
            "notes": a.notes,
            "created_at": a.created_at.isoformat(),
        })
    return result


# --- Activity Log ---
@router.get("/{team_id}/activity")
def get_activity(team_id: int, limit: int = 50, db: Session = Depends(get_db),
                 current_user: User = Depends(get_current_active_user)):
    _get_team_or_403(team_id, current_user.id, db)
    logs = db.query(ActivityLog).filter(
        ActivityLog.team_id == team_id
    ).order_by(ActivityLog.created_at.desc()).limit(limit).all()
    result = []
    for l in logs:
        u = db.query(User).filter(User.id == l.user_id).first()
        result.append({
            "id": l.id,
            "user": u.full_name or u.email if u else "Unknown",
            "action": l.action,
            "entity_type": l.entity_type,
            "entity_id": l.entity_id,
            "description": l.description,
            "created_at": l.created_at.isoformat(),
        })
    return result


# --- Helpers ---
def _get_team_or_403(team_id: int, user_id: int, db: Session) -> Team:
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    member = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == user_id
    ).first()
    if not member:
        raise HTTPException(status_code=403, detail="Not a team member")
    return team


def _team_response(team: Team, db: Session) -> TeamResponse:
    count = db.query(TeamMember).filter(TeamMember.team_id == team.id).count()
    return TeamResponse(
        id=team.id,
        name=team.name,
        description=team.description,
        owner_id=team.owner_id,
        invite_code=team.invite_code,
        member_count=count,
        created_at=team.created_at,
    )
