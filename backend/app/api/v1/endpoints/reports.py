"""
Weekly Reports & Analytics Endpoints
"""
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.models.search import Search
from app.models.pipeline import PipelineLead
from app.models.outreach import OutreachEmail
from app.models.export import Export
from app.models.company import Company
from app.services.email_service import send_email

router = APIRouter()


@router.get("/weekly")
def get_weekly_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get weekly activity report for current user"""
    now = datetime.utcnow()
    week_ago = now - timedelta(days=7)
    last_week_start = week_ago - timedelta(days=7)

    # Searches this week vs last week
    searches_this_week = db.query(Search).filter(
        Search.user_id == current_user.id,
        Search.created_at >= week_ago
    ).count()

    searches_last_week = db.query(Search).filter(
        Search.user_id == current_user.id,
        Search.created_at >= last_week_start,
        Search.created_at < week_ago
    ).count()

    # Pipeline updates
    pipeline_total = db.query(PipelineLead).filter(
        PipelineLead.user_id == current_user.id
    ).count()

    pipeline_by_stage = db.query(PipelineLead.stage, func.count(PipelineLead.id)).filter(
        PipelineLead.user_id == current_user.id
    ).group_by(PipelineLead.stage).all()

    # Emails sent
    emails_sent = db.query(OutreachEmail).filter(
        OutreachEmail.user_id == current_user.id,
        OutreachEmail.created_at >= week_ago,
        OutreachEmail.status.in_(["sent", "replied"])
    ).count()

    emails_replied = db.query(OutreachEmail).filter(
        OutreachEmail.user_id == current_user.id,
        OutreachEmail.created_at >= week_ago,
        OutreachEmail.status == "replied"
    ).count()

    # Follow-ups due
    follow_ups_due = db.query(OutreachEmail).filter(
        OutreachEmail.user_id == current_user.id,
        OutreachEmail.follow_up_date != None,
        OutreachEmail.follow_up_date <= now + timedelta(days=7),
        OutreachEmail.status != "replied"
    ).count()

    # Exports
    exports_this_week = db.query(Export).filter(
        Export.user_id == current_user.id,
        Export.created_at >= week_ago
    ).count()

    # New leads added to pipeline
    new_pipeline_leads = db.query(PipelineLead).filter(
        PipelineLead.user_id == current_user.id,
        PipelineLead.created_at >= week_ago
    ).count()

    return {
        "period": {
            "start": week_ago.isoformat(),
            "end": now.isoformat(),
        },
        "searches": {
            "this_week": searches_this_week,
            "last_week": searches_last_week,
            "change": searches_this_week - searches_last_week,
        },
        "pipeline": {
            "total_leads": pipeline_total,
            "new_this_week": new_pipeline_leads,
            "by_stage": {stage: count for stage, count in pipeline_by_stage},
        },
        "outreach": {
            "emails_sent": emails_sent,
            "emails_replied": emails_replied,
            "reply_rate": round((emails_replied / emails_sent * 100) if emails_sent else 0, 1),
            "follow_ups_due": follow_ups_due,
        },
        "exports": exports_this_week,
        "generated_at": now.isoformat(),
    }


@router.get("/monthly")
def get_monthly_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get monthly analytics report"""
    now = datetime.utcnow()
    month_ago = now - timedelta(days=30)

    # Daily search activity last 30 days
    daily_searches = []
    for i in range(30):
        day_start = now - timedelta(days=30 - i)
        day_end = day_start + timedelta(days=1)
        count = db.query(Search).filter(
            Search.user_id == current_user.id,
            Search.created_at >= day_start,
            Search.created_at < day_end,
        ).count()
        daily_searches.append({
            "date": day_start.strftime("%Y-%m-%d"),
            "searches": count,
        })

    # Top industries searched
    top_industries = db.query(Search.industry, func.count(Search.id)).filter(
        Search.user_id == current_user.id,
        Search.created_at >= month_ago,
        Search.industry != None,
    ).group_by(Search.industry).order_by(func.count(Search.id).desc()).limit(5).all()

    # Pipeline conversion
    stages = db.query(PipelineLead.stage, func.count(PipelineLead.id)).filter(
        PipelineLead.user_id == current_user.id
    ).group_by(PipelineLead.stage).all()

    return {
        "period": {"start": month_ago.isoformat(), "end": now.isoformat()},
        "daily_activity": daily_searches,
        "top_industries": [{"industry": i, "count": c} for i, c in top_industries],
        "pipeline_stages": {s: c for s, c in stages},
    }


@router.post("/send-weekly-email")
async def send_weekly_report_email(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Send weekly report to user's email"""
    report = get_weekly_report(db=db, current_user=current_user)

    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #1e40af; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
        <h1 style="margin:0; font-size:24px;">📊 Your Weekly LeadGen Report</h1>
        <p style="margin:8px 0 0; opacity:0.8;">
          {report['period']['start'][:10]} — {report['period']['end'][:10]}
        </p>
      </div>
      <div style="background: #f8fafc; padding: 24px; border-radius: 0 0 8px 8px;">
        <div style="display:grid; gap:16px;">
          <div style="background:white; padding:16px; border-radius:8px; border-left:4px solid #3b82f6;">
            <h3 style="margin:0 0 8px; color:#1e40af;">🔍 Lead Searches</h3>
            <p style="margin:0; font-size:28px; font-weight:bold;">{report['searches']['this_week']}</p>
            <p style="margin:4px 0 0; color:#6b7280; font-size:14px;">
              {'+' if report['searches']['change'] >= 0 else ''}{report['searches']['change']} vs last week
            </p>
          </div>
          <div style="background:white; padding:16px; border-radius:8px; border-left:4px solid #10b981;">
            <h3 style="margin:0 0 8px; color:#065f46;">📧 Outreach</h3>
            <p style="margin:0; font-size:28px; font-weight:bold;">{report['outreach']['emails_sent']}</p>
            <p style="margin:4px 0 0; color:#6b7280; font-size:14px;">
              emails sent | {report['outreach']['reply_rate']}% reply rate
            </p>
          </div>
          <div style="background:white; padding:16px; border-radius:8px; border-left:4px solid #f59e0b;">
            <h3 style="margin:0 0 8px; color:#92400e;">🎯 Pipeline</h3>
            <p style="margin:0; font-size:28px; font-weight:bold;">{report['pipeline']['new_this_week']}</p>
            <p style="margin:4px 0 0; color:#6b7280; font-size:14px;">
              new leads added | {report['pipeline']['total_leads']} total
            </p>
          </div>
          {f'<div style="background:#fef2f2; padding:16px; border-radius:8px; border-left:4px solid #ef4444;"><h3 style="margin:0 0 8px; color:#991b1b;">⏰ Follow-ups Due</h3><p style="margin:0; font-size:28px; font-weight:bold;">{report["outreach"]["follow_ups_due"]}</p><p style="margin:4px 0 0; color:#6b7280; font-size:14px;">due in next 7 days</p></div>' if report["outreach"]["follow_ups_due"] > 0 else ''}
        </div>
        <div style="margin-top:24px; text-align:center;">
          <a href="http://localhost:3000/dashboard" 
             style="background:#1e40af; color:white; padding:12px 24px; border-radius:8px; text-decoration:none; font-weight:bold;">
            View Full Dashboard →
          </a>
        </div>
      </div>
    </div>
    """
    background_tasks.add_task(
        send_email,
        to_email=current_user.email,
        subject=f"📊 Your Weekly LeadGen Report — {report['period']['end'][:10]}",
        html_body=html_content,
    )
    return {"message": "Weekly report email queued for sending"}
