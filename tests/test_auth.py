"""
Unit Tests - Authentication
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.core.database import Base, get_db

# Test database (SQLite in-memory)
SQLALCHEMY_TEST_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_TEST_URL, connect_args={"check_same_thread": False})
TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base.metadata.create_all(bind=engine)


def override_get_db():
    db = TestSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


def test_register_user():
    res = client.post("/api/v1/auth/register", json={
        "email": "test@example.com",
        "password": "TestPass123",
        "full_name": "Test User",
    })
    assert res.status_code == 201
    data = res.json()
    assert data["email"] == "test@example.com"
    assert "hashed_password" not in data


def test_register_duplicate_email():
    client.post("/api/v1/auth/register", json={
        "email": "dupe@example.com", "password": "TestPass123",
    })
    res = client.post("/api/v1/auth/register", json={
        "email": "dupe@example.com", "password": "TestPass123",
    })
    assert res.status_code == 400


def test_login_success():
    client.post("/api/v1/auth/register", json={
        "email": "login@example.com", "password": "TestPass123",
    })
    res = client.post("/api/v1/auth/login", json={
        "email": "login@example.com", "password": "TestPass123",
    })
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["email"] == "login@example.com"


def test_login_wrong_password():
    client.post("/api/v1/auth/register", json={
        "email": "wrongpass@example.com", "password": "TestPass123",
    })
    res = client.post("/api/v1/auth/login", json={
        "email": "wrongpass@example.com", "password": "WrongPass123",
    })
    assert res.status_code == 401


def test_get_me_unauthorized():
    res = client.get("/api/v1/auth/me")
    assert res.status_code == 401


def test_get_me_authorized():
    client.post("/api/v1/auth/register", json={
        "email": "me@example.com", "password": "TestPass123",
    })
    login = client.post("/api/v1/auth/login", json={
        "email": "me@example.com", "password": "TestPass123",
    })
    token = login.json()["access_token"]
    res = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert res.json()["email"] == "me@example.com"


def test_forgot_password_no_enumeration():
    # Should return 200 even for non-existent email
    res = client.post("/api/v1/auth/forgot-password", json={"email": "nobody@example.com"})
    assert res.status_code == 200
    assert "sent" in res.json()["message"]


def test_health_check():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"
