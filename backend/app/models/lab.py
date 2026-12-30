"""LabProblem ORM model matching the existing PostgreSQL `lab_problems` table."""

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from app.core.database import Base


class LabProblem(Base):
    __tablename__ = "lab_problems"

    id = Column(Integer, primary_key=True, index=True)
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="CASCADE"), nullable=True)
    title = Column(String(200), nullable=False)
    topic_tag = Column(String(100), nullable=False, default="General")
    problem_statement = Column(Text, nullable=False)
    starter_code = Column(Text, nullable=True)
    language = Column(String(30), nullable=False, default="PYTHON")
    # DB CHECK constraint allows: 'EASY', 'MEDIUM', 'HARD'
    difficulty = Column(String(20), nullable=True, default="MEDIUM")
    created_at = Column(DateTime, server_default=func.now())
    # Compatibility columns added non-destructively
    expected_output = Column(Text, nullable=True, default="")
    adaptive_hints = Column(JSONB, nullable=True, default=list)
    test_cases = Column(JSONB, nullable=True, default=list)
