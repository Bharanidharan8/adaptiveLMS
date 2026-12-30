"""User response schema."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr

UserRole = Literal["student", "educator", "sme", "regional_manager"]


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: UserRole
    created_at: datetime | None = None
