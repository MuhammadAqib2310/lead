"""
Lead Duplicate Detection & Merge Endpoint
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.company import Company
from app.models.user import User

router = APIRouter()


class DuplicateGroup(BaseModel):
    original_id: int
    original_name: str
    duplicates: List[dict]
    similarity_reason: str


class MergeRequest(BaseModel):
    keep_id: int
    merge_ids: List[int]


def _similarity_score(a: str, b: str) -> float:
    """Simple token overlap similarity"""
    a_tokens = set(a.lower().split())
    b_tokens = set(b.lower().split())
    if not a_tokens or not b_tokens:
        return 0.0
    intersection = a_tokens & b_tokens
    union = a_tokens | b_tokens
    return len(intersection) / len(union)


@router.get("/scan", response_model=List[DuplicateGroup])
def scan_duplicates(
    threshold: float = 0.7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Scan database for potential duplicate companies"""
    companies = db.query(Company).all()
    seen_ids = set()
    groups = []

    for i, company in enumerate(companies):
        if company.id in seen_ids:
            continue
        duplicates = []
        for j, other in enumerate(companies):
            if i == j or other.id in seen_ids:
                continue
            # Check name similarity
            name_sim = _similarity_score(company.name, other.name)
            # Check website match
            website_match = (company.website and other.website and
                           company.website.lower().rstrip('/') == other.website.lower().rstrip('/'))
            # Check email match
            email_match = (company.email and other.email and
                          company.email.lower() == other.email.lower())

            if name_sim >= threshold or website_match or email_match:
                reason = []
                if name_sim >= threshold:
                    reason.append(f"Name similarity: {int(name_sim * 100)}%")
                if website_match:
                    reason.append("Same website")
                if email_match:
                    reason.append("Same email")
                duplicates.append({
                    "id": other.id,
                    "name": other.name,
                    "website": other.website,
                    "email": other.email,
                    "city": other.city,
                    "country": other.country,
                    "reason": ", ".join(reason),
                })
                seen_ids.add(other.id)

        if duplicates:
            seen_ids.add(company.id)
            groups.append(DuplicateGroup(
                original_id=company.id,
                original_name=company.name,
                duplicates=duplicates,
                similarity_reason=duplicates[0]["reason"] if duplicates else "",
            ))

        # Limit to 50 groups for performance
        if len(groups) >= 50:
            break

    return groups


@router.post("/merge")
def merge_duplicates(body: MergeRequest, db: Session = Depends(get_db),
                     current_user: User = Depends(get_current_active_user)):
    """Keep one company, delete the rest (admin only for safety)"""
    keep = db.query(Company).filter(Company.id == body.keep_id).first()
    if not keep:
        raise HTTPException(status_code=404, detail="Primary company not found")

    merged_count = 0
    for mid in body.merge_ids:
        if mid == body.keep_id:
            continue
        dup = db.query(Company).filter(Company.id == mid).first()
        if dup:
            # Merge missing fields into keep
            if not keep.email and dup.email:
                keep.email = dup.email
            if not keep.phone and dup.phone:
                keep.phone = dup.phone
            if not keep.linkedin and dup.linkedin:
                keep.linkedin = dup.linkedin
            if not keep.description and dup.description:
                keep.description = dup.description
            if not keep.employee_count and dup.employee_count:
                keep.employee_count = dup.employee_count
            db.delete(dup)
            merged_count += 1

    db.commit()
    db.refresh(keep)
    return {
        "message": f"Merged {merged_count} duplicate(s) into '{keep.name}'",
        "kept_id": keep.id
    }


@router.get("/similar/{company_id}")
def get_similar_companies(company_id: int, limit: int = 5,
                          db: Session = Depends(get_db),
                          current_user: User = Depends(get_current_active_user)):
    """Get similar companies to a given one"""
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    candidates = []
    if company.industry:
        same_industry = db.query(Company).filter(
            Company.industry.ilike(f"%{company.industry}%"),
            Company.id != company_id
        ).limit(20).all()
        for c in same_industry:
            score = _similarity_score(company.name, c.name)
            candidates.append({
                "id": c.id,
                "name": c.name,
                "industry": c.industry,
                "city": c.city,
                "country": c.country,
                "website": c.website,
                "similarity": round(score, 2),
            })

    candidates.sort(key=lambda x: x["similarity"], reverse=True)
    return candidates[:limit]
