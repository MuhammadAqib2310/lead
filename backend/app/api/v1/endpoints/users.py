"""
User Profile Endpoints
"""
import secrets
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.core.security import verify_password, get_password_hash
from app.models.user import User
from app.schemas.user import UserResponse, UserUpdate, ChangePassword

router = APIRouter()


@router.get("/me", response_model=UserResponse)
def get_profile(current_user: User = Depends(get_current_active_user)):
    return current_user


@router.put("/me", response_model=UserResponse)
def update_profile(body: UserUpdate, db: Session = Depends(get_db),
                   current_user: User = Depends(get_current_active_user)):
    for field, value in body.dict(exclude_unset=True).items():
        setattr(current_user, field, value)
    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/me/change-password")
def change_password(body: ChangePassword, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_active_user)):
    if not verify_password(body.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    current_user.hashed_password = get_password_hash(body.new_password)
    db.commit()
    return {"message": "Password changed successfully"}


@router.post("/me/regenerate-api-key")
def regenerate_api_key(db: Session = Depends(get_db),
                        current_user: User = Depends(get_current_active_user)):
    current_user.api_key = secrets.token_hex(32)
    db.commit()
    return {"api_key": current_user.api_key}


@router.get("/me/api-key")
def get_api_key(current_user: User = Depends(get_current_active_user)):
    return {"api_key": current_user.api_key}
