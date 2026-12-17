import pymupdf
import pytest
from fastapi.testclient import TestClient

from app.main import LIMIT, app
from app.skills import skills_in

client = TestClient(app)


def pdf(*pages, locked=False):
    with pymupdf.open() as doc:
        for text in pages:
            page = doc.new_page()
            if text:
                page.insert_text((40, 60), text)
        if locked:
            return doc.tobytes(encryption=pymupdf.PDF_ENCRYPT_AES_256,
                               user_pw="test", owner_pw="owner")
        return doc.tobytes()


def send(data, mime="application/pdf"):
    return client.post("/api/resumes/analyze", content=data, headers={"Content-Type": mime})


def test_analysis():
    response = send(pdf("B.Tech at Example University", "Built a React.js app with Python", ""))
    assert response.status_code == 200
    assert response.headers["cache-control"] == "no-store"
    result = response.json()
    assert result["pages"] == 3
    assert result["unreadable_pages"] == [3]
    assert "Python" in result["text"]
    assert result["skills"] == ["Python", "React"]
    assert result["education"] == ["B.Tech at Example University"]
    assert result["projects"] == ["Built a React.js app with Python"]


def test_boundaries():
    assert skills_in("JavaScript MySQL GitHub reactive") == ["GitHub", "JavaScript", "MySQL"]
    assert skills_in("C++, C#; PYTHON, Python3, reactjs, React.js") == ["C#", "C++", "Python", "React"]
    assert skills_in("Photography") == []


@pytest.mark.parametrize("data,status,reason", [
    (b"", 415, "valid PDF"),
    (b"private note", 415, "valid PDF"),
    (b"%PDF-1.4 invalid", 422, "Cannot read"),
    (pdf(""), 422, "OCR"),
    (pdf("secret", locked=True), 422, "password"),
    (pdf(*["page"] * 11), 413, "10 pages"),
    (b"x" * (LIMIT + 1), 413, "5 MiB"),
], ids=["empty", "fake", "corrupt", "blank", "locked", "long", "large"])
def test_rejection(data, status, reason):
    response = send(data)
    assert response.status_code == status
    assert reason in response.json()["detail"]


def test_type():
    assert send(pdf("Python"), "text/plain").status_code == 415
def test_js_alias():
    assert skills_in("JS") == ["JavaScript"]
    assert skills_in("React.js, Node.js") == ["Node.js", "React"]
