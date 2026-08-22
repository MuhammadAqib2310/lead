"""
Favorites Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.favorite import Favorite
from app.models.company import Company
from app.core.notify import create_notification

router = APIRouter()


@router.get("/")
def get_favorites(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    favs = db.query(Favorite).filter(Favorite.user_id == current_user.id).all()
    return [{"id": f.id, "company_id": f.company_id, "company": {
        "id": f.company.id, "name": f.company.name, "email": f.company.email,
        "industry": f.company.industry, "website": f.company.website,
    }} for f in favs]


@router.post("/{company_id}")
def add_favorite(company_id: int, db: Session = Depends(get_db),
                 current_user: User = Depends(get_current_active_user)):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    existing = db.query(Favorite).filter(
        Favorite.user_id == current_user.id,
        Favorite.company_id == company_id,
    ).first()
    if existing:
        return {"message": "Already in favorites"}
    fav = Favorite(user_id=current_user.id, company_id=company_id)
    db.add(fav)
    db.commit()
    create_notification(
        db, current_user.id,
        title="Lead Saved to Favorites",
        message=f"{company.name} added to your favorites.",
        type="success",
        link="/dashboard/favorites",
    )
    return {"message": "Added to favorites"}


@router.delete("/{company_id}")
def remove_favorite(company_id: int, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_active_user)):
    fav = db.query(Favorite).filter(
        Favorite.user_id == current_user.id,
        Favorite.company_id == company_id,
    ).first()
    if not fav:
        raise HTTPException(status_code=404, detail="Favorite not found")
    db.delete(fav)
    db.commit()
    return {"message": "Removed from favorites"}


@router.get("/check/{company_id}")
def check_favorite(company_id: int, db: Session = Depends(get_db),
                   current_user: User = Depends(get_current_active_user)):
    fav = db.query(Favorite).filter(
        Favorite.user_id == current_user.id,
        Favorite.company_id == company_id,
    ).first()
    return {"is_favorite": fav is not None}
