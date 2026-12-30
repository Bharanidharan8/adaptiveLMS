"""ErrorDiagnosticEvent ORM model matching the existing PostgreSQL table."""

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text, func
from app.core.database import Base


class ErrorDiagnosticEvent(Base):
    __tablename__ = "error_diagnostic_events"

    id = Column(Integer, primary_key=True, index=True)
    submission_id = Column(Integer, ForeignKey("submissions.id", ondelete="CASCADE"), nullable=True)
    student_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    lab_id = Column(Integer, ForeignKey("lab_problems.id", ondelete="CASCADE"), nullable=True)
    # DB CHECK constraint allows: 1, 2, 3
    stage_reached = Column(Integer, nullable=False, default=1)
    # DB CHECK constraint allows: 'SILLY_TYPO', 'SYNTAX', 'LOGICAL', 'RUNTIME'
    error_category = Column(String(30), nullable=True)
    closeness_score = Column(Integer, nullable=True)
    mcq_passed = Column(Boolean, nullable=True)
    used_fix_all = Column(Boolean, nullable=True, default=False)
    created_at = Column(DateTime, server_default=func.now())
    # Compatibility columns added non-destructively
    error_type = Column(String(60), nullable=True)
    error_message = Column(Text, nullable=True)
    hint_shown = Column(Text, nullable=True)
