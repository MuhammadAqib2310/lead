"""
CSV Bulk Import Endpoint
"""
import csv
import io
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.company import Company
from app.models.contact import Contact

router = APIRouter()

REQUIRED_FIELDS = ["name"]

FIELD_MAP = {
    # CSV column → Company field
    "company name": "name", "company": "name", "name": "name",
    "website": "website", "url": "website",
    "email": "email", "company email": "email",
    "phone": "phone", "telephone": "phone",
    "industry": "industry", "sector": "industry",
    "country": "country",
    "city": "city",
    "state": "state", "province": "state",
    "zip": "postal_code", "zip code": "postal_code", "postal code": "postal_code",
    "employees": "employee_count", "employee count": "employee_count",
    "employee range": "employee_range",
    "revenue": "revenue_range", "revenue range": "revenue_range",
    "description": "description", "about": "description",
    "linkedin": "linkedin",
    "twitter": "twitter",
    "facebook": "facebook",
    "address": "address",
    "founded": "founded_year", "founded year": "founded_year",
}


@router.post("/csv")
async def import_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")

    content = await file.read()
    try:
        text = content.decode("utf-8")
    except UnicodeDecodeError:
        text = content.decode("latin-1")

    reader = csv.DictReader(io.StringIO(text))
    headers = [h.strip().lower() for h in (reader.fieldnames or [])]

    if not headers:
        raise HTTPException(status_code=400, detail="CSV file is empty or has no headers")

    added   = 0
    skipped = 0
    updated = 0
    errors  = []

    for i, row in enumerate(reader, start=2):
        try:
            # Normalize row keys
            norm = {k.strip().lower(): (v.strip() if v else "") for k, v in row.items()}

            # Map to company fields
            company_data: dict = {}
            for csv_col, model_field in FIELD_MAP.items():
                if csv_col in norm and norm[csv_col]:
                    company_data[model_field] = norm[csv_col]

            if "name" not in company_data or not company_data["name"]:
                skipped += 1
                continue

            name = company_data["name"]

            # Check if already exists
            existing = db.query(Company).filter(
                Company.name.ilike(name)
            ).first()

            if existing:
                # Update missing fields only
                changed = False
                for field, value in company_data.items():
                    if field != "name" and value and not getattr(existing, field, None):
                        setattr(existing, field, value)
                        changed = True
                if changed:
                    updated += 1
                else:
                    skipped += 1
            else:
                # Create new company
                company = Company(**company_data)
                db.add(company)
                db.flush()

                # Contact fields from same row
                contact_name = norm.get("contact name") or norm.get("contact") or norm.get("full name")
                contact_email = norm.get("contact email") or norm.get("person email")
                contact_title = norm.get("job title") or norm.get("title") or norm.get("position")

                if contact_name or contact_email:
                    parts = (contact_name or "").split(" ", 1)
                    db.add(Contact(
                        company_id=company.id,
                        first_name=parts[0] if parts else "",
                        last_name=parts[1] if len(parts) > 1 else "",
                        full_name=contact_name or "",
                        email=contact_email or "",
                        job_title=contact_title or "",
                        is_decision_maker=0,
                    ))
                added += 1

        except Exception as ex:
            errors.append(f"Row {i}: {str(ex)}")

    db.commit()

    return {
        "message": "Import complete",
        "added":   added,
        "updated": updated,
        "skipped": skipped,
        "errors":  errors[:10],   # show max 10 errors
        "total_rows": added + updated + skipped,
    }


@router.get("/csv/template")
def download_template():
    """Return CSV column guide."""
    from fastapi.responses import Response
    headers_row = "name,email,phone,website,industry,country,city,state,employee_range,revenue_range,description,linkedin\n"
    sample = "Acme Corp,info@acme.com,+1-555-0100,https://acme.com,Technology,United States,New York,NY,51-200,$10M-$50M,Leading tech company,https://linkedin.com/company/acme\n"
    return Response(
        content=headers_row + sample,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="leadgen_import_template.csv"'},
    )
