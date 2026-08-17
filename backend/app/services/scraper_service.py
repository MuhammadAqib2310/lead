"""
Website Scraper Service
Scrapes company info, emails, phone, social links from any URL
No external dependencies beyond httpx + beautifulsoup4
"""
import re
import httpx
from bs4 import BeautifulSoup
from urllib.parse import urlparse, urljoin
from typing import Optional


HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
}

# Regex patterns
EMAIL_RE    = re.compile(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}")
PHONE_RE    = re.compile(r"[\+\(]?[0-9][0-9\s\-\(\)\.]{7,}[0-9]")
LINKEDIN_RE = re.compile(r"https?://(?:www\.)?linkedin\.com/(?:company|in)/[a-zA-Z0-9\-\_\.]+")
TWITTER_RE  = re.compile(r"https?://(?:www\.)?(?:twitter|x)\.com/[a-zA-Z0-9_]+")
FACEBOOK_RE = re.compile(r"https?://(?:www\.)?facebook\.com/[a-zA-Z0-9_.]+")
INSTAGRAM_RE= re.compile(r"https?://(?:www\.)?instagram\.com/[a-zA-Z0-9_.]+")

# Tech stack detection
TECH_SIGNATURES = {
    "WordPress":  ["wp-content", "wp-includes", "wordpress"],
    "Shopify":    ["cdn.shopify.com", "shopify"],
    "React":      ["react.min.js", "_next/static", "__reactFiber"],
    "Next.js":    ["_next/static", "__NEXT_DATA__"],
    "Angular":    ["ng-version", "angular"],
    "Vue.js":     ["vue.min.js", "v-bind", "__vue"],
    "Bootstrap":  ["bootstrap.min.css", "bootstrap.css"],
    "Tailwind":   ["tailwind"],
    "jQuery":     ["jquery.min.js", "jquery-"],
    "Wix":        ["wix.com", "wixsite.com"],
    "Squarespace":["squarespace.com", "static.squarespace"],
    "Webflow":    ["webflow.com", "webflow.css"],
    "HubSpot":    ["hubspot.com", "hs-analytics"],
    "Salesforce": ["salesforce.com", "force.com"],
    "Google Analytics": ["google-analytics.com", "gtag/js", "UA-"],
    "Stripe":     ["stripe.com/v3", "js.stripe.com"],
    "Intercom":   ["intercom.io", "widget.intercom.io"],
    "Zendesk":    ["zendesk.com", "zdassets.com"],
}


def clean_url(url: str) -> str:
    """Ensure URL has a scheme."""
    url = url.strip()
    if not url.startswith(("http://", "https://")):
        url = "https://" + url
    return url


def get_domain(url: str) -> str:
    parsed = urlparse(clean_url(url))
    return parsed.netloc.replace("www.", "")


def detect_tech(html: str) -> list:
    found = []
    html_lower = html.lower()
    for tech, sigs in TECH_SIGNATURES.items():
        if any(sig.lower() in html_lower for sig in sigs):
            found.append(tech)
    return found


def extract_emails(text: str, domain: str) -> list:
    emails = list(set(EMAIL_RE.findall(text)))
    # Filter out common noise
    blocked = ["example.com", "sentry.io", "w3.org", "schema.org",
               "purl.org", "placeholder", "test@", "email@"]
    emails = [e.lower() for e in emails if not any(b in e.lower() for b in blocked)]
    # Prioritize domain emails
    domain_emails = [e for e in emails if domain in e]
    other_emails  = [e for e in emails if domain not in e]
    return (domain_emails + other_emails)[:10]


def extract_phones(text: str) -> list:
    phones = PHONE_RE.findall(text)
    cleaned = []
    seen = set()
    for p in phones:
        p = p.strip()
        if len(p) >= 7 and p not in seen:
            seen.add(p)
            cleaned.append(p)
    return cleaned[:5]


