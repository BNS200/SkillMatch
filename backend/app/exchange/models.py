from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class ExchangeStatus:
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    WAITING_CONFIRMATION = "WAITING_CONFIRMATION"  # в этой итерации не реализуется
    COMPLETED = "COMPLETED"                        # в этой итерации не реализуется


ALL_STATUSES = (
    ExchangeStatus.PENDING,
    ExchangeStatus.ACCEPTED,
    ExchangeStatus.WAITING_CONFIRMATION,
    ExchangeStatus.COMPLETED,
)


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Exchange(Base):
    """Отклик на запрос. Принадлежит компоненту Exchange & Chat."""

    __tablename__ = "exchanges"

    id: Mapped[int] = mapped_column(primary_key=True)
    request_id: Mapped[int] = mapped_column(ForeignKey("requests.id"), index=True)
    responder_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    status: Mapped[str] = mapped_column(String(30), default=ExchangeStatus.PENDING)
    completion_confirmed: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        # Один отклик одного пользователя на один Request (пара request_id + responder_id).
        # Защита от конкурентных дублей на уровне БД, а не только в коде.
        Index("uq_exchange_request_responder", "request_id", "responder_id", unique=True),
        # На один Request может быть принят только один отклик.
        Index(
            "uq_exchange_one_accepted_per_request",
            "request_id",
            unique=True,
            postgresql_where=text("status = 'ACCEPTED'"),
            sqlite_where=text("status = 'ACCEPTED'"),
        ),
    )
