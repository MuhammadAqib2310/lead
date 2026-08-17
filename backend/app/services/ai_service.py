"""
AI Service - OpenAI integration for lead intelligence
"""
import json
from typing import Optional
from openai import OpenAI
from app.core.config import settings

client = OpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None


def _call_openai(prompt: str, system: str = "You are an expert B2B sales assistant.") -> str:
    if not client:
        return "AI features require an OpenAI API key configured in settings."
    response = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": prompt},
        ],
        temperature=0.7,
        max_tokens=800,
    )
    return response.choices[0].message.content.strip()


def generate_cold_email(company_name: str, industry: str, contact_name: Optional[str],
                        sender_name: str, sender_company: str,
                        value_proposition: Optional[str] = None) -> dict:
    vp = value_proposition or "increase efficiency and drive growth"
    prompt = f"""
Write a personalized B2B cold email for:
- Target Company: {company_name} ({industry})
- Contact Name: {contact_name or 'Decision Maker'}
- Sender: {sender_name} from {sender_company}
- Value Proposition: {vp}

Return a JSON object with keys: "subject", "body", "personalized_first_line"
The email should be concise (under 150 words), professional, and have a clear CTA.
"""
    raw = _call_openai(prompt)
    try:
        return json.loads(raw)
    except Exception:
        return {"subject": "Quick question about " + company_name,
                "body": raw,
                "personalized_first_line": ""}


def generate_followup_email(company_name: str, original_subject: str,
                             days_since: int, contact_name: Optional[str],
                             sender_name: str) -> dict:
    prompt = f"""
Write a professional follow-up email:
- Company: {company_name}
- Original email subject: {original_subject}
- Days since original: {days_since}
- Contact: {contact_name or 'Decision Maker'}
- Sender: {sender_name}

Return JSON with keys: "subject", "body"
Keep it short (under 100 words), friendly, and non-pushy.
"""
    raw = _call_openai(prompt)
    try:
        return json.loads(raw)
    except Exception:
        return {"subject": f"Re: {original_subject}", "body": raw}


def generate_company_summary(company_name: str, industry: str, description: str,
                              employee_count: Optional[int], revenue_range: Optional[str]) -> dict:
    prompt = f"""
Analyze this company and provide a structured sales intelligence summary:
- Company: {company_name}
- Industry: {industry}
- Description: {description}
- Employees: {employee_count or 'Unknown'}
- Revenue: {revenue_range or 'Unknown'}

Return JSON with keys:
- "summary": 2-3 sentence company overview
- "key_insights": list of 3 sales insights
- "talking_points": list of 3 conversation starters for a sales call
"""
    raw = _call_openai(prompt)
    try:
        return json.loads(raw)
    except Exception:
        return {"summary": raw, "key_insights": [], "talking_points": []}


def calculate_ai_scores(company_name: str, industry: str, employee_count: Optional[int],
                        revenue_range: Optional[str], description: Optional[str],
                        technologies: Optional[list]) -> dict:
    prompt = f"""
Score this B2B lead on two dimensions (0-100):
- Company: {company_name}
- Industry: {industry}
- Employees: {employee_count or 'Unknown'}
- Revenue: {revenue_range or 'Unknown'}
- Description: {description or 'N/A'}
- Technologies: {', '.join(technologies) if technologies else 'Unknown'}

Return JSON with keys:
- "ai_lead_score": number 0-100
- "buying_intent_score": number 0-100
- "score_breakdown": dict with "fit", "intent", "timing", "budget" scores
- "recommendation": one sentence on next best action
"""
    raw = _call_openai(prompt)
    try:
        data = json.loads(raw)
        return data
    except Exception:
        return {
            "ai_lead_score": 50.0,
            "buying_intent_score": 50.0,
            "score_breakdown": {"fit": 50, "intent": 50, "timing": 50, "budget": 50},
            "recommendation": "Reach out with a personalized message.",
        }


def ai_qualify_leads(criteria: str, companies_data: list) -> list:
    """AI-powered lead qualification based on user criteria"""
    if not companies_data:
        return []

    companies_text = json.dumps([{
        "id": c.get("id"),
        "name": c.get("name"),
        "industry": c.get("industry"),
        "employee_count": c.get("employee_count"),
        "country": c.get("country"),
        "revenue_range": c.get("revenue_range"),
        "description": (c.get("description") or "")[:100],
    } for c in companies_data[:20]])  # limit to 20 for token efficiency

    prompt = f"""
You are a B2B lead qualification expert.

User criteria: "{criteria}"

Companies to evaluate:
{companies_text}

For each company, score 0-100 how well it matches the criteria.
Return a JSON array of objects with:
- "id": company id
- "score": 0-100 qualification score
- "match_reason": brief reason why it matches or doesn't
- "qualified": true/false (score >= 60 = qualified)

Sort by score descending.
"""
    raw = _call_openai(
        prompt,
        system="You are an expert B2B sales analyst. Return only valid JSON arrays."
    )
    try:
        # Try to extract JSON array from response
        start = raw.find("[")
        end = raw.rfind("]") + 1
        if start != -1 and end > start:
            return json.loads(raw[start:end])
    except Exception:
        pass
    return []
