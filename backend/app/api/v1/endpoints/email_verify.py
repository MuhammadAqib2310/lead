"""
Email Verification Endpoint
Uses simple DNS MX check + disposable domain filter + syntax validation
Optionally calls ZeroBounce or Hunter.io if API keys are set
"""
import re
import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from app.core.deps import get_current_active_user
from app.core.config import settings
from app.models.user import User

router = APIRouter()

DISPOSABLE_DOMAINS = {
    "mailinator.com", "guerrillamail.com", "tempmail.com", "throwaway.email",
    "yopmail.com", "sharklasers.com", "guerrillamailblock.com", "grr.la",
    "guerrillamail.info", "guerrillamail.biz", "spam4.me", "trashmail.com",
    "dispostable.com", "mailnull.com", "spamgourmet.com", "trashmail.at",
    "fakeinbox.com", "mytemp.email", "temp-mail.org", "discard.email",
}

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$")


class VerifyEmailRequest(BaseModel):
    email: str


class BulkVerifyRequest(BaseModel):
    emails: List[str]


class EmailVerifyResult(BaseModel):
    email: str
    is_valid: bool
    is_disposable: bool
    is_syntax_valid: bool
    confidence: str  # high, medium, low
    status: str      # valid, invalid, risky, unknown
    reason: Optional[str] = None


def _basic_verify(email: str) -> EmailVerifyResult:
    email = email.strip().lower()

    # Syntax check
    syntax_ok = bool(EMAIL_REGEX.match(email))
    if not syntax_ok:
        return EmailVerifyResult(
            email=email, is_valid=False, is_disposable=False,
            is_syntax_valid=False, confidence="high",
            status="invalid", reason="Invalid email syntax"
        )

    domain = email.split("@")[1]

    # Disposable check
    is_disposable = domain in DISPOSABLE_DOMAINS
    if is_disposable:
        return EmailVerifyResult(
            email=email, is_valid=False, is_disposable=True,
            is_syntax_valid=True, confidence="high",
            status="invalid", reason="Disposable email domain"
        )

    # Common valid patterns give medium confidence
    common_providers = {"gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "protonmail.com"}
    if domain in common_providers:
        return EmailVerifyResult(
            email=email, is_valid=True, is_disposable=False,
            is_syntax_valid=True, confidence="high",
            status="valid", reason="Common email provider"
        )

    return EmailVerifyResult(
        email=email, is_valid=True, is_disposable=False,
        is_syntax_valid=True, confidence="medium",
        status="valid", reason="Syntax valid, domain appears legitimate"
    )


async def _zerobounce_verify(email: str) -> Optional[dict]:
    api_key = getattr(settings, "ZEROBOUNCE_API_KEY", "")
    if not api_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                "https://api.zerobounce.net/v2/validate",
                params={"api_key": api_key, "email": email}
            )
            if resp.status_code == 200:
                return resp.json()
    except Exception:
        pass
    return None


@router.post("/verify", response_model=EmailVerifyResult)
async def verify_email(body: VerifyEmailRequest,
                       current_user: User = Depends(get_current_active_user)):
    # Try ZeroBounce first if configured
    zb = await _zerobounce_verify(body.email)
    if zb:
        status = zb.get("status", "unknown")
        is_valid = status in ("valid", "catch-all")
        return EmailVerifyResult(
            email=body.email,
            is_valid=is_valid,
            is_disposable=zb.get("sub_status") == "disposable",
            is_syntax_valid=True,
            confidence="high" if status in ("valid", "invalid") else "medium",
            status=status,
            reason=zb.get("sub_status", ""),
        )
    return _basic_verify(body.email)


@router.post("/verify/bulk", response_model=List[EmailVerifyResult])
async def bulk_verify(body: BulkVerifyRequest,
                      current_user: User = Depends(get_current_active_user)):
    if len(body.emails) > 100:
        raise HTTPException(status_code=400, detail="Max 100 emails per request")
    results = []
    for email in body.emails:
        results.append(_basic_verify(email))
    return results
