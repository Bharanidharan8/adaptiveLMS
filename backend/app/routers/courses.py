"""Courses CRUD router."""

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.course import Course
from app.models.lab import LabProblem
from app.models.user import User
from app.schemas.course import CourseCreate, CourseResponse, CourseUpdate

router = APIRouter(prefix="/courses", tags=["Courses"])


def serialize_course(course: Course, creator_name: str | None = None, lab_count: int = 0) -> CourseResponse:
    diff = (course.difficulty or "medium").lower()
    if diff not in {"easy", "medium", "hard"}:
        diff = "medium"
    return CourseResponse(
        id=course.id,
        title=course.title,
        description=course.description or "",
        difficulty=diff,  # type: ignore[arg-type]
        created_by=course.sme_id,
        is_published=True if course.is_published is None else bool(course.is_published),
        created_at=course.created_at,
        creator_name=creator_name,
        lab_count=lab_count,
    )


@router.get("", response_model=list[CourseResponse])
def list_courses(
    difficulty: str | None = Query(default=None),
    is_published: bool | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[CourseResponse]:
    """List courses with optional difficulty, publishing, and search filters."""
    query = db.query(Course)
    if difficulty:
        query = query.filter(func.lower(Course.difficulty) == difficulty.strip().lower())
    if is_published is not None:
        query = query.filter(Course.is_published == is_published)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(Course.title.ilike(pattern) | Course.description.ilike(pattern))

    courses = query.order_by(Course.created_at.desc(), Course.id.desc()).all()

    user_map = {
        u.id: u.full_name
        for u in db.query(User).filter(User.id.in_([c.sme_id for c in courses if c.sme_id])).all()
    } if courses else {}
    lab_counts = dict(
        db.query(LabProblem.course_id, func.count(LabProblem.id))
        .group_by(LabProblem.course_id)
        .all()
    )

    return [
        serialize_course(c, creator_name=user_map.get(c.sme_id), lab_count=lab_counts.get(c.id, 0))
        for c in courses
    ]


@router.post("", response_model=CourseResponse, status_code=status.HTTP_201_CREATED)
def create_course(
    payload: CourseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["SME", "REGIONAL_MANAGER"])),
) -> CourseResponse:
    """Create a new course (SME or Regional Manager only)."""
    course = Course(
        title=payload.title.strip(),
        description=payload.description.strip(),
        difficulty=payload.difficulty.lower(),
        is_published=payload.is_published,
        sme_id=current_user.id,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return serialize_course(course, creator_name=current_user.full_name, lab_count=0)


@router.put("/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: int,
    payload: CourseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["SME", "REGIONAL_MANAGER"])),
) -> CourseResponse:
    """Update an existing course (SME or Regional Manager only)."""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")

    if payload.title is not None:
        course.title = payload.title.strip()
    if payload.description is not None:
        course.description = payload.description.strip()
    if payload.difficulty is not None:
        course.difficulty = payload.difficulty.lower()
    if payload.is_published is not None:
        course.is_published = payload.is_published

    db.commit()
    db.refresh(course)

    lab_count = db.query(func.count(LabProblem.id)).filter(LabProblem.course_id == course.id).scalar() or 0
    return serialize_course(course, creator_name=current_user.full_name, lab_count=lab_count)


@router.delete("/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_course(
    course_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["SME", "REGIONAL_MANAGER"])),
) -> Response:
    """Delete a course by ID (SME or Regional Manager only)."""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")

    db.delete(course)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
