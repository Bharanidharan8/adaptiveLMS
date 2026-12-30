"""Error diagnostic events and analytics router."""

from collections import Counter, defaultdict
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.course import Course
from app.models.diagnostic import ErrorDiagnosticEvent
from app.models.lab import LabProblem
from app.models.user import User
from app.schemas.diagnostic import (
    DailyErrorCount,
    DiagnosticEventResponse,
    DiagnosticsAnalyticsResponse,
    ErrorTypeCount,
    LabErrorCount,
)

router = APIRouter(prefix="/diagnostics", tags=["Error Diagnostics"])


def _event_error_type(ev: ErrorDiagnosticEvent) -> str:
    if ev.error_type:
        return ev.error_type
    if ev.error_category == "SYNTAX":
        return "SyntaxError"
    if ev.error_category == "LOGICAL":
        return "LogicError"
    return "RuntimeError"


@router.get("", response_model=list[DiagnosticEventResponse])
def list_diagnostics(
    student_id: int | None = Query(default=None),
    lab_problem_id: int | None = Query(default=None),
    submission_id: int | None = Query(default=None),
    error_type: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[DiagnosticEventResponse]:
    """List recent error diagnostic events with optional filters."""
    query = db.query(ErrorDiagnosticEvent)
    if current_user.role.upper() == "STUDENT":
        query = query.filter(ErrorDiagnosticEvent.student_id == current_user.id)
    elif student_id is not None:
        query = query.filter(ErrorDiagnosticEvent.student_id == student_id)

    if lab_problem_id is not None:
        query = query.filter(ErrorDiagnosticEvent.lab_id == lab_problem_id)
    if submission_id is not None:
        query = query.filter(ErrorDiagnosticEvent.submission_id == submission_id)
    if error_type:
        query = query.filter(ErrorDiagnosticEvent.error_type == error_type)

    events = (
        query.order_by(ErrorDiagnosticEvent.created_at.desc(), ErrorDiagnosticEvent.id.desc())
        .limit(100)
        .all()
    )
    if not events:
        return []

    student_ids = {e.student_id for e in events if e.student_id}
    lab_ids = {e.lab_id for e in events if e.lab_id}

    students = {u.id: u.full_name for u in db.query(User).filter(User.id.in_(student_ids)).all()} if student_ids else {}
    labs = {l.id: l for l in db.query(LabProblem).filter(LabProblem.id.in_(lab_ids)).all()} if lab_ids else {}
    course_ids = {l.course_id for l in labs.values() if l.course_id}
    courses = {c.id: c.title for c in db.query(Course).filter(Course.id.in_(course_ids)).all()} if course_ids else {}

    return [
        DiagnosticEventResponse(
            id=e.id,
            submission_id=e.submission_id,
            student_id=e.student_id,
            lab_problem_id=e.lab_id,
            error_type=_event_error_type(e),
            error_message=e.error_message or f"Stage {e.stage_reached} {e.error_category or 'error'} detected.",
            hint_shown=e.hint_shown,
            detected_at=e.created_at,
            student_name=students.get(e.student_id),
            lab_title=labs[e.lab_id].title if e.lab_id in labs else None,
            course_title=courses.get(labs[e.lab_id].course_id) if e.lab_id in labs else None,
        )
        for e in events
    ]


@router.get("/analytics", response_model=DiagnosticsAnalyticsResponse)
def get_diagnostics_analytics(
    course_id: int | None = Query(default=None),
    lab_problem_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DiagnosticsAnalyticsResponse:
    """Return aggregated error_diagnostic_events analytics grouped by error_type, lab, and date."""
    query = db.query(ErrorDiagnosticEvent)
    if lab_problem_id is not None:
        query = query.filter(ErrorDiagnosticEvent.lab_id == lab_problem_id)
    if course_id is not None:
        course_lab_ids = [
            row.id for row in db.query(LabProblem.id).filter(LabProblem.course_id == course_id).all()
        ]
        if not course_lab_ids:
            return DiagnosticsAnalyticsResponse(total_events=0)
        query = query.filter(ErrorDiagnosticEvent.lab_id.in_(course_lab_ids))

    events = query.all()
    total = len(events)
    if total == 0:
        return DiagnosticsAnalyticsResponse(total_events=0)

    type_counter: Counter[str] = Counter()
    lab_counter: dict[int, Counter[str]] = defaultdict(Counter)
    daily_counter: Counter[str] = Counter()

    for ev in events:
        etype = _event_error_type(ev)
        type_counter[etype] += 1
        if ev.lab_id is not None:
            lab_counter[ev.lab_id][etype] += 1
        if ev.created_at is not None:
            daily_counter[ev.created_at.strftime("%Y-%m-%d")] += 1

    lab_ids = list(lab_counter.keys())
    lab_titles = {
        l.id: l.title for l in db.query(LabProblem).filter(LabProblem.id.in_(lab_ids)).all()
    } if lab_ids else {}

    by_error_type = [
        ErrorTypeCount(
            error_type=etype,
            count=count,
            percentage=round((count / total) * 100, 1),
        )
        for etype, count in type_counter.most_common()
    ]

    by_lab = sorted(
        [
            LabErrorCount(
                lab_problem_id=lid,
                lab_title=lab_titles.get(lid, f"Lab #{lid}"),
                count=sum(counter.values()),
                top_error_type=counter.most_common(1)[0][0] if counter else None,
            )
            for lid, counter in lab_counter.items()
        ],
        key=lambda item: item.count,
        reverse=True,
    )

    over_time = [
        DailyErrorCount(date=day, count=count)
        for day, count in sorted(daily_counter.items())
    ]

    return DiagnosticsAnalyticsResponse(
        total_events=total,
        by_error_type=by_error_type,
        by_lab=by_lab,
        over_time=over_time,
        hint_effectiveness_percent=None,
    )
