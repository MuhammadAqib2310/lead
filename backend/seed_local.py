"""
Local Dev Seeder - run: python seed_local.py
"""
import sys, random, secrets
sys.path.insert(0, ".")

from app.core.database import SessionLocal, engine, Base
import app.models.user, app.models.company, app.models.contact
import app.models.search, app.models.saved_list, app.models.export
import app.models.subscription, app.models.notification, app.models.favorite, app.models.api_usage

Base.metadata.create_all(bind=engine)
from app.models.user import User
from app.models.company import Company
from app.models.contact import Contact
from app.models.subscription import Subscription
from app.models.notification import Notification
from app.core.security import get_password_hash

db = SessionLocal()

# Admin user
admin = db.query(User).filter(User.email == "admin@leadgen.com").first()
if not admin:
    admin = User(
        email="admin@leadgen.com",
        hashed_password=get_password_hash("Admin@123456"),
        full_name="Admin User",
        is_superuser=True,
        is_verified=True,
        is_active=True,
        api_key=secrets.token_hex(32),
    )
    db.add(admin)
    db.flush()
    db.add(Subscription(
        user_id=admin.id, plan="enterprise",
        monthly_search_limit=99999, monthly_export_limit=9999, monthly_ai_limit=9999,
    ))
    db.add(Notification(
        user_id=admin.id,
        title="Welcome to LeadGen SaaS!",
        message="Your admin account is ready. Start searching leads.",
        type="success",
    ))
    db.commit()
    print("Admin created: admin@leadgen.com / Admin@123456")
else:
    print("Admin already exists")

# Sample companies
if db.query(Company).count() < 5:
    samples = [
        ("Acme Corp",              "Technology",  "United States", "New York"),
        ("BrightPath Solutions",   "Consulting",  "United Kingdom","London"),
        ("NovaTech Industries",    "SaaS",        "Germany",       "Berlin"),
        ("GreenLeaf Healthcare",   "Healthcare",  "Australia",     "Sydney"),
        ("DataSync Analytics",     "Fintech",     "United States", "San Francisco"),
        ("PeakSales Group",        "Finance",     "Singapore",     "Singapore"),
        ("CloudNine Systems",      "Technology",  "Netherlands",   "Amsterdam"),
        ("RetailGenius",           "Retail",      "United States", "Chicago"),
        ("EduForward",             "Education",   "India",         "Mumbai"),
        ("HealthBridge Bio",       "Biotech",     "United States", "Boston"),
        ("SwiftLogistics",         "Logistics",   "France",        "Paris"),
        ("MediaWave Studio",       "Media",       "Canada",        "Toronto"),
        ("RealPro Estates",        "Real Estate", "Australia",     "Melbourne"),
        ("FinEdge Capital",        "Fintech",     "United Kingdom","Manchester"),
        ("SkyReach Marketing",     "Marketing",   "United States", "Austin"),
    ]
    emp_ranges   = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"]
    rev_ranges   = ["<$1M", "$1M-$10M", "$10M-$50M", "$50M-$100M", "$100M+"]
    sizes        = ["Startup", "Small", "Medium", "Enterprise"]
    job_titles   = ["CEO", "Founder", "CTO", "COO", "VP of Sales",
                    "Marketing Manager", "Sales Manager", "HR Manager"]
    first_names  = ["John", "Jane", "Michael", "Sarah", "David", "Emily",
                    "Robert", "Lisa", "James", "Anna"]
    last_names   = ["Smith", "Johnson", "Williams", "Brown", "Jones",
                    "Miller", "Davis", "Wilson", "Taylor", "Anderson"]

    for name, ind, country, city in samples:
        slug = name.lower().replace(" ", "")
        company = Company(
            name=name,
            industry=ind,
            country=country,
            city=city,
            email=f"info@{slug}.com",
            phone=f"+1-{random.randint(200,999)}-{random.randint(100,999)}-{random.randint(1000,9999)}",
            website=f"https://www.{slug}.com",
            linkedin=f"https://linkedin.com/company/{slug}",
            employee_count=random.choice([10, 50, 150, 500, 1200]),
            employee_range=random.choice(emp_ranges),
            revenue_range=random.choice(rev_ranges),
            company_size=random.choice(sizes),
            description=f"{name} is a leading {ind} company providing innovative solutions worldwide.",
            ai_lead_score=round(random.uniform(45, 95), 1),
            buying_intent_score=round(random.uniform(35, 90), 1),
        )
        db.add(company)
        db.flush()

        for _ in range(random.randint(2, 4)):
            fn  = random.choice(first_names)
            ln  = random.choice(last_names)
            ttl = random.choice(job_titles)
            db.add(Contact(
                company_id=company.id,
                first_name=fn,
                last_name=ln,
                full_name=f"{fn} {ln}",
                job_title=ttl,
                email=f"{fn.lower()}.{ln.lower()}@{slug}.com",
                linkedin=f"https://linkedin.com/in/{fn.lower()}-{ln.lower()}",
                is_decision_maker=1 if ttl in ("CEO", "Founder", "CTO", "COO") else 0,
                seniority="C-Suite" if ttl in ("CEO", "CTO", "COO", "Founder") else "Manager",
            ))

    db.commit()
    print(f"Seeded {db.query(Company).count()} companies with contacts")

db.close()
print("\nDatabase ready!")
print("  Admin:    admin@leadgen.com")
print("  Password: Admin@123456")
print("\nNow run:  python -m uvicorn app.main:app --reload --port 8000")
