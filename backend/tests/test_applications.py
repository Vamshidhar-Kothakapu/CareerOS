"""
Tests for the Phase 2 application-tracker endpoints.

Run with:
    pytest

Uses a fresh in-memory SQLite database per test run (not the real
wayfare.db file), so running these never touches your local dev data.
"""
import os
import sys

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool

import database
import main


@pytest.fixture()
def client():
    # Rebuild the engine against a StaticPool in-memory DB so all connections
    # in this test share the same schema/data instead of each getting a
    # separate empty in-memory database.
    database.engine = database.create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    database.SessionLocal.configure(bind=database.engine)
    database.Base.metadata.create_all(bind=database.engine)
    return TestClient(main.app)


@pytest.fixture()
def auth_headers(client):
    res = client.post(
        "/auth/signup",
        json={"full_name": "Test User", "email": "test@example.com", "password": "supersecret123"},
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_create_application(client, auth_headers):
    res = client.post(
        "/applications",
        json={"company": "Acme", "role": "Backend Engineer", "status": "applied"},
        headers=auth_headers,
    )
    assert res.status_code == 201
    body = res.json()
    assert body["company"] == "Acme"
    assert body["status"] == "applied"
    assert body["id"] > 0


def test_create_requires_auth(client):
    res = client.post("/applications", json={"company": "Acme", "role": "Engineer"})
    assert res.status_code == 401


def test_list_only_returns_own_applications(client, auth_headers):
    client.post("/applications", json={"company": "Acme", "role": "Engineer"}, headers=auth_headers)

    other = client.post(
        "/auth/signup",
        json={"full_name": "Other User", "email": "other@example.com", "password": "supersecret123"},
    )
    other_headers = {"Authorization": f"Bearer {other.json()['access_token']}"}
    client.post("/applications", json={"company": "Initech", "role": "PM"}, headers=other_headers)

    res = client.get("/applications", headers=auth_headers)
    assert res.status_code == 200
    companies = [a["company"] for a in res.json()]
    assert companies == ["Acme"]


def test_filter_by_status(client, auth_headers):
    client.post("/applications", json={"company": "A", "role": "R", "status": "applied"}, headers=auth_headers)
    client.post("/applications", json={"company": "B", "role": "R", "status": "offer"}, headers=auth_headers)

    res = client.get("/applications?status=offer", headers=auth_headers)
    assert res.status_code == 200
    assert len(res.json()) == 1
    assert res.json()[0]["company"] == "B"


def test_update_application(client, auth_headers):
    created = client.post(
        "/applications", json={"company": "Acme", "role": "Engineer", "status": "applied"}, headers=auth_headers
    ).json()

    res = client.put(f"/applications/{created['id']}", json={"status": "interviewing"}, headers=auth_headers)
    assert res.status_code == 200
    assert res.json()["status"] == "interviewing"
    assert res.json()["company"] == "Acme"  # untouched fields stay the same


def test_delete_application(client, auth_headers):
    created = client.post(
        "/applications", json={"company": "Acme", "role": "Engineer"}, headers=auth_headers
    ).json()

    res = client.delete(f"/applications/{created['id']}", headers=auth_headers)
    assert res.status_code == 204

    res = client.get(f"/applications/{created['id']}", headers=auth_headers)
    assert res.status_code == 404


def test_cannot_access_other_users_application(client, auth_headers):
    created = client.post(
        "/applications", json={"company": "Acme", "role": "Engineer"}, headers=auth_headers
    ).json()

    other = client.post(
        "/auth/signup",
        json={"full_name": "Other User", "email": "other2@example.com", "password": "supersecret123"},
    )
    other_headers = {"Authorization": f"Bearer {other.json()['access_token']}"}

    res = client.get(f"/applications/{created['id']}", headers=other_headers)
    assert res.status_code == 404


def test_search_matches_company_role_and_location(client, auth_headers):
    client.post(
        "/applications",
        json={"company": "Acme Robotics", "role": "Backend Engineer", "location": "Remote"},
        headers=auth_headers,
    )
    client.post(
        "/applications",
        json={"company": "Initech", "role": "Frontend Engineer", "location": "Austin"},
        headers=auth_headers,
    )

    res = client.get("/applications?q=acme", headers=auth_headers)
    assert res.status_code == 200
    assert [a["company"] for a in res.json()] == ["Acme Robotics"]

    res = client.get("/applications?q=austin", headers=auth_headers)
    assert res.status_code == 200
    assert [a["company"] for a in res.json()] == ["Initech"]

    res = client.get("/applications?q=nonexistent-xyz", headers=auth_headers)
    assert res.status_code == 200
    assert res.json() == []


def test_sort_by_company_ascending(client, auth_headers):
    client.post("/applications", json={"company": "Zeta", "role": "R"}, headers=auth_headers)
    client.post("/applications", json={"company": "Alpha", "role": "R"}, headers=auth_headers)
    client.post("/applications", json={"company": "Mid", "role": "R"}, headers=auth_headers)

    res = client.get("/applications?sort_by=company&sort_dir=asc", headers=auth_headers)
    assert res.status_code == 200
    assert [a["company"] for a in res.json()] == ["Alpha", "Mid", "Zeta"]


def test_sort_by_invalid_column_is_rejected(client, auth_headers):
    res = client.get("/applications?sort_by=hashed_password", headers=auth_headers)
    assert res.status_code == 422


def test_pagination_and_total_count_header(client, auth_headers):
    for i in range(5):
        client.post("/applications", json={"company": f"Co{i}", "role": "R"}, headers=auth_headers)

    res = client.get("/applications?page=1&page_size=2", headers=auth_headers)
    assert res.status_code == 200
    assert len(res.json()) == 2
    assert res.headers["X-Total-Count"] == "5"

    res = client.get("/applications?page=3&page_size=2", headers=auth_headers)
    assert res.status_code == 200
    assert len(res.json()) == 1
    assert res.headers["X-Total-Count"] == "5"

    res = client.get("/applications?page=1&page_size=2&status=applied", headers=auth_headers)
    assert res.headers["X-Total-Count"] == "5"  # default status is "applied" for all 5


def test_default_list_unchanged_without_query_params(client, auth_headers):
    """Guards backward compatibility: no params = old behavior, newest first."""
    client.post("/applications", json={"company": "First", "role": "R"}, headers=auth_headers)
    client.post("/applications", json={"company": "Second", "role": "R"}, headers=auth_headers)

    res = client.get("/applications", headers=auth_headers)
    assert res.status_code == 200
    companies = [a["company"] for a in res.json()]
    assert companies == ["Second", "First"]


def test_stats(client, auth_headers):
    client.post("/applications", json={"company": "A", "role": "R", "status": "applied"}, headers=auth_headers)
    client.post("/applications", json={"company": "B", "role": "R", "status": "applied"}, headers=auth_headers)
    client.post("/applications", json={"company": "C", "role": "R", "status": "offer"}, headers=auth_headers)

    res = client.get("/applications/stats", headers=auth_headers)
    assert res.status_code == 200
    body = res.json()
    assert body["total"] == 3
    assert body["by_status"]["applied"] == 2
    assert body["by_status"]["offer"] == 1
    assert body["by_status"]["rejected"] == 0
