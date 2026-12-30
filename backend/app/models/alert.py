"""EscalationAlert ORM model matching the existing PostgreSQL `escalation_alerts` table."""

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text, func
from app.core.database import Base


class EscalationAlert(Base):
    __tablename__ = "escalation_alerts"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    lab_id = Column(Integer, ForeignKey("lab_problems.id", ondelete="CASCADE"), nullable=True)
    topic_tag = Column(String(100), nullable=False, default="General")
    # DB CHECK constraint allows: 'EDUCATOR', 'SME'
    recipient_role = Column(String(30), nullable=False, default="EDUCATOR")
    message = Column(Text, nullable=False)
    is_resolved = Column(Boolean, nullable=True, default=False)
    created_at = Column(DateTime, server_default=func.now())
    # Compatibility columns added non-destructively
    batch_id = Column(Integer, ForeignKey("batches.id", ondelete="SET NULL"), nullable=True)
    severity = Column(String(20), nullable=True, default="high")
    status = Column(String(20), nullable=True, default="open")
    resolved_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    note = Column(Text, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
