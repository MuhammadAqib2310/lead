"""
Bulk seed - 500+ companies across many countries
Run: python seed_bulk.py
"""
import sys, random, secrets
sys.path.insert(0, ".")

import app.models.user, app.models.company, app.models.contact
import app.models.search, app.models.saved_list, app.models.export
import app.models.subscription, app.models.notification, app.models.favorite, app.models.api_usage

from app.core.database import SessionLocal, engine, Base
from app.models.company import Company
from app.models.contact import Contact

Base.metadata.create_all(bind=engine)
db = SessionLocal()

# ── DATA POOLS ────────────────────────────────────────────
COUNTRIES_CITIES = {
    "United States":    ["New York","San Francisco","Los Angeles","Chicago","Austin","Seattle","Boston","Miami","Dallas","Denver"],
    "United Kingdom":   ["London","Manchester","Birmingham","Edinburgh","Bristol","Leeds","Liverpool","Glasgow","Oxford","Cambridge"],
    "Canada":           ["Toronto","Vancouver","Montreal","Calgary","Ottawa","Edmonton","Quebec City","Winnipeg","Halifax","Victoria"],
    "Australia":        ["Sydney","Melbourne","Brisbane","Perth","Adelaide","Gold Coast","Canberra","Hobart","Darwin","Newcastle"],
    "Germany":          ["Berlin","Munich","Hamburg","Frankfurt","Cologne","Stuttgart","Dusseldorf","Leipzig","Dresden","Nuremberg"],
    "France":           ["Paris","Lyon","Marseille","Toulouse","Nice","Nantes","Strasbourg","Bordeaux","Lille","Rennes"],
    "India":            ["Mumbai","Bangalore","Delhi","Hyderabad","Chennai","Pune","Kolkata","Ahmedabad","Jaipur","Surat"],
    "Singapore":        ["Singapore","Jurong East","Tampines","Woodlands","Ang Mo Kio","Bedok","Clementi","Toa Payoh","Pasir Ris","Yishun"],
    "Netherlands":      ["Amsterdam","Rotterdam","The Hague","Utrecht","Eindhoven","Tilburg","Groningen","Almere","Breda","Nijmegen"],
    "Pakistan":         ["Karachi","Lahore","Islamabad","Rawalpindi","Faisalabad","Peshawar","Quetta","Multan","Sialkot","Hyderabad"],
    "UAE":              ["Dubai","Abu Dhabi","Sharjah","Ajman","Ras Al Khaimah","Fujairah","Al Ain","Umm Al Quwain","Khor Fakkan","Dibba"],
    "Saudi Arabia":     ["Riyadh","Jeddah","Mecca","Medina","Dammam","Khobar","Tabuk","Abha","Taif","Qatif"],
    "Brazil":           ["Sao Paulo","Rio de Janeiro","Brasilia","Salvador","Fortaleza","Belo Horizonte","Manaus","Curitiba","Recife","Porto Alegre"],
    "South Africa":     ["Johannesburg","Cape Town","Durban","Pretoria","Port Elizabeth","Bloemfontein","East London","Nelspruit","Polokwane","Kimberley"],
    "Sweden":           ["Stockholm","Gothenburg","Malmo","Uppsala","Vasteras","Orebro","Linkoping","Helsingborg","Jonkoping","Norrkoping"],
    "Spain":            ["Madrid","Barcelona","Valencia","Seville","Zaragoza","Malaga","Murcia","Palma","Las Palmas","Bilbao"],
    "Italy":            ["Rome","Milan","Naples","Turin","Palermo","Genoa","Bologna","Florence","Bari","Catania"],
    "Japan":            ["Tokyo","Osaka","Yokohama","Nagoya","Sapporo","Fukuoka","Kobe","Kyoto","Kawasaki","Saitama"],
    "China":            ["Shanghai","Beijing","Shenzhen","Guangzhou","Chengdu","Hangzhou","Wuhan","Xian","Nanjing","Tianjin"],
    "South Korea":      ["Seoul","Busan","Incheon","Daegu","Daejeon","Gwangju","Suwon","Ulsan","Changwon","Seongnam"],
}

INDUSTRIES = [
    "Technology", "Healthcare", "Finance", "Retail", "Manufacturing",
    "SaaS", "Fintech", "Biotech", "Logistics", "Media",
    "Education", "Marketing", "Consulting", "Real Estate", "E-commerce",
    "Telecommunications", "Energy", "Food & Beverage", "Automotive", "Insurance",
    "Legal", "HR & Recruiting", "Cybersecurity", "AI & Machine Learning", "Cloud Services",
]

EMPLOYEE_RANGES = ["1-10","11-50","51-200","201-500","501-1000","1000+"]
REVENUE_RANGES  = ["<$1M","$1M-$10M","$10M-$50M","$50M-$100M","$100M+"]
COMPANY_SIZES   = ["Startup","Small","Medium","Large","Enterprise"]

COMPANY_WORDS   = [
    "Tech","Solutions","Systems","Group","Services","Digital","Global","Smart","Cloud","Data",
    "Nexus","Apex","Prime","Nova","Pulse","Bridge","Core","Edge","Spark","Flow",
    "Wave","Shift","Forge","Link","Hub","Boost","Grow","Rise","Peak","Sync",
    "Pro","Plus","Max","Net","Soft","Labs","Works","Ventures","Partners","Innovations",
    "Analytics","Dynamics","Metrics","Insights","Vision","Future","Next","Advanced","Elite","Direct",
]

