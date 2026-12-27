"""Single-user local store. Tests override the session dependency."""
import os
from datetime import date
from functools import lru_cache
from pathlib import Path

from sqlalchemy import Date, String, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Application(Base):
    __tablename__ = "applications"
    id: Mapped[int] = mapped_column(primary_key=True)
    company: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(120))
    applied: Mapped[date] = mapped_column(Date, index=True)
    status: Mapped[str] = mapped_column(String(20), index=True)
    interview: Mapped[date | None]
    link: Mapped[str | None] = mapped_column(String(2083))
    score: Mapped[float | None]


@lru_cache
def database():
    url = os.getenv("CAREERLENS_DATABASE_URL")
    if not url:
        folder = Path(os.getenv("LOCALAPPDATA") or Path.home()) / "CareerLens"
        folder.mkdir(parents=True, exist_ok=True)
        url = "sqlite:///" + (folder / "applications.db").as_posix()
    if url.startswith(("postgres://", "postgresql://")):
        url = "postgresql+psycopg://" + url.split("://", 1)[1]
    engine = create_engine(url, pool_pre_ping=True)
    Base.metadata.create_all(engine)
    return engine


def session():
    with Session(database(), expire_on_commit=False) as db:
        yield db

