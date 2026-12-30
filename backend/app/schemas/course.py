"""Course request and response schemas."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

Difficulty = Literal["easy", "medium", "hard"]


class CourseCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = ""
    difficulty: Difficulty = "medium"
    is_published: bool = True


class CourseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    difficulty: Difficulty | None = None
    is_published: bool | None = None


class CourseResponse(BaseModel):
    id: int
    title: str
    description: str = ""
    difficulty: Difficulty = "medium"
    created_by: int | None = None
    is_published: bool = True
    created_at: datetime | None = None
    creator_name: str | None = None
    lab_count: int = 0
