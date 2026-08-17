"""
Website Scraper & Prospecting Endpoint
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.company import Company
from app.services.scraper_service import scrape_website

router = APIRouter()


class ScrapeRequest(BaseModel):
    url: str
    save_to_db: bool = False


class BulkScrapeRequest(BaseModel):
    urls: list[str]
    save_to_db: bool = False


@router.post("/scrape")
async def scrape_url(
    body: ScrapeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Scrape a single website URL and extract company info."""
    result = await scrape_website(body.url)

    if result.get("error"):
        return {"success": False, "error": result["error"], "data": result}

    # Optionally save to database
    saved_id = None
    if body.save_to_db and result.get("name"):
        # Check if already exists
        existing = db.query(Company).filter(
            Company.website.ilike(f"%{result['domain']}%")
        ).first()

        if existing:
            # Update missing fields
            if result["emails"] and not existing.email:
                existing.email = result["emails"][0]
            if result["phones"] and not existing.phone:
                existing.phone = result["phones"][0]
            if result["linkedin"] and not existing.linkedin:
                existing.linkedin = result["linkedin"]
            if result["twitter"] and not existing.twitter:
                existing.twitter = result["twitter"]
            if result["description"] and not existing.description:
                existing.description = result["description"]
            if result["technologies"]:
                existing.technologies = result["technologies"]
            db.commit()
            saved_id = existing.id
        else:
            company = Company(
                name=result["name"] or result["domain"],
                website=result["url"],
                email=result["emails"][0] if result["emails"] else None,
                phone=result["phones"][0] if result["phones"] else None,
                linkedin=result["linkedin"],
                twitter=result["twitter"],
                facebook=result["facebook"],
                instagram=result["instagram"],
                description=result["description"],
                technologies=result["technologies"],
            )
            db.add(company)
            db.commit()
            db.refresh(company)
            saved_id = company.id

    return {
        "success": True,
        "data":    result,
        "saved_id": saved_id,
    }


@router.post("/scrape/bulk")
async def bulk_scrape(
    body: BulkScrapeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Scrape multiple URLs at once (max 10)."""
    if len(body.urls) > 10:
        raise HTTPException(400, "Maximum 10 URLs per request")

    results = []
    for url in body.urls:
        r = await scrape_website(url)
        results.append(r)

        if body.save_to_db and r.get("name") and not r.get("error"):
            existing = db.query(Company).filter(
                Company.website.ilike(f"%{r['domain']}%")
            ).first()
            if not existing:
                company = Company(
                    name=r["name"] or r["domain"],
                    website=r["url"],
                    email=r["emails"][0] if r["emails"] else None,
                    phone=r["phones"][0] if r["phones"] else None,
                    linkedin=r["linkedin"],
                    description=r["description"],
                    technologies=r["technologies"],
                )
                db.add(company)

    if body.save_to_db:
        db.commit()

    return {
        "total":   len(results),
        "success": sum(1 for r in results if not r.get("error")),
        "failed":  sum(1 for r in results if r.get("error")),
        "results": results,
    }
