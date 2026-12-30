"""Batches and batch_students enrollment router."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.alert import EscalationAlert
from app.models.batch import Batch, BatchStudent
from app.models.course import Course
from app.models.user import User
from app.schemas.batch import (
    BatchCreate,
    BatchResponse,
    BatchStudentEnrollRequest,
    BatchStudentResponse,
)

router = APIRouter(prefix="/batches", tags=["Batches"])


def _serialize_batch(
    batch: Batch,
    educator_name: str | None = None,
    course_title: str | None = None,
    student_count: int = 0,
    avg_progress: float = 0.0,
    open_alerts_count: int = 0,
) -> BatchResponse:
    st = (batch.status or "active").lower()
    if st not in {"upcoming", "active", "completed", "archived"}:
        st = "active"
    default_date = batch.created_at.strftime("%Y-%m-%d") if batch.created_at else ""
    return BatchResponse(
        id=batch.id,
        name=batch.name,
        educator_id=batch.educator_id,
        course_id=batch.course_id,
        region=batch.region or "Global",
        start_date=batch.start_date or default_date,
        end_date=batch.end_date or default_date,
        status=st,  # type: ignore[arg-type]
        educator_name=educator_name,
        course_title=course_title,
        student_count=student_count,
        avg_progress=round(float(avg_progress or 0.0), 1),
        open_alerts_count=open_alerts_count,
    )


@router.get("", response_model=list[BatchResponse])
def list_batches(
    region: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    course_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[BatchResponse]:
    """List batches scoped by role (educators see theirs, students see enrolled, managers see all)."""
    query = db.query(Batch)
    role = current_user.role.upper()
    if role == "EDUCATOR":
        query = query.filter(Batch.educator_id == current_user.id)
    elif role == "STUDENT":
        enrolled_ids = [
            row.batch_id
            for row in db.query(BatchStudent.batch_id)
            .filter(BatchStudent.student_id == current_user.id)
            .all()
        ]
        if not enrolled_ids:
            return []
        query = query.filter(Batch.id.in_(enrolled_ids))

    if region:
        query = query.filter(func.lower(Batch.region) == region.strip().lower())
    if status_filter:
        query = query.filter(func.lower(Batch.status) == status_filter.strip().lower())
    if course_id is not None:
        query = query.filter(Batch.course_id == course_id)

    batches = query.order_by(Batch.created_at.desc(), Batch.id.desc()).all()
    if not batches:
        return []

    educator_ids = [b.educator_id for b in batches if b.educator_id]
    course_ids = [b.course_id for b in batches if b.course_id]
    batch_ids = [b.id for b in batches]

    educators = {
        u.id: u.full_name for u in db.query(User).filter(User.id.in_(educator_ids)).all()
    } if educator_ids else {}
    courses = {
        c.id: c.title for c in db.query(Course).filter(Course.id.in_(course_ids)).all()
    } if course_ids else {}

    student_stats = {
        row.batch_id: (row.cnt, row.avg_prog or 0.0)
        for row in db.query(
            BatchStudent.batch_id,
            func.count(BatchStudent.student_id).label("cnt"),
            func.avg(BatchStudent.progress_percent).label("avg_prog"),
        )
        .filter(BatchStudent.batch_id.in_(batch_ids))
        .group_by(BatchStudent.batch_id)
        .all()
    }

    alert_counts = dict(
        db.query(EscalationAlert.batch_id, func.count(EscalationAlert.id))
        .filter(
            EscalationAlert.batch_id.in_(batch_ids),
            EscalationAlert.is_resolved == False,  # noqa: E712
        )
        .group_by(EscalationAlert.batch_id)
        .all()
    )

    return [
        _serialize_batch(
            b,
            educator_name=educators.get(b.educator_id),
            course_title=courses.get(b.course_id),
            student_count=student_stats.get(b.id, (0, 0.0))[0],
            avg_progress=student_stats.get(b.id, (0, 0.0))[1],
            open_alerts_count=alert_counts.get(b.id, 0),
        )
        for b in batches
    ]


@router.post("", response_model=BatchResponse, status_code=status.HTTP_201_CREATED)
def create_batch(
    payload: BatchCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["EDUCATOR", "REGIONAL_MANAGER"])),
) -> BatchResponse:
    """Create a new cohort batch (Educator or Regional Manager)."""
    educator_id = payload.educator_id if payload.educator_id is not None else current_user.id
    if payload.course_id is not None:
        course = db.query(Course).filter(Course.id == payload.course_id).first()
        if not course:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")
        course_title = course.title
    else:
        course_title = None

    batch = Batch(
        name=payload.name.strip(),
        region=payload.region.strip() or "Global",
        educator_id=educator_id,
        course_id=payload.course_id,
        start_date=payload.start_date,
        end_date=payload.end_date,
        status=payload.status,
    )
    db.add(batch)
    db.commit()
    db.refresh(batch)

    educator = db.query(User).filter(User.id == educator_id).first() if educator_id else None
    return _serialize_batch(
        batch,
        educator_name=educator.full_name if educator else None,
        course_title=course_title,
        student_count=0,
        avg_progress=0.0,
        open_alerts_count=0,
    )


@router.get("/{batch_id}/students", response_model=list[BatchStudentResponse])
def list_batch_students(
    batch_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[BatchStudentResponse]:
    """List students enrolled in a batch from `batch_students`."""
    batch = db.query(Batch).filter(Batch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found.")

    rows = (
        db.query(BatchStudent, User)
        .join(User, User.id == BatchStudent.student_id)
        .filter(BatchStudent.batch_id == batch_id)
        .order_by(User.full_name.asc())
        .all()
    )
    return [
        BatchStudentResponse(
            id=f"{bs.batch_id}-{bs.student_id}",
            batch_id=bs.batch_id,
            student_id=bs.student_id,
            enrolled_at=bs.enrolled_at,
            progress_percent=round(float(bs.progress_percent or 0.0), 1),
            student_name=u.full_name,
            student_email=u.email,
            batch_name=batch.name,
        )
        for bs, u in rows
    ]


@router.post("/{batch_id}/students", response_model=BatchStudentResponse, status_code=status.HTTP_201_CREATED)
def enroll_student(
    batch_id: int,
    payload: BatchStudentEnrollRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["EDUCATOR", "REGIONAL_MANAGER"])),
) -> BatchStudentResponse:
    """Enroll a student into a batch by `student_id` or `student_email`."""
    batch = db.query(Batch).filter(Batch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found.")

    student: User | None = None
    if payload.student_id is not None:
        student = db.query(User).filter(User.id == payload.student_id).first()
    elif payload.student_email:
        student = db.query(User).filter(User.email == payload.student_email.strip().lower()).first()
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide either student_id or student_email.",
        )

    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found.")

    existing = (
        db.query(BatchStudent)
        .filter(BatchStudent.batch_id == batch_id, BatchStudent.student_id == student.id)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student is already enrolled in this batch.",
        )

    entry = BatchStudent(batch_id=batch_id, student_id=student.id, progress_percent=0.0)
    db.add(entry)
    db.commit()
    db.refresh(entry)

    return BatchStudentResponse(
        id=f"{entry.batch_id}-{entry.student_id}",
        batch_id=entry.batch_id,
        student_id=entry.student_id,
        enrolled_at=entry.enrolled_at,
        progress_percent=float(entry.progress_percent or 0.0),
        student_name=student.full_name,
        student_email=student.email,
        batch_name=batch.name,
    )
