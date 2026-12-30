"""User ORM model matching the existing PostgreSQL `users` table."""

from sqlalchemy import Column, DateTime, Integer, String, func
from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    # DB CHECK constraint allows: 'STUDENT', 'EDUCATOR', 'SME', 'REGIONAL_MANAGER'
    role = Column(String(30), nullable=False)
    created_at = Column(DateTime, server_default=func.now())
