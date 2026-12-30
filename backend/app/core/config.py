"""Application settings loaded from environment variables."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BASE_DIR / ".env")


def _normalize_db_url(url: str) -> str:
    """Ensure SQLAlchemy 2.x uses psycopg2 driver when given a bare postgresql:// URL."""
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg2://", 1)
    return url


class Settings:
    PROJECT_NAME: str = "Adaptive LMS API"
    DATABASE_URL: str = _normalize_db_url(
        os.getenv(
            "DATABASE_URL",
            "postgresql://postgres:postgrespassword@127.0.0.1:5433/adaptive_lms",
        )
    )
    SECRET_KEY: str = os.getenv(
        "SECRET_KEY",
        "adaptive-lms-dev-secret-key-change-in-production-9f8e7d6c5b4a",
    )
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]


settings = Settings()
