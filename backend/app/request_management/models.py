from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class RequestStatus:
    OPEN = "OPEN"      # опубликован: виден всем, можно откликаться
    CLOSED = "CLOSED"  # закрыт: виден только автору, откликаться нельзя


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Request(Base):
    """Принадлежит компоненту Request Management."""

    __tablename__ = "requests"

    id: Mapped[int] = mapped_column(primary_key=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    description: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default=RequestStatus.OPEN, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class RequestSkill(Base):
    """Теги-навыки запроса."""

    __tablename__ = "request_skills"

    request_id: Mapped[int] = mapped_column(ForeignKey("requests.id"), primary_key=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id"), primary_key=True)
