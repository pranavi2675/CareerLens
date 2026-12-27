import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.matching import similarity

client = TestClient(app)
job = dict(company="Example", title="Engineer", description="Python SQL Docker")
payload = dict(**job, resume_text="Python SQL Docker", skills=["python", "Python3", "MySQL"])


def test_job():
    description = "Required: React.js; SQL\nPreferred skills:\nAWS\n2+ years of experience\nBachelor's degree"
    response = client.post("/api/jobs/analyze", json={**job, "description": description})
    assert response.json() == dict(required=["React", "SQL"], optional=["AWS"],
                                   experience=["2+ years of experience"],
                                   qualifications=["Bachelor's degree"])


def test_weighting():
    response = client.post("/api/matches", json=payload)
    result = response.json()
    assert response.headers["cache-control"] == "no-store"
    assert result["matched"] == ["Python"]
    assert result["missing"] == ["Docker"]
    assert result["partial"] == {"SQL": "MySQL"}
    assert result["coverage"] == 50
    assert result["similarity"] == 100
    assert result["score"] == 60
    assert client.post("/api/matches", json=payload).json() == result


@pytest.mark.parametrize("skills,score", [([], 20), (["Python", "Docker", "SQL"], 100)])
def test_review_overrides(skills, score):
    assert client.post("/api/matches", json={**payload, "skills": skills}).json()["score"] == score


def test_no_overlap():
    data = {**payload, "skills": ["Java"], "resume_text": "Java"}
    assert client.post("/api/matches", json=data).json()["score"] == 0


def test_no_core():
    data = {**payload, "description": "Optional: AWS"}
    assert client.post("/api/matches", json=data).json()["score"] is None


def test_similarity():
    assert similarity("the", "and") == 0
    assert similarity("C#", "C++") == 0
    assert 0 < similarity("Python SQL", "Python Docker") < 1


@pytest.mark.parametrize("bad", [dict(title=" "), dict(description="x"*30001),
                                dict(skills=[""]), dict(resume_text="")])
def test_invalid(bad):
    assert client.post("/api/matches", json={**payload, **bad}).status_code == 422



def test_optional_clause():
    from app.matching import extract
    parsed = extract("Python required, Docker preferred")
    assert parsed.required == ["Python"]
    assert parsed.optional == ["Docker"]


def test_negative_requirements():
    from app.matching import extract
    assert extract("No Java required. Docker is not needed. Airflow").required == ["Apache Airflow"]
