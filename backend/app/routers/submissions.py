"""Submissions router with safe Python evaluation, error diagnostics, and auto-escalation."""

import re
import subprocess
import sys
import tempfile
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.alert import EscalationAlert
from app.models.batch import BatchStudent
from app.models.course import Course
from app.models.diagnostic import ErrorDiagnosticEvent
from app.models.lab import LabProblem
from app.models.submission import Submission
from app.models.user import User
from app.schemas.submission import (
    DiagnosticEventResponse,
    SubmissionCreate,
    SubmissionResponse,
    SubmissionUpdate,
)

router = APIRouter(prefix="/submissions", tags=["Submissions"])

EXEC_TIMEOUT_SECONDS = 3


def _db_status_to_api(db_status: str) -> str:
    upper = (db_status or "").upper()
    if upper == "PASSED":
        return "passed"
    if upper == "PENDING":
        return "pending"
    return "failed"


def _api_status_to_db(api_status: str) -> str:
    lower = (api_status or "").lower()
    if lower == "passed":
        return "PASSED"
    if lower == "error":
        return "ERROR"
    return "FAILED"


def _map_error_to_category(error_type: str) -> str:
    """Map Python exception/error type into DB CHECK constraint categories."""
    if error_type in {"SyntaxError", "IndentationError", "TabError"}:
        return "SYNTAX"
    if error_type in {"WrongAnswer"}:
        return "LOGICAL"
    return "RUNTIME"


def _extract_error_type(stderr: str) -> str:
    """Extract exception class name from a Python traceback."""
    matches = re.findall(r"^([A-Za-z_][A-Za-z0-9_]*(?:Error|Exception)):", stderr, re.MULTILINE)
    if matches:
        return matches[-1]
    return "RuntimeError"


def _evaluate_python_code(code: str, expected_output: str) -> tuple[bool, str, str, str]:
    """Run submitted Python code in a temporary isolated subprocess with a strict 3s timeout.

    Returns: (passed, error_type, feedback, db_status)
    """
    with tempfile.NamedTemporaryFile(mode="w", suffix=".py", delete=False, encoding="utf-8") as tmp:
        tmp.write(code)
        tmp_path = Path(tmp.name)

    try:
        completed = subprocess.run(
            [sys.executable, "-I", str(tmp_path)],
            capture_output=True,
            text=True,
            timeout=EXEC_TIMEOUT_SECONDS,
            check=False,
        )
    except subprocess.TimeoutExpired:
        return (
            False,
            "Timeout",
            f"Execution timed out after {EXEC_TIMEOUT_SECONDS} seconds. Check for infinite loops.",
            "ERROR",
        )
    except Exception as exc:
        return False, "RuntimeError", f"Evaluation runner error: {exc}", "ERROR"
    finally:
        tmp_path.unlink(missing_ok=True)

    stdout = (completed.stdout or "").strip()
    stderr = (completed.stderr or "").strip()

    if completed.returncode != 0:
        err_type = _extract_error_type(stderr)
        err_line = stderr.splitlines()[-1] if stderr else f"Exited with code {completed.returncode}"
        return False, err_type, err_line, "ERROR"

    expected = (expected_output or "").strip()
    if not expected:
        feedback = f"Executed successfully.\nOutput:\n{stdout}" if stdout else "Executed successfully with no errors."
        return True, "", feedback, "PASSED"

    if stdout == expected:
        return True, "", f"All checks passed! Output matched:\n{stdout}", "PASSED"

    return (
        False,
        "WrongAnswer",
        f"Expected output:\n{expected}\n\nActual output:\n{stdout or '(empty output)'}",
        "FAILED",
    )


def _serialize_submission(
    sub: Submission,
    student: User | None = None,
    lab: LabProblem | None = None,
    course_title: str | None = None,
    diagnostic_event: DiagnosticEventResponse | None = None,
) -> SubmissionResponse:
    return SubmissionResponse(
        id=sub.id,
        student_id=sub.student_id,
        lab_problem_id=sub.lab_id,
        code=sub.submitted_code,
        status=_db_status_to_api(sub.status),  # type: ignore[arg-type]
        score=sub.score,
        feedback=sub.feedback if sub.feedback is not None else sub.error_message,
        submitted_at=sub.created_at,
        student_name=student.full_name if student else None,
        student_email=student.email if student else None,
        lab_title=lab.title if lab else None,
        course_title=course_title,
        diagnostic_event=diagnostic_event,
    )


