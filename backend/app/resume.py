import re

import pymupdf
from fastapi import HTTPException
from pydantic import BaseModel

from .skills import skills_in


class Analysis(BaseModel):
    pages: int
    text: str
    skills: list[str]
    education: list[str]
    projects: list[str]
    unreadable_pages: list[int]


def analyze_pdf(data: bytes) -> Analysis:
    if not data.startswith(b"%PDF-"):
        raise HTTPException(415, "Choose a valid PDF document.")
    parts = []
    total = 0
    try:
        with pymupdf.open(stream=data, filetype="pdf") as doc:
            if doc.needs_pass:
                raise HTTPException(422, "Remove the PDF password and try again.")
            if len(doc) > 10:
                raise HTTPException(413, "Choose a PDF with at most 10 pages.")
            for page in doc:
                part = page.get_text("text", sort=True).strip()
                total += len(part)
                if total > 100_000:
                    raise HTTPException(413, "Choose a shorter résumé.")
                parts.append(part)
    except (RuntimeError, ValueError, pymupdf.FileDataError) as error:
        raise HTTPException(422, "Cannot read this PDF. Export a fresh copy.") from error

    text = "\n\n".join(parts).strip()
    if not text:
        raise HTTPException(422, "No readable text. Run OCR or export a text-based PDF.")

    def lines_matching(expression: str) -> list[str]:
        return [line.strip() for line in text.splitlines()
                if re.search(expression, line, re.I)][:6]

    return Analysis(
        pages=len(parts), text=text, skills=skills_in(text),
        education=lines_matching(r"\b(university|college|bachelor|master|b\.?tech|m\.?tech|b\.?sc|m\.?sc|phd|cgpa)\b"),
        projects=lines_matching(r"\b(project|built|developed|implemented|deployed|designed)\b"),
        unreadable_pages=[i for i, part in enumerate(parts, 1) if not part],
    )
