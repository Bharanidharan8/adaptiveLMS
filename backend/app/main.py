"""FastAPI application entrypoint for Adaptive LMS."""

from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import ensure_compatibility_columns, get_db
import app.models  # noqa: F401 - register all ORM models
from app.routers import alerts, auth, batches, courses, diagnostics, execute, labs, submissions


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Run non-destructive schema compatibility checks on startup."""
    ensure_compatibility_columns()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Modular FastAPI backend powering the Adaptive LMS Next.js frontend.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(courses.router)
app.include_router(batches.router)
app.include_router(labs.router)
app.include_router(submissions.router)
app.include_router(diagnostics.router)
app.include_router(alerts.router)
app.include_router(execute.router)


@app.get("/", tags=["Health"])
def root():
    """Root health message."""
    return {"message": "Adaptive LMS FastAPI backend is running!", "docs": "/docs"}


@app.get("/health/db", tags=["Health"])
def test_db_connection(db: Session = Depends(get_db)):
    """Verify PostgreSQL connectivity and return existing public table names."""
    result = db.execute(text("SELECT tablename FROM pg_tables WHERE schemaname='public';"))
    tables = sorted(row[0] for row in result.fetchall())
    return {"status": "connected", "tables": tables}
