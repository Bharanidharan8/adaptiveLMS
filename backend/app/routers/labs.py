"""Lab problems CRUD router."""

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.course import Course
from app.models.lab import LabProblem
from app.models.user import User
from app.schemas.lab import LabCreate, LabResponse, LabTestCase, LabUpdate

router = APIRouter(prefix="/labs", tags=["Lab Problems"])


def serialize_lab(lab: LabProblem, course_title: str | None = None, created_by: int | None = None) -> LabResponse:
    diff = (lab.difficulty or "MEDIUM").lower()
    if diff not in {"easy", "medium", "hard"}:
        diff = "medium"

    hints = lab.adaptive_hints if isinstance(lab.adaptive_hints, list) else []
    raw_tests = lab.test_cases if isinstance(lab.test_cases, list) else []
    test_cases = [
        LabTestCase(**tc) if isinstance(tc, dict) else LabTestCase(expected_output=str(tc))
        for tc in raw_tests
    ]

    return LabResponse(
        id=lab.id,
        course_id=lab.course_id,
        title=lab.title,
        description=lab.problem_statement,
        difficulty=diff,  # type: ignore[arg-type]
        starter_code=lab.starter_code or "",
        expected_output=lab.expected_output or "",
        adaptive_hints=[str(h) for h in hints],
        created_by=created_by,
        course_title=course_title,
        language=(lab.language or "python").lower(),
        topic_tag=lab.topic_tag or "General",
        test_cases=test_cases,
    )


@router.get("", response_model=list[LabResponse])
def list_labs(
    course_id: int | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[LabResponse]:
    """List lab problems with optional course, difficulty, and search filters."""
    query = db.query(LabProblem)
    if course_id is not None:
        query = query.filter(LabProblem.course_id == course_id)
    if difficulty:
        query = query.filter(func.upper(LabProblem.difficulty) == difficulty.strip().upper())
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(LabProblem.title.ilike(pattern) | LabProblem.problem_statement.ilike(pattern))

    labs = query.order_by(LabProblem.created_at.desc(), LabProblem.id.desc()).all()
    course_ids = [l.course_id for l in labs if l.course_id]
    courses = {
        c.id: c for c in db.query(Course).filter(Course.id.in_(course_ids)).all()
    } if course_ids else {}

    return [
        serialize_lab(
            l,
            course_title=courses[l.course_id].title if l.course_id in courses else None,
            created_by=courses[l.course_id].sme_id if l.course_id in courses else None,
        )
        for l in labs
    ]


@router.get("/{lab_id}", response_model=LabResponse)
def get_lab(
    lab_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> LabResponse:
    """Fetch a single lab problem including starter code and adaptive hints."""
    lab = db.query(LabProblem).filter(LabProblem.id == lab_id).first()
    if not lab:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab problem not found.")
    course = db.query(Course).filter(Course.id == lab.course_id).first() if lab.course_id else None
    return serialize_lab(
        lab,
        course_title=course.title if course else None,
        created_by=course.sme_id if course else None,
    )


@router.post("", response_model=LabResponse, status_code=status.HTTP_201_CREATED)
def create_lab(
    payload: LabCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["SME"])),
) -> LabResponse:
    """Create a new lab problem (SME only)."""
    course = db.query(Course).filter(Course.id == payload.course_id).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parent course not found.")

    lab = LabProblem(
        course_id=payload.course_id,
        title=payload.title.strip(),
        topic_tag=(payload.topic_tag or "General").strip(),
        problem_statement=payload.description.strip(),
        starter_code=payload.starter_code,
        expected_output=payload.expected_output,
        adaptive_hints=[h.strip() for h in payload.adaptive_hints if h.strip()],
        test_cases=[tc.model_dump() for tc in (payload.test_cases or [])],
        language=(payload.language or "PYTHON").upper(),
        difficulty=payload.difficulty.upper(),
    )
    db.add(lab)
    db.commit()
    db.refresh(lab)
    return serialize_lab(lab, course_title=course.title, created_by=current_user.id)


@router.put("/{lab_id}", response_model=LabResponse)
def update_lab(
    lab_id: int,
    payload: LabUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["SME"])),
) -> LabResponse:
    """Update an existing lab problem (SME only)."""
    lab = db.query(LabProblem).filter(LabProblem.id == lab_id).first()
    if not lab:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab problem not found.")

    if payload.course_id is not None:
        course = db.query(Course).filter(Course.id == payload.course_id).first()
        if not course:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")
        lab.course_id = payload.course_id
    if payload.title is not None:
        lab.title = payload.title.strip()
    if payload.description is not None:
        lab.problem_statement = payload.description.strip()
    if payload.difficulty is not None:
        lab.difficulty = payload.difficulty.upper()
    if payload.starter_code is not None:
        lab.starter_code = payload.starter_code
    if payload.expected_output is not None:
        lab.expected_output = payload.expected_output
    if payload.adaptive_hints is not None:
        lab.adaptive_hints = [h.strip() for h in payload.adaptive_hints if h.strip()]
    if payload.test_cases is not None:
        lab.test_cases = [tc.model_dump() for tc in payload.test_cases]
    if payload.language is not None:
        lab.language = payload.language.upper()
    if payload.topic_tag is not None:
        lab.topic_tag = payload.topic_tag.strip() or "General"

    db.commit()
    db.refresh(lab)
    course = db.query(Course).filter(Course.id == lab.course_id).first() if lab.course_id else None
    return serialize_lab(
        lab,
        course_title=course.title if course else None,
        created_by=course.sme_id if course else None,
    )


@router.delete("/{lab_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_lab(
    lab_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["SME"])),
) -> Response:
    """Delete a lab problem (SME only)."""
    lab = db.query(LabProblem).filter(LabProblem.id == lab_id).first()
    if not lab:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab problem not found.")
    db.delete(lab)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
