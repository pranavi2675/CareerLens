from datetime import date, timedelta
from typing import Annotated, Literal, get_args

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, model_validator
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from .database import Application as App, session

Status = Literal["Applied", "Assessment", "Interview", "Selected", "Rejected"]
DB = Annotated[Session, Depends(session)]


def no_cache(response: Response):
    response.headers["Cache-Control"] = "no-store"


router = APIRouter(prefix="/api", tags=["Applications"], dependencies=[Depends(no_cache)])


class Entry(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    company: str = Field(min_length=1, max_length=120)
    role: str = Field(min_length=1, max_length=120)
    applied: date
    status: Status = "Applied"
    interview: date | None = None
    link: HttpUrl | None = None
    score: float | None = Field(default=None, ge=0, le=100)

    @model_validator(mode="after")
    def check_dates(self):
        if self.applied > date.today():
            raise ValueError("Application date cannot be in the future.")
        if self.interview and (self.status != "Interview" or self.interview < self.applied):
            raise ValueError("Choose Interview and a date on or after the application.")
        return self


class Record(Entry):
    model_config = ConfigDict(from_attributes=True)
    id: int


def require(db: Session, item_id: int):
    item = db.get(App, item_id)
    if item is None:
        raise HTTPException(404, "Application no longer exists.")
    return item


def fields(entry: Entry):
    return {**entry.model_dump(), "link": str(entry.link) if entry.link else None}


@router.post("/applications", status_code=201)
def create(entry: Entry, db: DB) -> Record:
    with db.begin():
        item = App(**fields(entry))
        db.add(item)
        db.flush()
        return Record.model_validate(item)


@router.get("/applications/{item_id}")
def read(item_id: int, db: DB) -> Record:
    return Record.model_validate(require(db, item_id))


@router.put("/applications/{item_id}")
def update(item_id: int, entry: Entry, db: DB) -> Record:
    with db.begin():
        item = require(db, item_id)
        for key, value in fields(entry).items():
            setattr(item, key, value)
        return Record.model_validate(item)


@router.delete("/applications/{item_id}", status_code=204)
def delete(item_id: int, db: DB):
    with db.begin():
        db.delete(require(db, item_id))


@router.get("/applications")
def listing(db: DB, q: str = Query("", max_length=120), status: Status | None = None,
            sort: Literal["newest", "oldest", "company", "role", "score"] = "newest") -> list[Record]:
    stmt = select(App)
    if q.strip():
        stmt = stmt.where(or_(App.company.icontains(q.strip(), autoescape=True),
                              App.role.icontains(q.strip(), autoescape=True)))
    if status:
        stmt = stmt.where(App.status == status)
    order = {"newest": App.applied.desc(), "oldest": App.applied.asc(),
             "company": func.lower(App.company), "role": func.lower(App.role),
             "score": App.score.desc().nulls_last()}
    rows = db.scalars(stmt.order_by(order[sort], App.id.desc()))
    return [Record.model_validate(row) for row in rows]


class Summary(BaseModel):
    total: int
    statuses: dict[str, int]
    average: float | None
    scored: int
    upcoming: int
    interviews: list[Record]
    recent: list[Record]
    activity: dict[date, int]


@router.get("/dashboard")
def dashboard(db: DB) -> Summary:
    today = date.today()
    first = today - timedelta(days=13)
    counts = dict(db.execute(select(App.status, func.count()).group_by(App.status)).all())
    avg, scored = db.execute(select(func.avg(App.score), func.count(App.score))).one()
    days = dict(db.execute(select(App.applied, func.count()).where(
        App.applied.between(first, today)).group_by(App.applied)).all())
    upcoming = select(App).where(App.status == "Interview", App.interview >= today)
    recent = select(App).order_by(App.applied.desc(), App.id.desc())
    return Summary(
        total=sum(counts.values()), statuses={s: counts.get(s, 0) for s in get_args(Status)},
        average=round(avg, 1) if avg is not None else None, scored=scored,
        upcoming=db.scalar(select(func.count()).select_from(upcoming.subquery())),
        interviews=list(db.scalars(upcoming.order_by(App.interview, App.id).limit(3))),
        recent=list(db.scalars(recent.limit(3))),
        activity={first + timedelta(days=i): days.get(first + timedelta(days=i), 0)
                  for i in range(14)},
    )
