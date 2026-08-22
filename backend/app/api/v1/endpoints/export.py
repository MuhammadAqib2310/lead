"""
Export Endpoints
"""
from fastapi import APIRouter, Depends, Query, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session
from sqlalchemy import and_
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.company import Company
from app.models.export import Export
from app.models.subscription import Subscription
from app.services.export_service import export_csv, export_excel, export_json, export_pdf
from app.core.notify import create_notification
from datetime import datetime

router = APIRouter()

MIME_TYPES = {
    "csv": "text/csv",
    "excel": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "json": "application/json",
    "pdf": "application/pdf",
}

EXTENSIONS = {"csv": "csv", "excel": "xlsx", "json": "json", "pdf": "pdf"}


def check_export_limit(user_id: int, db: Session):
    sub = db.query(Subscription).filter(Subscription.user_id == user_id).first()
    if sub and sub.exports_used >= sub.monthly_export_limit:
        raise HTTPException(status_code=429, detail="Monthly export limit reached. Please upgrade your plan.")
    if sub:
        sub.exports_used += 1
        db.commit()


@router.get("/")
def export_leads(
    format: str = Query("csv", pattern="^(csv|excel|json|pdf)$"),
    keyword: str = Query(None),
    industry: str = Query(None),
    country: str = Query(None),
    limit: int = Query(100, ge=1, le=5000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    check_export_limit(current_user.id, db)

    query = db.query(Company)
    if keyword:
        query = query.filter(Company.name.ilike(f"%{keyword}%"))
    if industry:
        query = query.filter(Company.industry.ilike(f"%{industry}%"))
    if country:
        query = query.filter(Company.country.ilike(f"%{country}%"))

    companies = query.limit(limit).all()

    exporters = {"csv": export_csv, "excel": export_excel, "json": export_json, "pdf": export_pdf}
    content = exporters[format](companies)

    # Log export
    exp = Export(
        user_id=current_user.id,
        file_format=format,
        record_count=len(companies),
        status="done",
        completed_at=datetime.utcnow(),
        filters={"keyword": keyword, "industry": industry, "country": country},
    )
    db.add(exp)
    db.commit()

    # Notify user
    create_notification(
        db, current_user.id,
        title="Export Complete",
        message=f"Your {format.upper()} export of {len(companies)} leads is ready.",
        type="success",
        link="/dashboard/export",
    )

    filename = f"leads_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.{EXTENSIONS[format]}"
    return Response(
        content=content,
        media_type=MIME_TYPES[format],
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/history")
def export_history(db: Session = Depends(get_db),
                   current_user: User = Depends(get_current_active_user)):
    exports = db.query(Export).filter(Export.user_id == current_user.id)\
                .order_by(Export.created_at.desc()).limit(50).all()
    return [
        {
            "id": e.id,
            "file_format": e.file_format,
            "record_count": e.record_count,
            "status": e.status,
            "created_at": e.created_at,
        }
        for e in exports
    ]
