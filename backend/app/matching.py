import re
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .learning import Recommendation, recommend
from .skills import GROUPS, skills_in

Skill = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
ALIASES = {alias.casefold(): group.split("|")[0]
           for group in GROUPS for alias in group.split("|")}
RELATED = {"SQL": {"PostgreSQL", "MySQL", "SQLite"}}


class Job(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    title: str = Field(min_length=1, max_length=120)
    company: str = Field(min_length=1, max_length=120)
    description: str = Field(min_length=1, max_length=30000)


class GapRequest(Job):

    skills: list[Skill] = Field(max_length=250)


class Comparison(GapRequest):
    resume_text: str = Field(min_length=1, max_length=100000)


class Requirements(BaseModel):
    required: list[str]
    optional: list[str]
    experience: list[str]
    qualifications: list[str]


class Gaps(Requirements):
    matched: list[str]
    partial: dict[str, str]
    missing: list[str]
    plan: list[Recommendation]


class Result(Gaps):
    coverage: float | None
    similarity: float
    score: float | None


def extract(description: str) -> Requirements:
    required, optional = set(), set()
    experience, qualifications = [], []
    preferred_section = False
    for line in description.splitlines():
        line = line.strip()
        if not line:
            continue
        if re.search(r"\b(?:\d+\+?\s*(?:years?|yrs?|months?)|experience|fresher|entry.level)\b", line, re.I):
            experience.append(line[:350])
        if re.search(r"\b(?:degree|diploma|bachelor|master|phd|b\.?tech|m\.?tech|b\.?sc|certification)\b", line, re.I):
            qualifications.append(line[:350])
        for clause in re.split(r";|(?<=\.)\s+|,\s*(?=(?:preferred|optional|required)\b|[^,;]{1,50}\s+(?:is |are )?(?:preferred|optional|a plus)\b)|\s+(?:but|and)\s+(?=[^,;]{1,40}\s+(?:is |are )?(?:preferred|optional|a plus)\b)", line, flags=re.I):
            if re.fullmatch(r"\s*(?:no\s+[\w+#. -]{1,45}|[\w+#. -]{1,45}\s+not)\s+(?:required|needed)[.!]?\s*", clause, re.I):
                continue
            cue = re.search(r"\b(preferred|optional|bonus|nice[ -]to[ -]have|a plus|desirable|required|must[ -]have|essential|requirements|mandatory|responsibilities)\b", clause, re.I)
            preferred = preferred_section
            if cue:
                preferred = cue.group().lower().startswith(("pref", "opt", "bon", "nice", "a plus", "des"))
                if not skills_in(clause) and len(clause) < 60:
                    preferred_section = preferred
            (optional if preferred else required).update(skills_in(clause))
    return Requirements(required=sorted(required), optional=sorted(optional - required),
                        experience=experience[:5], qualifications=qualifications[:5])


def similarity(left: str, right: str) -> float:
    # Fit both documents together so corresponding columns refer to the same term.
    vectorizer = TfidfVectorizer(stop_words="english", sublinear_tf=True,
                                 token_pattern=r"(?u)c\+\+|c#|\b\w\w+\b")
    try:
        matrix = vectorizer.fit_transform([left, right])
    except ValueError as exc:
        if "empty vocabulary" not in str(exc):
            raise
        return 0.0
    return min(1.0, float(cosine_similarity(matrix[0], matrix[1])[0, 0]))


def gaps(data: GapRequest) -> Gaps:
    job = extract(data.description)
    reviewed = {ALIASES.get(s.casefold(), s) for s in data.skills}
    required = set(job.required)
    matched = reviewed & required
    partial = {}
    for skill in sorted(required - matched):
        evidence = reviewed & RELATED.get(skill, set())
        if evidence:
            partial[skill] = sorted(evidence)[0]
    missing = sorted(required - matched - partial.keys())
    return Gaps(**job.model_dump(), matched=sorted(matched), partial=partial, missing=missing,
                plan=recommend(missing, partial, job.optional, reviewed))


def compare(data: Comparison) -> Result:
    analysis = gaps(data)
    text = similarity(data.resume_text, data.description)
    coverage = score = None
    if analysis.required:
        fraction = (len(analysis.matched) + 0.5 * len(analysis.partial)) / len(analysis.required)
        coverage = round(100 * fraction, 1)
        score = round(80 * fraction + 20 * text, 1)
    return Result(**analysis.model_dump(),

                  coverage=coverage, similarity=round(100 * text, 1), score=score)



