"""Submission and Diagnostic event schemas."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

SubmissionStatus = Literal["passed", "failed", "pending"]


class DiagnosticEventResponse(BaseModel):
    id: int
    submission_id: int | None = None
    student_id: int | None = None
    lab_problem_id: int | None = None
    error_type: str = "RuntimeError"
    error_message: str = ""
    hint_shown: str | None = None
    detected_at: datetime | None = None
    student_name: str | None = None
    lab_title: str | None = None
    course_title: str | None = None


class ErrorTypeCount(BaseModel):
    error_type: str
    count: int
    percentage: float = 0.0


class LabErrorCount(BaseModel):
    lab_problem_id: int
    lab_title: str
    count: int
    top_error_type: str | None = None


class DailyErrorCount(BaseModel):
    date: str
    count: int


class DiagnosticsAnalyticsResponse(BaseModel):
    total_events: int
    by_error_type: list[ErrorTypeCount] = Field(default_factory=list)
    by_lab: list[LabErrorCount] = Field(default_factory=list)
    over_time: list[DailyErrorCount] = Field(default_factory=list)
    hint_effectiveness_percent: float | None = None


class SubmissionCreate(BaseModel):
    lab_problem_id: int
    code: str = Field(..., min_length=1)


class SubmissionUpdate(BaseModel):
    status: SubmissionStatus | None = None
    score: float | None = Field(default=None, ge=0, le=100)
    feedback: str | None = None


class SubmissionResponse(BaseModel):
    id: int
    student_id: int | None = None
    lab_problem_id: int | None = None
    code: str
    status: SubmissionStatus
    score: float | None = None
    feedback: str | None = None
    submitted_at: datetime | None = None
    student_name: str | None = None
    student_email: str | None = None
    lab_title: str | None = None
    course_title: str | None = None
    diagnostic_event: DiagnosticEventResponse | None = None
