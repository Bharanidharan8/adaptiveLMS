"""Batch and BatchStudent ORM models matching existing PostgreSQL tables."""

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, func
from app.core.database import Base


class Batch(Base):
    __tablename__ = "batches"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    region = Column(String(100), nullable=True)
    educator_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    # Compatibility columns added non-destructively
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)
    start_date = Column(String(32), nullable=True)
    end_date = Column(String(32), nullable=True)
    status = Column(String(20), nullable=True, default="active")


class BatchStudent(Base):
    __tablename__ = "batch_students"

    batch_id = Column(Integer, ForeignKey("batches.id", ondelete="CASCADE"), primary_key=True)
    student_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    # Compatibility columns added non-destructively
    enrolled_at = Column(DateTime, server_default=func.now())
    progress_percent = Column(Float, nullable=True, default=0.0)
