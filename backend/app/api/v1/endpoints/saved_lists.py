"""
Saved Lists Endpoints
"""
import csv
import io
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.saved_list import SavedList
from app.models.company import Company
from app.schemas.saved_list import SavedListCreate, SavedListUpdate, SavedListResponse, AddLeadsToList

router = APIRouter()


@router.get("/", response_model=list)
def get_lists(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    lists = db.query(SavedList).filter(SavedList.user_id == current_user.id).all()
    return [SavedListResponse.from_orm(sl) for sl in lists]


@router.post("/", response_model=SavedListResponse, status_code=201)
def create_list(body: SavedListCreate, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_active_user)):
    sl = SavedList(user_id=current_user.id, **body.dict())
    db.add(sl)
    db.commit()
    db.refresh(sl)
    return sl


@router.put("/{list_id}", response_model=SavedListResponse)
def rename_list(list_id: int, body: SavedListUpdate, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_active_user)):
    sl = db.query(SavedList).filter(SavedList.id == list_id, SavedList.user_id == current_user.id).first()
    if not sl:
        raise HTTPException(status_code=404, detail="List not found")
    for k, v in body.dict(exclude_unset=True).items():
        setattr(sl, k, v)
    db.commit()
    db.refresh(sl)
    return sl


@router.delete("/{list_id}")
def delete_list(list_id: int, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_active_user)):
    sl = db.query(SavedList).filter(SavedList.id == list_id, SavedList.user_id == current_user.id).first()
    if not sl:
        raise HTTPException(status_code=404, detail="List not found")
    db.delete(sl)
    db.commit()
    return {"message": "List deleted"}


@router.post("/{list_id}/leads")
def add_leads(list_id: int, body: AddLeadsToList, db: Session = Depends(get_db),
              current_user: User = Depends(get_current_active_user)):
    sl = db.query(SavedList).filter(SavedList.id == list_id, SavedList.user_id == current_user.id).first()
    if not sl:
        raise HTTPException(status_code=404, detail="List not found")
    companies = db.query(Company).filter(Company.id.in_(body.company_ids)).all()
    for c in companies:
        if c not in sl.companies:
            sl.companies.append(c)
    sl.lead_count = len(sl.companies)
    db.commit()
    return {"message": f"Added {len(companies)} leads to list", "lead_count": sl.lead_count}


@router.delete("/{list_id}/leads/{company_id}")
def remove_lead(list_id: int, company_id: int, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_active_user)):
    sl = db.query(SavedList).filter(SavedList.id == list_id, SavedList.user_id == current_user.id).first()
    if not sl:
        raise HTTPException(status_code=404, detail="List not found")
    sl.companies = [c for c in sl.companies if c.id != company_id]
    sl.lead_count = len(sl.companies)
    db.commit()
    return {"message": "Lead removed"}


@router.get("/{list_id}/leads")
def get_list_leads(list_id: int, db: Session = Depends(get_db),
                   current_user: User = Depends(get_current_active_user)):
    sl = db.query(SavedList).filter(SavedList.id == list_id, SavedList.user_id == current_user.id).first()
    if not sl:
        raise HTTPException(status_code=404, detail="List not found")
    return [{"id": c.id, "name": c.name, "email": c.email, "industry": c.industry,
             "country": c.country, "website": c.website} for c in sl.companies]


@router.post("/{list_id}/import")
async def import_csv(list_id: int, file: UploadFile = File(...),
                     db: Session = Depends(get_db),
                     current_user: User = Depends(get_current_active_user)):
    sl = db.query(SavedList).filter(SavedList.id == list_id, SavedList.user_id == current_user.id).first()
    if not sl:
        raise HTTPException(status_code=404, detail="List not found")
    content = await file.read()
    reader = csv.DictReader(io.StringIO(content.decode("utf-8")))
    added = 0
    for row in reader:
        name = row.get("name") or row.get("Company Name") or row.get("company_name")
        if not name:
            continue
        company = db.query(Company).filter(Company.name.ilike(name)).first()
        if not company:
            company = Company(name=name, email=row.get("email"), website=row.get("website"),
                               industry=row.get("industry"), country=row.get("country"))
            db.add(company)
            db.flush()
        if company not in sl.companies:
            sl.companies.append(company)
            added += 1
    sl.lead_count = len(sl.companies)
    db.commit()
    return {"message": f"Imported {added} leads"}
