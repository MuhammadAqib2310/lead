"""Check and create admin user"""
import sys
sys.path.insert(0, '.')

# Import all models first
import app.models.user
import app.models.company
import app.models.contact
import app.models.search
import app.models.saved_list
import app.models.export
import app.models.subscription
import app.models.notification
import app.models.favorite
import app.models.api_usage
import app.models.pipeline
import app.models.outreach
import app.models.team
import app.models.webhook_integration

from app.core.database import SessionLocal, engine, Base
from app.core.security import verify_password, get_password_hash
from app.models.user import User, UserRole
from app.models.subscription import Subscription
import secrets

Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:
    admin_email = "admin@leadgen.com"
    admin_password = "Admin@123456"

    admin = db.query(User).filter(User.email == admin_email).first()

    if admin:
        print(f"✅ Admin user EXISTS: {admin.email}")
        print(f"   is_superuser: {admin.is_superuser}")
        print(f"   is_active:    {admin.is_active}")
        print(f"   is_verified:  {admin.is_verified}")
        print(f"   role:         {admin.role}")
        pwd_ok = verify_password(admin_password, admin.hashed_password)
        print(f"   password OK:  {pwd_ok}")

        if not pwd_ok:
            print("🔧 Fixing password...")
            admin.hashed_password = get_password_hash(admin_password)

        # Fix any missing flags
        admin.is_superuser = True
        admin.is_active = True
        admin.is_verified = True
        admin.role = UserRole.admin
        db.commit()
        print("✅ Admin user flags corrected")
    else:
        print("❌ Admin user NOT found — creating now...")
        admin = User(
            email=admin_email,
            hashed_password=get_password_hash(admin_password),
            full_name="Admin",
            role=UserRole.admin,
            is_superuser=True,
            is_active=True,
            is_verified=True,
            api_key=secrets.token_hex(32),
        )
        db.add(admin)
        db.flush()

        # Create subscription
        sub = db.query(Subscription).filter(Subscription.user_id == admin.id).first()
        if not sub:
            sub = Subscription(
                user_id=admin.id,
                plan="enterprise",
                monthly_search_limit=999999,
                monthly_export_limit=999999,
                monthly_ai_limit=999999,
            )
            db.add(sub)

        db.commit()
        print(f"✅ Admin created: {admin_email} / {admin_password}")

    print(f"\nTotal users in DB: {db.query(User).count()}")

finally:
    db.close()
