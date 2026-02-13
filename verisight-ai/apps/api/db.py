from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session

from config import get_settings
from models import Base


settings = get_settings()

engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def init_db() -> None:
  """
  Initialize database schema. In production, prefer Alembic migrations.
  """
  Base.metadata.create_all(bind=engine)


def get_db():
  """Generator for FastAPI Depends(); yields a DB session with commit/rollback."""
  db = SessionLocal()
  try:
    yield db
    db.commit()
  except Exception:
    db.rollback()
    raise
  finally:
    db.close()

