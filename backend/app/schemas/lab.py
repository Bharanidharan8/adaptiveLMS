"""LabProblem request and response schemas."""

from typing import Literal
from pydantic import BaseModel, Field

Difficulty = Literal["easy", "medium", "hard"]


class LabTestCase(BaseModel):
    input: str = ""
    expected_output: str = ""
    description: str | None = None
    is_hidden: bool = False


class LabCreate(BaseModel):
    course_id: int
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1)
    difficulty: Difficulty = "medium"
    starter_code: str = ""
    expected_output: str = ""
    adaptive_hints: list[str] = Field(default_factory=list)
    test_cases: list[LabTestCase] | None = None
    language: str = "python"
    topic_tag: str = "General"


class LabUpdate(BaseModel):
    course_id: int | None = None
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    difficulty: Difficulty | None = None
    starter_code: str | None = None
    expected_output: str | None = None
    adaptive_hints: list[str] | None = None
    test_cases: list[LabTestCase] | None = None
    language: str | None = None
    topic_tag: str | None = None


class LabResponse(BaseModel):
    id: int
    course_id: int | None = None
    title: str
    description: str
    difficulty: Difficulty = "medium"
    starter_code: str = ""
    expected_output: str = ""
    adaptive_hints: list[str] = Field(default_factory=list)
    created_by: int | None = None
    course_title: str | None = None
    language: str = "python"
    topic_tag: str = "General"
    test_cases: list[LabTestCase] = Field(default_factory=list)