COMPANY_SUFFIXES = [
    "Inc","LLC","Ltd","Corp","Group","Holdings","Technologies","Solutions","Ventures","Partners",
    "Systems","Services","Digital","Global","International",
]

FIRST_NAMES = [
    "James","Mary","Robert","Patricia","John","Jennifer","Michael","Linda","David","Barbara",
    "William","Elizabeth","Richard","Susan","Joseph","Jessica","Thomas","Sarah","Charles","Karen",
    "Ahmed","Fatima","Muhammad","Aisha","Omar","Zara","Ali","Noor","Hassan","Leila",
    "Raj","Priya","Amit","Deepa","Vikram","Anita","Sanjay","Pooja","Arjun","Kavya",
    "Wei","Mei","Jun","Ying","Hao","Xin","Feng","Jing","Long","Yan",
    "Hans","Anna","Klaus","Maria","Franz","Sophie","Karl","Emma","Fritz","Laura",
]

LAST_NAMES = [
    "Smith","Johnson","Williams","Brown","Jones","Garcia","Miller","Davis","Wilson","Moore",
    "Khan","Ahmed","Ali","Hassan","Sheikh","Malik","Chaudhry","Iqbal","Baig","Siddiqui",
    "Patel","Shah","Sharma","Gupta","Kumar","Singh","Verma","Joshi","Mehta","Nair",
    "Wang","Li","Zhang","Liu","Chen","Yang","Huang","Zhao","Wu","Zhou",
    "Muller","Schmidt","Schneider","Fischer","Weber","Meyer","Wagner","Becker","Schulz","Hoffmann",
]

JOB_TITLES = [
    "CEO","Founder","Co-Founder","CTO","COO","CFO","CMO","VP of Sales",
    "VP of Marketing","Director of Sales","Head of Business Development",
    "Sales Manager","Marketing Manager","HR Manager","Operations Manager",
    "Product Manager","Engineering Manager","Business Development Manager",
]

# ── GENERATE COMPANIES ────────────────────────────────────
existing = db.query(Company).count()
print(f"Existing companies: {existing}")

companies_to_add = []
contacts_to_add  = []

target = 500
added  = 0

all_countries = list(COUNTRIES_CITIES.keys())

for country in all_countries:
    cities = COUNTRIES_CITIES[country]
    per_country = target // len(all_countries) + 5   # ~25 per country

    for _ in range(per_country):
        w1   = random.choice(COMPANY_WORDS)
        w2   = random.choice(COMPANY_WORDS)
        suf  = random.choice(COMPANY_SUFFIXES)
        name = f"{w1}{w2} {suf}"
        slug = name.lower().replace(" ", "").replace(".", "")
        city = random.choice(cities)
        ind  = random.choice(INDUSTRIES)
        emp  = random.choice([10, 25, 75, 200, 600, 1500, 5000])

        c = Company(
            name=name,
            industry=ind,
            country=country,
            city=city,
            state=city,
            email=f"info@{slug}.com",
            phone=f"+{random.randint(1,99)}-{random.randint(100,999)}-{random.randint(1000000,9999999)}",
            website=f"https://www.{slug}.com",
            linkedin=f"https://linkedin.com/company/{slug}",
            twitter=f"https://twitter.com/{slug}",
            address=f"{random.randint(1,999)} {random.choice(['Main','Oak','Pine','Elm','Market','Park'])} Street",
            postal_code=str(random.randint(10000, 99999)),
            employee_count=emp,
            employee_range=random.choice(EMPLOYEE_RANGES),
            revenue_range=random.choice(REVENUE_RANGES),
            company_size=random.choice(COMPANY_SIZES),
            description=f"{name} is a leading {ind.lower()} company based in {city}, {country}. We provide innovative solutions to businesses worldwide.",
            founded_year=random.randint(1990, 2023),
            ai_lead_score=round(random.uniform(40, 97), 1),
            buying_intent_score=round(random.uniform(30, 95), 1),
        )
        companies_to_add.append(c)
        added += 1

# Bulk insert companies
for c in companies_to_add:
    db.add(c)

db.flush()  # get IDs

# Add contacts for each company
for c in companies_to_add:
    num_contacts = random.randint(1, 4)
    for _ in range(num_contacts):
        fn    = random.choice(FIRST_NAMES)
        ln    = random.choice(LAST_NAMES)
        title = random.choice(JOB_TITLES)
        slug2 = c.name.lower().replace(" ","").replace(".","")
        contact = Contact(
            company_id=c.id,
            first_name=fn,
            last_name=ln,
            full_name=f"{fn} {ln}",
            job_title=title,
            email=f"{fn.lower()}.{ln.lower()}@{slug2}.com",
            linkedin=f"https://linkedin.com/in/{fn.lower()}-{ln.lower()}-{random.randint(100,999)}",
            is_decision_maker=1 if title in ("CEO","Founder","Co-Founder","CTO","COO","CFO") else 0,
            seniority="C-Suite" if title in ("CEO","Founder","Co-Founder","CTO","COO","CFO") else "Manager",
            department=random.choice(["Sales","Marketing","Engineering","HR","Finance","Operations"]),
        )
        contacts_to_add.append(contact)

for ct in contacts_to_add:
    db.add(ct)

db.commit()

total = db.query(Company).count()
print(f"\n✅ Done!")
print(f"   Added:  {added} new companies")
print(f"   Total:  {total} companies in DB")
print(f"   Countries: {len(all_countries)}")
print(f"\nCountry breakdown:")
for country in all_countries:
    count = db.query(Company).filter(Company.country == country).count()
    print(f"   {country:20s}: {count} companies")

db.close()
