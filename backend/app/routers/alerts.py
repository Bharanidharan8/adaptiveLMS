"""Escalation alerts router."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.alert import EscalationAlert
from app.models.batch import Batch
from app.models.lab import LabProblem
from app.models.user import User
from app.schemas.alert import AlertResponse, AlertUpdate

router = APIRouter(prefix="/alerts", tags=["Escalation Alerts"])


def _serialize_alert(
    alert: EscalationAlert,
    student_name: str | None = None,
    batch: Batch | None = None,
    lab_title: str | None = None,
    resolver_name: str | None = None,
) -> AlertResponse:
    st = (alert.status or ("resolved" if alert.is_resolved else "open")).lower()
    if st not in {"open", "acknowledged", "resolved"}:
        st = "resolved" if alert.is_resolved else "open"
    sev = (alert.severity or "high").lower()
    if sev not in {"low", "medium", "high"}:
        sev = "high"

    return AlertResponse(
        id=alert.id,
        student_id=alert.student_id,
        batch_id=alert.batch_id,
        lab_problem_id=alert.lab_id,
        reason=alert.message,
        severity=sev,  # type: ignore[arg-type]
        status=st,  # type: ignore[arg-type]
        resolved_by=alert.resolved_by,
        created_at=alert.created_at,
        student_name=student_name,
        batch_name=batch.name if batch else None,
        region=batch.region if batch else None,
        lab_title=lab_title,
        resolver_name=resolver_name,
        note=alert.note,
        resolved_at=alert.resolved_at,
    )


@router.get("", response_model=list[AlertResponse])
def list_alerts(
    severity: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    batch_id: int | None = Query(default=None),
    region: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[AlertResponse]:
    """List escalation alerts with optional severity, status, batch, and region filters."""
    query = db.query(EscalationAlert)
    if severity:
        query = query.filter(func.lower(EscalationAlert.severity) == severity.strip().lower())
    if status_filter:
        st = status_filter.strip().lower()
        if st == "resolved":
            query = query.filter((func.lower(EscalationAlert.status) == "resolved") | (EscalationAlert.is_resolved == True))  # noqa: E712
        else:
            query = query.filter(func.lower(EscalationAlert.status) == st)
    if batch_id is not None:
        query = query.filter(EscalationAlert.batch_id == batch_id)

    alerts = query.order_by(EscalationAlert.created_at.desc(), EscalationAlert.id.desc()).all()
    if not alerts:
        return []

    user_ids = {a.student_id for a in alerts if a.student_id} | {a.resolved_by for a in alerts if a.resolved_by}
    batch_ids = {a.batch_id for a in alerts if a.batch_id}
    lab_ids = {a.lab_id for a in alerts if a.lab_id}

    users = {u.id: u.full_name for u in db.query(User).filter(User.id.in_(user_ids)).all()} if user_ids else {}
    batches = {b.id: b for b in db.query(Batch).filter(Batch.id.in_(batch_ids)).all()} if batch_ids else {}
    labs = {l.id: l.title for l in db.query(LabProblem).filter(LabProblem.id.in_(lab_ids)).all()} if lab_ids else {}

    results = []
    for a in alerts:
        batch = batches.get(a.batch_id)
        if region and (not batch or (batch.region or "").lower() != region.strip().lower()):
            continue
        results.append(
            _serialize_alert(
                a,
                student_name=users.get(a.student_id),
                batch=batch,
                lab_title=labs.get(a.lab_id),
                resolver_name=users.get(a.resolved_by),
            )
        )
    return results


@router.patch("/{alert_id}", response_model=AlertResponse)
def update_alert(
    alert_id: int,
    payload: AlertUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["EDUCATOR", "REGIONAL_MANAGER"])),
) -> AlertResponse:
    """Update an escalation alert's status to acknowledged/resolved (Educator or Manager only)."""
    alert = db.query(EscalationAlert).filter(EscalationAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Escalation alert not found.")

    alert.status = payload.status
    alert.is_resolved = payload.status == "resolved"
    if payload.note is not None:
        alert.note = payload.note.strip() or None
    if payload.status == "resolved":
        alert.resolved_by = current_user.id
        alert.resolved_at = datetime.now(timezone.utc)
    elif payload.status == "open":
        alert.resolved_by = None
        alert.resolved_at = None

    db.commit()
    db.refresh(alert)

    student = db.query(User).filter(User.id == alert.student_id).first() if alert.student_id else None
    batch = db.query(Batch).filter(Batch.id == alert.batch_id).first() if alert.batch_id else None
    lab = db.query(LabProblem).filter(LabProblem.id == alert.lab_id).first() if alert.lab_id else None
    resolver = db.query(User).filter(User.id == alert.resolved_by).first() if alert.resolved_by else None

    return _serialize_alert(
        alert,
        student_name=student.full_name if student else None,
        batch=batch,
        lab_title=lab.title if lab else None,
        resolver_name=resolver.full_name if resolver else None,
    )
