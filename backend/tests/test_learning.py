from fastapi.testclient import TestClient

from app.learning import CATALOG
from app.main import app
from app.skills import RULES

client = TestClient(app)
job = dict(company="Example", title="Engineer",
           description="Python SQL Docker. Preferred: AWS and React", skills=["python", "MySQL", "ReactJS"])


def test_catalog():
    assert set(CATALOG) == {name for name, _ in RULES}
    for tasks in CATALOG.values():
        assert len(set(tasks.values())) == 3 and all(tasks.values())


def test_priorities():
    response = client.post("/api/skill-gaps", json=job)
    assert response.headers["cache-control"] == "no-store"
    plan = response.json()["plan"]
    assert [(r["skill"], r["priority"]) for r in plan] == [
        ("Docker", "High"), ("SQL", "Medium"), ("AWS", "Low")]
    assert "MySQL" in plan[1]["reason"]
    assert "Dockerfile" in plan[0]["exercise"]
    result = client.post("/api/matches", json={**job, "resume_text": "Python"}).json()
    assert result["plan"] == plan


def test_all_covered():
    result = client.post("/api/skill-gaps", json={**job, "description": "Python"}).json()
    assert result["plan"] == []


def test_only_optional():
    result = client.post("/api/skill-gaps", json={**job, "description": "Optional: Docker"}).json()
    assert result["plan"][0]["priority"] == "Low"
