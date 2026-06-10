"""Database setup: engine, session factory, declarative base, FastAPI dependency."""
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# Default to a local SQLite file so the app runs with zero setup.
# Set DATABASE_URL to a postgres URL (postgresql+psycopg2://...) for production.
DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./tariq.db")

_connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=_connect_args)

SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
