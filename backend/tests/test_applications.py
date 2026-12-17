from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.database import Base, session
from app.main import app

url = "/api/applications"
today = date.today()
base = dict(company="Example", role="Developer", applied=str(today - timedelta(days=3)))


@pytest.fixture
def client(tmp_path):
    engine = create_engine("sqlite:///" + (tmp_path / "test.db").as_posix())
    Base.metadata.create_all(engine)

    def temporary():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[session] = temporary
    try:
        with TestClient(app) as test:
            yield test
    finally:
        app.dependency_overrides.pop(session)
        engine.dispose()


def test_crud(client):
    assert client.get("/api/dashboard").json()["average"] is None
    result = client.post(url, json=base)
    assert result.status_code == 201
    target = f"{url}/{result.json()['id']}"
    assert client.get(target).json()["status"] == "Applied"
    assert client.put(target, json={**base, "role": "Tester", "status": "Assessment"}).status_code == 200
    assert client.get(target).json()["role"] == "Tester"
    assert client.delete(target).status_code == 204
    assert client.get("/api/dashboard").json()["total"] == 0
    assert client.get(target).status_code == 404
    assert client.put(target, json=base).status_code == 404
    assert client.delete(target).status_code == 404


def test_queries(client):
    client.post(url, json={**base, "company": "Zeta%", "score": 60})
    client.post(url, json={**base, "company": "Alpha", "status": "Selected", "applied": str(today)})
    assert client.get(url).json()[0]["company"] == "Alpha"
    assert client.get(url + "?sort=oldest").json()[0]["company"] == "Zeta%"
    assert client.get(url + "?sort=score").json()[0]["company"] == "Zeta%"
    assert client.get(url + "?sort=company").json()[0]["company"] == "Alpha"
    assert len(client.get(url + "?q=DEv&status=Selected").json()) == 1
    assert len(client.get(url, params={"q": "%"}).json()) == 1
    assert client.get(url + "?q=alpha&status=Applied").json() == []
    assert client.get(url + "?sort=unknown").status_code == 422


def test_stats(client):
    for day, score in [(today, 0), (today + timedelta(days=1), 90),
                       (today - timedelta(days=1), None), (None, None)]:
        client.post(url, json={**base, "status": "Interview", "score": score,
                               "interview": str(day) if day else None})
    stats = client.get("/api/dashboard").json()
    assert stats["total"] == stats["statuses"]["Interview"] == 4
    assert stats["upcoming"] == 2
    assert stats["interviews"][0]["interview"] == str(today)
    assert stats["average"] == 45 and stats["scored"] == 2
    assert len(stats["activity"]) == 14 and stats["activity"][base["applied"]] == 4
    assert len(stats["recent"]) == 3


@pytest.mark.parametrize("bad", [{"role": " "}, {"company": ""}, {"status": "Other"},
                         {"score": 101}, {"link": "javascript:alert(1)"},
                         {"applied": str(today + timedelta(days=1))},
                         {"interview": str(today)}, {"status": "Interview", "interview": "2000-01-01"}])
def test_validation(client, bad):
    assert client.post(url, json={**base, **bad}).status_code == 422
    assert client.get(url).json() == []


def test_reopen_database(tmp_path, monkeypatch):
    from app.database import database

    monkeypatch.setenv("CAREERLENS_DATABASE_URL", "sqlite:///" + (tmp_path / "reopen.db").as_posix())
    database.cache_clear()
    try:
        with TestClient(app) as first:
            response = first.post(url, json={**base, "link": "https://example.org/job", "score": 73.2})
            assert response.status_code == 201
        database().dispose()
        database.cache_clear()
        with TestClient(app) as reopened:
            record = reopened.get(url).json()[0]
            assert record["link"] == "https://example.org/job"
            assert reopened.get("/api/dashboard").json()["average"] == 73.2
    finally:
        database().dispose()
        database.cache_clear()