def extract_socials(html: str) -> dict:
    return {
        "linkedin":  (LINKEDIN_RE.findall(html) or [None])[0],
        "twitter":   (TWITTER_RE.findall(html) or [None])[0],
        "facebook":  (FACEBOOK_RE.findall(html) or [None])[0],
        "instagram": (INSTAGRAM_RE.findall(html) or [None])[0],
    }


def extract_meta(soup: BeautifulSoup) -> dict:
    """Extract og tags and meta description."""
    result = {}

    # Title
    title_tag = soup.find("title")
    if title_tag:
        result["title"] = title_tag.get_text(strip=True)

    # Meta description
    desc = soup.find("meta", attrs={"name": re.compile("description", re.I)})
    if desc:
        result["description"] = desc.get("content", "")[:500]

    # OG tags
    og_desc = soup.find("meta", attrs={"property": "og:description"})
    if og_desc and not result.get("description"):
        result["description"] = og_desc.get("content", "")[:500]

    og_site = soup.find("meta", attrs={"property": "og:site_name"})
    if og_site:
        result["og_site_name"] = og_site.get("content", "")

    return result


async def scrape_website(url: str) -> dict:
    """
    Main scraper function.
    Returns all extracted company data from a URL.
    """
    url = clean_url(url)
    domain = get_domain(url)

    result = {
        "url":          url,
        "domain":       domain,
        "name":         None,
        "description":  None,
        "emails":       [],
        "phones":       [],
        "linkedin":     None,
        "twitter":      None,
        "facebook":     None,
        "instagram":    None,
        "technologies": [],
        "error":        None,
    }

    try:
        async with httpx.AsyncClient(
            headers=HEADERS,
            timeout=15,
            follow_redirects=True,
            verify=False,
        ) as client:
            resp = await client.get(url)
            html = resp.text

        soup = BeautifulSoup(html, "html.parser")

        # Remove script/style noise for text extraction
        for tag in soup(["script", "style", "noscript"]):
            tag.decompose()

        text = soup.get_text(separator=" ", strip=True)

        # Meta info
        meta = extract_meta(soup)
        result["description"] = meta.get("description") or meta.get("title")
        result["name"] = (
            meta.get("og_site_name") or
            meta.get("title", "").split("|")[0].split("-")[0].strip()
        )

        # Emails — from text + href="mailto:"
        mailto_emails = [
            a["href"].replace("mailto:", "").split("?")[0].strip()
            for a in soup.find_all("a", href=re.compile("^mailto:", re.I))
        ]
        all_emails = list(set(mailto_emails + EMAIL_RE.findall(html)))
        result["emails"] = extract_emails(" ".join(all_emails), domain)

        # Phones — from text + href="tel:"
        tel_phones = [
            a["href"].replace("tel:", "").strip()
            for a in soup.find_all("a", href=re.compile("^tel:", re.I))
        ]
        result["phones"] = list(set(tel_phones + extract_phones(text)))[:5]

        # Social links
        socials = extract_socials(html)
        result.update(socials)

        # Tech stack
        result["technologies"] = detect_tech(html)

        # Also try /contact page for more info
        contact_url = urljoin(url, "/contact")
        try:
            async with httpx.AsyncClient(headers=HEADERS, timeout=8,
                                          follow_redirects=True, verify=False) as client:
                cr = await client.get(contact_url)
                if cr.status_code == 200:
                    contact_soup = BeautifulSoup(cr.text, "html.parser")
                    for tag in contact_soup(["script", "style"]):
                        tag.decompose()
                    ct = contact_soup.get_text(separator=" ")
                    extra_emails = extract_emails(ct, domain)
                    extra_phones = extract_phones(ct)
                    for e in extra_emails:
                        if e not in result["emails"]:
                            result["emails"].append(e)
                    for p in extra_phones:
                        if p not in result["phones"]:
                            result["phones"].append(p)
        except Exception:
            pass  # Contact page optional

    except httpx.TimeoutException:
        result["error"] = "Website took too long to respond (timeout)"
    except httpx.ConnectError:
        result["error"] = "Could not connect to the website"
    except Exception as e:
        result["error"] = f"Failed to scrape: {str(e)[:100]}"

    return result
