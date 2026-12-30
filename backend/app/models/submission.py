"""Submission ORM model matching the existing PostgreSQL `submissions` table."""

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, func
from app.core.database import Base


class Submission(Base):
    __tablename__ = "submissions"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    lab_id = Column(Integer, ForeignKey("lab_problems.id", ondelete="CASCADE"), nullable=True)
    submitted_code = Column(Text, nullable=False)
    # DB CHECK constraint allows: 'PASSED', 'FAILED', 'ERROR'
    status = Column(String(30), nullable=False)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    # Compatibility columns added non-destructively
    score = Column(Float, nullable=True)
    feedback = Column(Text, nullable=True)
