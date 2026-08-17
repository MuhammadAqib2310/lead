"""
Unit Tests - Lead Search & Companies
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.core.database import Base, get_db
from app.models.company import Company
from app.models.subscription import Subscription

SQLALCHEMY_TEST_URL = "sqlite:///./test_leads.db"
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
def setup():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    # Create test user and get token
    client.post("/api/v1/auth/register", json={
        "email": "leads_test@example.com",
        "password": "TestPass123",
    })
    yield


def get_token():
    res = client.post("/api/v1/auth/login", json={
        "email": "leads_test@example.com",
        "password": "TestPass123",
    })
    return res.json()["access_token"]


def seed_companies():
    db = TestSessionLocal()
    for i in range(5):
        c = Company(
            name=f"Test Corp {i}",
            industry="Technology",
            country="United States",
            city="New York",
            email=f"info{i}@testcorp{i}.com",
        )
        db.add(c)
    db.commit()
    db.close()


def test_search_leads_no_auth():
    res = client.get("/api/v1/leads/search")
    assert res.status_code == 401


def test_search_leads_with_auth():
    seed_companies()
    token = get_token()
    res = client.get("/api/v1/leads/search", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    data = res.json()
    assert "total" in data
    assert "results" in data


def test_search_leads_by_keyword():
    seed_companies()
    token = get_token()
    res = client.get("/api/v1/leads/search?keyword=Test Corp", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert res.json()["total"] >= 1


def test_search_leads_by_industry():
    seed_companies()
    token = get_token()
    res = client.get("/api/v1/leads/search?industry=Technology", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert res.json()["total"] >= 1


def test_get_company_not_found():
    token = get_token()
    res = client.get("/api/v1/companies/99999", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 404


def test_search_pagination():
    seed_companies()
    token = get_token()
    res = client.get("/api/v1/leads/search?page=1&page_size=2", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    data = res.json()
    assert len(data["results"]) <= 2
    assert "total_pages" in data
