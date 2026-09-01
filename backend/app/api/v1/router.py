"""
Main API Router
"""
from fastapi import APIRouter
from app.api.v1.endpoints import (
    auth, users, companies, leads, ai, export,
    saved_lists, dashboard, notifications, subscriptions,
    admin, favorites, search_history, webhooks, import_leads, pipeline, outreach, scraper,
)
from app.api.v1.endpoints import team, email_verify, integrations, duplicate_detection, reports, data_enrichment
from app.api.v1.endpoints import contacts
from app.api.v1.endpoints import lead_discovery

api_router = APIRouter()

api_router.include_router(auth.router,                  prefix="/auth",              tags=["Authentication"])
api_router.include_router(users.router,                 prefix="/users",             tags=["Users"])
api_router.include_router(dashboard.router,             prefix="/dashboard",         tags=["Dashboard"])
api_router.include_router(companies.router,             prefix="/companies",         tags=["Companies"])
api_router.include_router(leads.router,                 prefix="/leads",             tags=["Lead Search"])
api_router.include_router(ai.router,                    prefix="/ai",                tags=["AI Features"])
api_router.include_router(export.router,                prefix="/export",            tags=["Export"])
api_router.include_router(saved_lists.router,           prefix="/saved-lists",       tags=["Saved Lists"])
api_router.include_router(favorites.router,             prefix="/favorites",         tags=["Favorites"])
api_router.include_router(search_history.router,        prefix="/search-history",    tags=["Search History"])
api_router.include_router(notifications.router,         prefix="/notifications",     tags=["Notifications"])
api_router.include_router(subscriptions.router,         prefix="/billing",           tags=["Billing"])
api_router.include_router(admin.router,                 prefix="/admin",             tags=["Admin"])
api_router.include_router(webhooks.router,              prefix="/webhooks",          tags=["Webhooks"])
api_router.include_router(import_leads.router,          prefix="/import",            tags=["Import"])
api_router.include_router(pipeline.router,              prefix="/pipeline",          tags=["Pipeline"])
api_router.include_router(outreach.router,              prefix="/outreach",          tags=["Outreach"])
api_router.include_router(scraper.router,               prefix="/prospecting",       tags=["Prospecting"])

# ---- New High-Impact Features ----
api_router.include_router(team.router,                  prefix="/teams",             tags=["Team Collaboration"])
api_router.include_router(email_verify.router,          prefix="/email",             tags=["Email Verification"])
api_router.include_router(integrations.router,          prefix="/integrations",      tags=["Integrations"])
api_router.include_router(duplicate_detection.router,   prefix="/duplicates",        tags=["Duplicate Detection"])
api_router.include_router(reports.router,               prefix="/reports",           tags=["Reports & Analytics"])
api_router.include_router(data_enrichment.router,       prefix="/enrichment",        tags=["Data Enrichment"])
api_router.include_router(contacts.router,              prefix="/contacts",           tags=["Contact Search"])
api_router.include_router(lead_discovery.router,        prefix="/discovery",          tags=["Lead Discovery"])
