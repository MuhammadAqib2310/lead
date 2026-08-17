"""
Fix admin user - run: python fix_admin.py
"""
import sys
sys.path.insert(0, ".")

# Must import ALL models first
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

from app.core.database import SessionLocal, engine, Base
from app.models.user import User, UserRole
from app.models.subscription import Subscription
from app.core.security import get_password_hash, verify_password
import secrets

Base.metadata.create_all(bind=engine)
db = SessionLocal()

admin = db.query(User).filter(User.email == "admin@leadgen.com").first()

if admin:
    print(f"Admin found: {admin.email}")
    print(f"  role:         {admin.role}")
    print(f"  is_superuser: {admin.is_superuser}")
    print(f"  is_active:    {admin.is_active}")
    print(f"  is_verified:  {admin.is_verified}")
    pwd_ok = verify_password("Admin@123456", admin.hashed_password)
    print(f"  password OK:  {pwd_ok}")

    # Fix everything
    admin.role = UserRole.admin
    admin.is_superuser = True
    admin.is_active = True
    admin.is_verified = True

    if not pwd_ok:
        admin.hashed_password = get_password_hash("Admin@123456")
        print("  Password RESET to: Admin@123456")

    if not admin.api_key:
        admin.api_key = secrets.token_hex(32)

    db.commit()
    print("\nAdmin fixed!")

else:
    print("Admin NOT found - creating fresh...")
    from app.models.notification import Notification
    admin = User(
        email="admin@leadgen.com",
        hashed_password=get_password_hash("Admin@123456"),
        full_name="Admin User",
        role=UserRole.admin,
        is_superuser=True,
        is_verified=True,
        is_active=True,
        api_key=secrets.token_hex(32),
    )
    db.add(admin)
    db.flush()
    db.add(Subscription(
        user_id=admin.id,
        plan="enterprise",
        monthly_search_limit=99999,
        monthly_export_limit=9999,
        monthly_ai_limit=9999,
    ))
    db.add(Notification(
        user_id=admin.id,
        title="Welcome to LeadGen SaaS!",
        message="Admin account is ready.",
        type="success",
    ))
    db.commit()
    print("Admin created!")

# Final verify
admin = db.query(User).filter(User.email == "admin@leadgen.com").first()
print(f"\nFinal state:")
print(f"  email:        {admin.email}")
print(f"  role:         {admin.role}")
print(f"  is_superuser: {admin.is_superuser}")
print(f"  is_active:    {admin.is_active}")
print(f"  is_verified:  {admin.is_verified}")
print(f"  password:     {verify_password('Admin@123456', admin.hashed_password)}")

db.close()
print("\nNow login with:")
print("  Email:    admin@leadgen.com")
print("  Password: Admin@123456")