@router.get("", response_model=list[SubmissionResponse])
def list_submissions(
    student_id: int | None = Query(default=None),
    lab_problem_id: int | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[SubmissionResponse]:
    """List submissions. Students only see their own; educators/SMEs/managers can view all."""
    query = db.query(Submission)
    if current_user.role.upper() == "STUDENT":
        query = query.filter(Submission.student_id == current_user.id)
    elif student_id is not None:
        query = query.filter(Submission.student_id == student_id)

    if lab_problem_id is not None:
        query = query.filter(Submission.lab_id == lab_problem_id)

    if status_filter:
        st = status_filter.strip().upper()
        if st == "FAILED":
            query = query.filter(Submission.status.in_(["FAILED", "ERROR"]))
        else:
            query = query.filter(Submission.status == st)

    subs = query.order_by(Submission.created_at.desc(), Submission.id.desc()).limit(200).all()
    if not subs:
        return []

    student_ids = {s.student_id for s in subs if s.student_id}
    lab_ids = {s.lab_id for s in subs if s.lab_id}

    students = {u.id: u for u in db.query(User).filter(User.id.in_(student_ids)).all()} if student_ids else {}
    labs = {l.id: l for l in db.query(LabProblem).filter(LabProblem.id.in_(lab_ids)).all()} if lab_ids else {}
    course_ids = {l.course_id for l in labs.values() if l.course_id}
    courses = {c.id: c.title for c in db.query(Course).filter(Course.id.in_(course_ids)).all()} if course_ids else {}

    return [
        _serialize_submission(
            s,
            student=students.get(s.student_id),
            lab=labs.get(s.lab_id),
            course_title=courses.get(labs[s.lab_id].course_id) if s.lab_id in labs else None,
        )
        for s in subs
    ]


@router.get("/{submission_id}", response_model=SubmissionResponse)
def get_submission(
    submission_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SubmissionResponse:
    """Get details for a single submission."""
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")
    if current_user.role.upper() == "STUDENT" and sub.student_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    student = db.query(User).filter(User.id == sub.student_id).first() if sub.student_id else None
    lab = db.query(LabProblem).filter(LabProblem.id == sub.lab_id).first() if sub.lab_id else None
    course = db.query(Course).filter(Course.id == lab.course_id).first() if lab and lab.course_id else None
    return _serialize_submission(sub, student=student, lab=lab, course_title=course.title if course else None)


@router.post("", response_model=SubmissionResponse, status_code=status.HTTP_201_CREATED)
def create_submission(
    payload: SubmissionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SubmissionResponse:
    """Evaluate a student's code safely, log diagnostics on failure, and auto-escalate after 3 fails."""
    lab = db.query(LabProblem).filter(LabProblem.id == payload.lab_problem_id).first()
    if not lab:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab problem not found.")

    passed, error_type, feedback, db_status = _evaluate_python_code(
        payload.code, lab.expected_output or ""
    )

    score = 100.0 if passed else 0.0
    sub = Submission(
        student_id=current_user.id,
        lab_id=lab.id,
        submitted_code=payload.code,
        status=db_status,
        error_message=None if passed else feedback,
        score=score,
        feedback=feedback,
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)

    diagnostic_resp: DiagnosticEventResponse | None = None

    if not passed:
        fail_count = (
            db.query(func.count(Submission.id))
            .filter(
                Submission.student_id == current_user.id,
                Submission.lab_id == lab.id,
                Submission.status.in_(["FAILED", "ERROR"]),
            )
            .scalar()
            or 1
        )
        stage_reached = min(fail_count, 3)
        hints = lab.adaptive_hints if isinstance(lab.adaptive_hints, list) else []
        hint_shown = str(hints[min(stage_reached - 1, len(hints) - 1)]) if hints else None

        diag = ErrorDiagnosticEvent(
            submission_id=sub.id,
            student_id=current_user.id,
            lab_id=lab.id,
            stage_reached=stage_reached,
            error_category=_map_error_to_category(error_type),
            closeness_score=0 if error_type != "WrongAnswer" else 60,
            mcq_passed=None,
            used_fix_all=stage_reached >= 3,
            error_type=error_type,
            error_message=feedback,
            hint_shown=hint_shown,
        )
        db.add(diag)
        db.commit()
        db.refresh(diag)

        diagnostic_resp = DiagnosticEventResponse(
            id=diag.id,
            submission_id=diag.submission_id,
            student_id=diag.student_id,
            lab_problem_id=diag.lab_id,
            error_type=diag.error_type or error_type,
            error_message=diag.error_message or feedback,
            hint_shown=diag.hint_shown,
            detected_at=diag.created_at,
            student_name=current_user.full_name,
            lab_title=lab.title,
        )

        # Auto-create open escalation alert after 3+ failed attempts on the same lab
        if fail_count >= 3:
            existing_open = (
                db.query(EscalationAlert)
                .filter(
                    EscalationAlert.student_id == current_user.id,
                    EscalationAlert.lab_id == lab.id,
                    EscalationAlert.is_resolved == False,  # noqa: E712
                )
                .first()
            )
            if not existing_open:
                batch_link = (
                    db.query(BatchStudent)
                    .filter(BatchStudent.student_id == current_user.id)
                    .first()
                )
                alert = EscalationAlert(
                    student_id=current_user.id,
                    lab_id=lab.id,
                    batch_id=batch_link.batch_id if batch_link else None,
                    topic_tag=lab.topic_tag or "General",
                    recipient_role="EDUCATOR",
                    message=(
                        f"Student failed '{lab.title}' {fail_count} times. "
                        f"Latest error: {error_type}."
                    ),
                    is_resolved=False,
                    severity="high",
                    status="open",
                )
                db.add(alert)
                db.commit()

    course = db.query(Course).filter(Course.id == lab.course_id).first() if lab.course_id else None
    return _serialize_submission(
        sub,
        student=current_user,
        lab=lab,
        course_title=course.title if course else None,
        diagnostic_event=diagnostic_resp,
    )


@router.patch("/{submission_id}", response_model=SubmissionResponse)
def update_submission(
    submission_id: int,
    payload: SubmissionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["EDUCATOR", "REGIONAL_MANAGER"])),
) -> SubmissionResponse:
    """Allow educators or managers to review, grade, and add feedback to a submission."""
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found.")

    if payload.status is not None:
        sub.status = _api_status_to_db(payload.status)
    if payload.score is not None:
        sub.score = payload.score
    if payload.feedback is not None:
        sub.feedback = payload.feedback

    db.commit()
    db.refresh(sub)

    student = db.query(User).filter(User.id == sub.student_id).first() if sub.student_id else None
    lab = db.query(LabProblem).filter(LabProblem.id == sub.lab_id).first() if sub.lab_id else None
    course = db.query(Course).filter(Course.id == lab.course_id).first() if lab and lab.course_id else None
    return _serialize_submission(sub, student=student, lab=lab, course_title=course.title if course else None)
