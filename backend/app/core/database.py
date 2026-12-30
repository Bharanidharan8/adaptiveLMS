"""SQLAlchemy database engine, session factory, and safe schema migration helper."""

from collections.abc import Generator
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, declarative_base, sessionmaker
from app.core.config import settings

engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_compatibility_columns() -> None:
    """Non-destructively add optional columns needed by the frontend API contract.

    Preserves all existing tables, rows, column names, types, and CHECK constraints.
    """
    statements = [
        # courses
        "ALTER TABLE courses ADD COLUMN IF NOT EXISTS difficulty VARCHAR(20) DEFAULT 'medium'",
        "ALTER TABLE courses ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT TRUE",
        # batches
        "ALTER TABLE batches ADD COLUMN IF NOT EXISTS course_id INT REFERENCES courses(id) ON DELETE SET NULL",
        "ALTER TABLE batches ADD COLUMN IF NOT EXISTS start_date VARCHAR(32)",
        "ALTER TABLE batches ADD COLUMN IF NOT EXISTS end_date VARCHAR(32)",
        "ALTER TABLE batches ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active'",
        # batch_students
        "ALTER TABLE batch_students ADD COLUMN IF NOT EXISTS enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP",
        "ALTER TABLE batch_students ADD COLUMN IF NOT EXISTS progress_percent DOUBLE PRECISION DEFAULT 0",
        # lab_problems
        "ALTER TABLE lab_problems ADD COLUMN IF NOT EXISTS expected_output TEXT DEFAULT ''",
        "ALTER TABLE lab_problems ADD COLUMN IF NOT EXISTS adaptive_hints JSONB DEFAULT '[]'::jsonb",
        "ALTER TABLE lab_problems ADD COLUMN IF NOT EXISTS test_cases JSONB DEFAULT '[]'::jsonb",
        # submissions
        "ALTER TABLE submissions ADD COLUMN IF NOT EXISTS score DOUBLE PRECISION",
        "ALTER TABLE submissions ADD COLUMN IF NOT EXISTS feedback TEXT",
        # error_diagnostic_events
        "ALTER TABLE error_diagnostic_events ADD COLUMN IF NOT EXISTS error_type VARCHAR(60)",
        "ALTER TABLE error_diagnostic_events ADD COLUMN IF NOT EXISTS error_message TEXT",
        "ALTER TABLE error_diagnostic_events ADD COLUMN IF NOT EXISTS hint_shown TEXT",
        # escalation_alerts
        "ALTER TABLE escalation_alerts ADD COLUMN IF NOT EXISTS batch_id INT REFERENCES batches(id) ON DELETE SET NULL",
        "ALTER TABLE escalation_alerts ADD COLUMN IF NOT EXISTS severity VARCHAR(20) DEFAULT 'high'",
        "ALTER TABLE escalation_alerts ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'open'",
        "ALTER TABLE escalation_alerts ADD COLUMN IF NOT EXISTS resolved_by INT REFERENCES users(id) ON DELETE SET NULL",
        "ALTER TABLE escalation_alerts ADD COLUMN IF NOT EXISTS note TEXT",
        "ALTER TABLE escalation_alerts ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP",
    ]
    with engine.begin() as conn:
        for stmt in statements:
            conn.execute(text(stmt))
