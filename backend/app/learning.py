from pathlib import Path
from typing import Literal

from pydantic import BaseModel


class Recommendation(BaseModel):
    skill: str
    priority: Literal["High", "Medium", "Low"]
    reason: str
    learn: str
    exercise: str
    project: str


CATALOG = {}
for line in Path(__file__).with_name("activities.txt").read_text(encoding="utf-8-sig").splitlines():
    name, learn, exercise, project = line.split("|")
    CATALOG[name] = dict(learn=learn, exercise=exercise, project=project)


def recommend(missing: list[str], partial: dict[str, str], optional: list[str],
              reviewed: set[str]) -> list[Recommendation]:
    plan = []
    for skill in missing:
        plan.append(Recommendation(skill=skill, priority="High",
                                   reason="Missing core skill", **CATALOG[skill]))
    for skill, evidence in partial.items():
        plan.append(Recommendation(skill=skill, priority="Medium",
                                   reason=f"Related experience in {evidence}", **CATALOG[skill]))
    for skill in optional:
        if skill not in reviewed:
            plan.append(Recommendation(skill=skill, priority="Low",
                                       reason="Optional in this posting", **CATALOG[skill]))
    return plan
