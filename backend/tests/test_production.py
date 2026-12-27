from fastapi.testclient import TestClient

from app.production import app


def test_production_requires_owner(monkeypatch):
    client = TestClient(app)
    monkeypatch.delenv("CAREERLENS_PASSWORD", raising=False)
    assert client.get("/api/dashboard").status_code == 503
    assert client.get("/api/health").json() == {"status": "ok"}
    password = "x" * 32
    monkeypatch.setenv("CAREERLENS_PASSWORD", password)
    assert client.get("/api/dashboard").status_code == 401
    assert client.get("/api/openapi.json", auth=("owner", "incorrect")).status_code == 401
    client.auth = ("owner", password)
    assert client.get("/openapi.json").status_code == 200
    assert client.post("/api/jobs/analyze", headers={"sec-fetch-site": "cross-site"}).status_code == 403
