from fastapi.testclient import TestClient
from app.public import app, ORIGIN

client = TestClient(app)
job = dict(company="Example", title="Engineer", description="Python SQL Docker. AWS preferred.")


def test_pages():
    headers = {"Origin": ORIGIN, "Access-Control-Request-Method": "POST",
               "Access-Control-Request-Headers": "content-type"}
    preflight = client.options("/api/matches", headers=headers)
    assert preflight.headers["access-control-allow-origin"] == ORIGIN
    headers["Origin"] = "https://unrelated.example"
    assert client.options("/api/matches", headers=headers).status_code == 400
    assert client.post("/api/jobs/analyze", json=job).json()["optional"] == ["AWS"]
    result = client.post("/api/matches", json=dict(**job, skills=["Python", "MySQL"],
                                                   resume_text="Python MySQL"), headers={"Origin": ORIGIN})
    assert result.json()["coverage"] == 50
    assert result.headers["cache-control"] == "no-store"
    assert result.headers["access-control-allow-origin"] == ORIGIN


def test_public_boundaries():
    assert client.get("/api/health").json()["service"] == "careerlens-matching"
    assert client.get("/api/applications").status_code == 404
    assert client.post("/api/resumes/analyze", content=b"pdf").status_code == 404
    assert client.post("/api/matches", content=b"x"*900001).status_code == 413
    invalid = client.post("/api/matches", json={"resume_text":"private input"})
    assert invalid.status_code == 422 and "private input" not in invalid.text
