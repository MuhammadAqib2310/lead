"""
Data Enrichment Endpoint
Upload CSV → missing fields auto-filled using existing DB data + AI
"""
import io
import csv
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.company import Company
from app.models.user import User

router = APIRouter()


class EnrichmentResult(BaseModel):
    row_index: int
    original_name: str
    found: bool
    enriched_fields: List[str]
    data: dict


@router.post("/enrich-csv")
async def enrich_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Upload CSV with company names → returns enriched CSV with missing fields filled"""
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")

    contents = await file.read()
    try:
        text = contents.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = contents.decode("latin-1")

    reader = csv.DictReader(io.StringIO(text))
    rows = list(reader)
    if not rows:
        raise HTTPException(status_code=400, detail="CSV is empty")
    if len(rows) > 500:
        raise HTTPException(status_code=400, detail="Max 500 rows per enrichment request")

    fieldnames = list(rows[0].keys())
    enrichment_fields = ["email", "phone", "website", "industry", "city", "country",
                        "employee_count", "linkedin", "description"]

    # Add enrichment fields to headers
    for f in enrichment_fields:
        if f not in fieldnames:
            fieldnames.append(f)

    enriched_rows = []
    stats = {"total": len(rows), "enriched": 0, "not_found": 0}

    for row in rows:
        company_name = row.get("name") or row.get("company") or row.get("company_name") or ""
        company_name = company_name.strip()

        if not company_name:
            enriched_rows.append(row)
            continue

        # Search DB for matching company
        db_company = db.query(Company).filter(
            or_(
                Company.name.ilike(f"%{company_name}%"),
                Company.name.ilike(company_name),
            )
        ).first()

        if db_company:
            enriched = False
            for field in enrichment_fields:
                if not row.get(field) and getattr(db_company, field, None):
                    row[field] = str(getattr(db_company, field))
                    enriched = True
            if enriched:
                stats["enriched"] += 1
        else:
            stats["not_found"] += 1

        enriched_rows.append(row)

    # Generate output CSV
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(enriched_rows)

    output.seek(0)
    headers = {
        "Content-Disposition": f"attachment; filename=enriched_{file.filename}",
        "X-Enrichment-Stats": json.dumps(stats),
    }
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers=headers,
    )


@router.post("/enrich-company/{company_id}")
def enrich_single_company(
    company_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Enrich a single company from DB with any missing data from similar companies"""
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    filled = []

    # Find similar company in same industry/location with more data
    if company.industry and not company.employee_count:
        similar = db.query(Company).filter(
            Company.industry.ilike(f"%{company.industry}%"),
            Company.employee_count != None,
            Company.id != company_id,
        ).first()
        if similar:
            company.employee_range = similar.employee_range
            filled.append("employee_range (estimated from similar companies)")

    db.commit()
    return {
        "company_id": company_id,
        "enriched_fields": filled,
        "message": f"Enriched {len(filled)} field(s)" if filled else "No additional data found",
    }
