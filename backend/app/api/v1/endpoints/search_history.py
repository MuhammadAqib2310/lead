"""
Search History Endpoints
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.search import Search

router = APIRouter()


@router.get("/")
def get_search_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    total = db.query(Search).filter(Search.user_id == current_user.id).count()
    searches = (
        db.query(Search)
        .filter(Search.user_id == current_user.id)
        .order_by(Search.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {
        "total": total,
        "page": page,
        "results": [
            {
                "id": s.id,
                "keyword": s.keyword,
                "industry": s.industry,
                "country": s.country,
                "result_count": s.result_count,
                "created_at": s.created_at,
            }
            for s in searches
        ],
    }


@router.delete("/{search_id}")
def delete_search(search_id: int, db: Session = Depends(get_db),
                  current_user: User = Depends(get_current_active_user)):
    s = db.query(Search).filter(Search.id == search_id, Search.user_id == current_user.id).first()
    if s:
        db.delete(s)
        db.commit()
    return {"message": "Deleted"}


@router.delete("/")
def clear_history(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    db.query(Search).filter(Search.user_id == current_user.id).delete()
    db.commit()
    return {"message": "Search history cleared"}
