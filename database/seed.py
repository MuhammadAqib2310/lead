"""
Database Seeder - Creates admin user + sample lead data
Run: python database/seed.py
"""
import sys
import os
import secrets
import random

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

# Make sure backend is on path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app.core.database import SessionLocal, engine, Base
from app.models.user import User
from app.models.company import Company
from app.models.contact import Contact
from app.models.subscription import Subscription
from app.models.notification import Notification
from app.core.security import get_password_hash
from app.core.config import settings

Base.metadata.create_all(bind=engine)

INDUSTRIES = [
    "Technology", "Healthcare", "Finance", "Retail", "Manufacturing",
    "Real Estate", "Education", "Marketing", "Consulting", "E-commerce",
    "SaaS", "Fintech", "Biotech", "Logistics", "Media",
]

COUNTRIES = ["United States", "United Kingdom", "Canada", "Australia", "Germany",
             "France", "India", "Singapore", "Netherlands", "Sweden"]

EMPLOYEE_RANGES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"]
REVENUE_RANGES = ["<$1M", "$1M-$10M", "$10M-$50M", "$50M-$100M", "$100M+"]
SIZES = ["Startup", "Small", "Medium", "Enterprise"]

TITLES = ["CEO", "Founder", "CTO", "COO", "VP of Sales", "Marketing Manager",
          "HR Manager", "Sales Manager", "CFO", "CMO", "Director of Sales"]


def seed():
    db = SessionLocal()
    try:
        # --- Admin User ---
        admin = db.query(User).filter(User.email == settings.FIRST_SUPERUSER_EMAIL).first()
        if not admin:
            admin = User(
                email=settings.FIRST_SUPERUSER_EMAIL,
                hashed_password=get_password_hash(settings.FIRST_SUPERUSER_PASSWORD),
                full_name="Admin User",
                is_superuser=True,
                is_verified=True,
                is_active=True,
                api_key=secrets.token_hex(32),
            )
            db.add(admin)
            db.flush()
            sub = Subscription(user_id=admin.id, plan="enterprise",
                                monthly_search_limit=99999, monthly_export_limit=9999, monthly_ai_limit=9999)
            db.add(sub)
            notif = Notification(user_id=admin.id, title="Welcome to LeadGen SaaS!",
                                  message="Your admin account is ready.", type="success")
            db.add(notif)
            print(f"✅ Admin created: {settings.FIRST_SUPERUSER_EMAIL}")

        # --- Sample Companies ---
        if db.query(Company).count() < 50:
            sample_companies = [
                ("Acme Corp", "Technology", "United States"),
                ("BrightPath Solutions", "Consulting", "United Kingdom"),
                ("NovaTech Industries", "Manufacturing", "Germany"),
                ("SkyReach Marketing", "Marketing", "Canada"),
                ("GreenLeaf Healthcare", "Healthcare", "Australia"),
                ("DataSync Analytics", "SaaS", "United States"),
                ("PeakSales Group", "Finance", "Singapore"),
                ("CloudNine Systems", "Technology", "Netherlands"),
                ("RetailGenius", "Retail", "United States"),
                ("EduForward", "Education", "India"),
                ("FinEdge Capital", "Fintech", "United Kingdom"),
                ("HealthBridge", "Biotech", "United States"),
                ("SwiftLogistics", "Logistics", "France"),
                ("MediaWave Studio", "Media", "Canada"),
                ("RealPro Estates", "Real Estate", "Australia"),
            ]
            for i, (name, industry, country) in enumerate(sample_companies):
                company = Company(
                    name=name,
                    industry=industry,
                    country=country,
                    city=random.choice(["New York", "London", "Berlin", "Toronto", "Sydney",
                                         "Singapore", "Amsterdam", "Paris", "Mumbai", "Dubai"]),
                    state=random.choice(["California", "New York", "Texas", "Florida", "Washington"]),
                    website=f"https://www.{name.lower().replace(' ', '')}.com",
                    email=f"info@{name.lower().replace(' ', '')}.com",
                    phone=f"+1-{random.randint(200,999)}-{random.randint(100,999)}-{random.randint(1000,9999)}",
                    linkedin=f"https://linkedin.com/company/{name.lower().replace(' ', '-')}",
                    employee_count=random.choice([10, 50, 100, 500, 1000, 5000]),
                    employee_range=random.choice(EMPLOYEE_RANGES),
                    revenue_range=random.choice(REVENUE_RANGES),
                    company_size=random.choice(SIZES),
                    description=f"{name} is a leading {industry.lower()} company providing innovative solutions.",
                    ai_lead_score=round(random.uniform(40, 95), 1),
                    buying_intent_score=round(random.uniform(30, 90), 1),
                )
                db.add(company)
                db.flush()

                # Add contacts
                for j in range(random.randint(2, 4)):
                    first_names = ["John", "Jane", "Michael", "Sarah", "David", "Emily", "Robert", "Lisa"]
                    last_names = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Miller", "Davis", "Wilson"]
                    fname = random.choice(first_names)
                    lname = random.choice(last_names)
                    title = random.choice(TITLES)
                    contact = Contact(
                        company_id=company.id,
                        first_name=fname,
                        last_name=lname,
                        full_name=f"{fname} {lname}",
                        job_title=title,
                        email=f"{fname.lower()}.{lname.lower()}@{name.lower().replace(' ', '')}.com",
                        linkedin=f"https://linkedin.com/in/{fname.lower()}-{lname.lower()}",
                        is_decision_maker=1 if title in ["CEO", "Founder", "CTO", "COO"] else 0,
                        seniority="C-Suite" if "CEO" in title or "CTO" in title or "COO" in title else "Manager",
                    )
                    db.add(contact)

            print("✅ Sample companies and contacts seeded")

        db.commit()
        print("\n🎉 Database seeded successfully!")
        print(f"   Admin: {settings.FIRST_SUPERUSER_EMAIL}")
        print(f"   Password: {settings.FIRST_SUPERUSER_PASSWORD}")

    finally:
        db.close()


if __name__ == "__main__":
    seed()
