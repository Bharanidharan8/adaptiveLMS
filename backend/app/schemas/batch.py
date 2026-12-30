"""Batch and BatchStudent request/response schemas."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

BatchStatus = Literal["upcoming", "active", "completed", "archived"]


class BatchCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    educator_id: int | None = None
    course_id: int | None = None
    region: str = Field(default="Global", max_length=100)
    start_date: str | None = None
    end_date: str | None = None
    status: BatchStatus = "active"


class BatchResponse(BaseModel):
    id: int
    name: str
    educator_id: int | None = None
    course_id: int | None = None
    region: str = "Global"
    start_date: str = ""
    end_date: str = ""
    status: BatchStatus = "active"
    educator_name: str | None = None
    course_title: str | None = None
    student_count: int = 0
    avg_progress: float = 0.0
    open_alerts_count: int = 0


class BatchStudentEnrollRequest(BaseModel):
    student_id: int | None = None
    student_email: str | None = None


class BatchStudentResponse(BaseModel):
    id: str
    batch_id: int
    student_id: int
    enrolled_at: datetime | None = None
    progress_percent: float = 0.0
    student_name: str | None = None
    student_email: str | None = None
    batch_name: str | None = None
