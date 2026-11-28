from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class SkillType:
    KNOWS = "KNOWS"    # «умею»
    LEARNS = "LEARNS"  # «изучаю»


class User(Base):
    """Принадлежит компоненту Identity & Profile."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True)
    telegram: Mapped[str | None] = mapped_column(String(100), nullable=True)
    completed_count: Mapped[int] = mapped_column(default=0)
    api_token: Mapped[str] = mapped_column(String(100), unique=True)


class UserSkill(Base):
    """Связь пользователя с навыком. Один навык - один тип («умею» или «изучаю»)."""

    __tablename__ = "user_skills"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id"), primary_key=True)
    type: Mapped[str] = mapped_column(String(10))
