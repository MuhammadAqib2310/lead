"""
Daily Lead Discovery Service
Automatically discovers and adds new leads using public data sources + AI scoring
No paid API needed — uses free sources (Google, Bing, Yellow Pages, LinkedIn scraping)
"""
import httpx
import asyncio
import json
import re
from typing import List, Dict, Optional
from urllib.parse import quote_plus
from bs4 import BeautifulSoup

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml",
    "Accept-Language": "en-US,en;q=0.9",
}

# ── Free company discovery sources ───────────────────────────────────────────

async def discover_from_bing(query: str, limit: int = 10) -> List[Dict]:
    """Search Bing for companies matching a query, extract basic info."""
    url = f"https://www.bing.com/search?q={quote_plus(query)}&count={limit}"
    results = []
    try:
        async with httpx.AsyncClient(headers=HEADERS, timeout=15, verify=False) as client:
            resp = await client.get(url)
            soup = BeautifulSoup(resp.text, "html.parser")

            # Extract search result cards
            for item in soup.select(".b_algo")[:limit]:
                title_el = item.select_one("h2 a")
                desc_el   = item.select_one(".b_caption p")
                if not title_el:
                    continue

                title = title_el.get_text(strip=True)
                link  = title_el.get("href", "")
                desc  = desc_el.get_text(strip=True) if desc_el else ""

                # Skip non-company results
                if not link.startswith("http") or any(
                    x in link.lower() for x in
                    ["wikipedia", "youtube", "facebook.com/", "twitter.com/", "linkedin.com/in/"]
                ):
                    continue

                results.append({
                    "name":        title,
                    "website":     link,
                    "description": desc[:300],
                    "source":      "bing_search",
                })

    except Exception as e:
        print(f"[Discovery] Bing search error: {e}")

    return results


async def discover_from_yellow_pages(industry: str, location: str, limit: int = 15) -> List[Dict]:
    """Scrape Yellow Pages for business listings."""
    search_term  = quote_plus(industry)
    location_enc = quote_plus(location)
    url = f"https://www.yellowpages.com/search?search_terms={search_term}&geo_location_terms={location_enc}"
    results = []

    try:
        async with httpx.AsyncClient(headers=HEADERS, timeout=15, verify=False) as client:
            resp = await client.get(url)
            soup = BeautifulSoup(resp.text, "html.parser")

            for card in soup.select(".result.organic")[:limit]:
                name_el    = card.select_one(".business-name")
                phone_el   = card.select_one(".phone")
                address_el = card.select_one(".street-address")
                city_el    = card.select_one(".city")
                website_el = card.select_one("a.track-visit-website")

                if not name_el:
                    continue

                results.append({
                    "name":     name_el.get_text(strip=True),
                    "phone":    phone_el.get_text(strip=True) if phone_el else None,
                    "address":  address_el.get_text(strip=True) if address_el else None,
                    "city":     city_el.get_text(strip=True) if city_el else None,
                    "country":  location,
                    "website":  website_el.get("href") if website_el else None,
                    "industry": industry,
                    "source":   "yellow_pages",
                })

    except Exception as e:
        print(f"[Discovery] Yellow Pages error: {e}")

    return results


async def discover_from_crunchbase_free(industry: str, limit: int = 10) -> List[Dict]:
    """Discover startups from free Crunchbase-style public data via Bing."""
    query = f'site:crunchbase.com/organization {industry} startup company'
    return await discover_from_bing(query, limit)


async def discover_github_companies(topic: str, limit: int = 10) -> List[Dict]:
    """Find tech companies from GitHub organizations."""
    url = f"https://github.com/search?q={quote_plus(topic)}&type=repositories&s=stars"
    results = []
    try:
        async with httpx.AsyncClient(headers=HEADERS, timeout=15, verify=False) as client:
            resp = await client.get(url)
            soup = BeautifulSoup(resp.text, "html.parser")

            for card in soup.select(".repo-list-item")[:limit]:
                name_el = card.select_one("a[data-hydro-click]")
                desc_el = card.select_one("p.color-fg-muted")
                if not name_el:
                    continue

                full_name = name_el.get_text(strip=True)
                org = full_name.split("/")[0] if "/" in full_name else full_name
                results.append({
                    "name":        org,
                    "website":     f"https://github.com/{org}",
                    "description": desc_el.get_text(strip=True) if desc_el else "",
                    "industry":    topic,
                    "source":      "github",
                })

    except Exception as e:
        print(f"[Discovery] GitHub error: {e}")

    return results


# ── AI scoring for discovered leads ──────────────────────────────────────────

def ai_score_lead(name: str, description: str, industry: str) -> Dict:
    """Quick AI scoring without full OpenAI call — rule-based scoring."""
    score = 50.0
    intent = 50.0

    desc_lower = (description or "").lower()
    name_lower = (name or "").lower()

    # Positive signals
    growth_words  = ["growing", "expanding", "launched", "raised", "funding", "series", "hired"]
    tech_words    = ["saas", "platform", "software", "cloud", "ai", "ml", "api", "digital"]
    size_words    = ["enterprise", "global", "international", "fortune"]
    intent_words  = ["looking for", "seeking", "hiring", "need", "want to", "partner"]

    for word in growth_words:
        if word in desc_lower:
            score  += 5
            intent += 8

    for word in tech_words:
        if word in desc_lower or word in name_lower:
            score += 4

    for word in size_words:
        if word in desc_lower:
            score += 3

    for word in intent_words:
        if word in desc_lower:
            intent += 10

    # Industry boost
    high_value = ["saas", "fintech", "healthtech", "ai", "machine learning",
                  "cloud", "cybersecurity", "ecommerce", "b2b"]
    if any(h in (industry or "").lower() for h in high_value):
        score += 10

    return {
        "ai_lead_score":       min(score, 100.0),
        "buying_intent_score": min(intent, 100.0),
    }


# ── Main discovery function ───────────────────────────────────────────────────

async def run_discovery(
    industries: List[str],
    countries:  List[str],
    limit_per_combo: int = 10,
) -> List[Dict]:
    """
    Main entry point — discover leads for given industries + countries.
    Returns list of raw lead dicts ready for DB insertion.
    """
    all_leads = []

    for industry in industries:
        for country in countries:
            # Multiple sources
            tasks = [
                discover_from_bing(f'"{industry}" companies {country} B2B', limit_per_combo),
                discover_from_yellow_pages(industry, country, limit_per_combo),
            ]

            # Add GitHub for tech industries
            if any(t in industry.lower() for t in ["tech", "saas", "software", "ai", "cloud"]):
                tasks.append(discover_github_companies(industry, limit_per_combo // 2))

            results = await asyncio.gather(*tasks, return_exceptions=True)

            for batch in results:
                if isinstance(batch, Exception):
                    continue
                for lead in batch:
                    scores = ai_score_lead(
                        lead.get("name", ""),
                        lead.get("description", ""),
                        lead.get("industry", industry),
                    )
                    lead.update(scores)
                    lead.setdefault("industry", industry)
                    lead.setdefault("country",  country)
                    all_leads.append(lead)

    # Deduplicate by name similarity
    seen_names = set()
    deduped = []
    for lead in all_leads:
        key = re.sub(r"[^a-z0-9]", "", (lead.get("name") or "").lower())
        if key and key not in seen_names and len(key) > 2:
            seen_names.add(key)
            deduped.append(lead)

    return deduped
