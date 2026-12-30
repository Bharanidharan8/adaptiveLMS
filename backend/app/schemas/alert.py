"""EscalationAlert request and response schemas."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel

AlertSeverity = Literal["low", "medium", "high"]
AlertStatus = Literal["open", "acknowledged", "resolved"]


class AlertUpdate(BaseModel):
    status: AlertStatus
    note: str | None = None


class AlertResponse(BaseModel):
    id: int
    student_id: int | None = None
    batch_id: int | None = None
    lab_problem_id: int | None = None
    reason: str
    severity: AlertSeverity = "high"
    status: AlertStatus = "open"
    resolved_by: int | None = None
    created_at: datetime | None = None
    student_name: str | None = None
    batch_name: str | None = None
    region: str | None = None
    lab_title: str | None = None
    resolver_name: str | None = None
    note: str | None = None
    resolved_at: datetime | None = None
