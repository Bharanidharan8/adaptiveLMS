"""Course ORM model matching the existing PostgreSQL `courses` table."""

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text, func
from app.core.database import Base


class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    sme_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    # Compatibility columns added non-destructively via ensure_compatibility_columns()
    difficulty = Column(String(20), nullable=True, default="medium")
    is_published = Column(Boolean, nullable=True, default=True)
