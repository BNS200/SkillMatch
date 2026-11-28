"""Бизнес-правила компонента Exchange & Chat: отклик, просмотр откликов, принятие."""
from datetime import datetime, timezone

from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.errors import ApiError
from app.identity.service import UserInfo
from app.request_management import service as request_service

from .models import ALL_STATUSES, Exchange, ExchangeStatus


def respond_to_request(db: Session, request_id: int, user: UserInfo) -> Exchange:
    """POST /requests/{id}/exchanges: создать Exchange со статусом PENDING."""
    info = request_service.get_visible_request_info(db, request_id, viewer_id=user.id)
    if info is None:
        raise ApiError(404, "not_found", "Запрос не найден")
    if info.author_id == user.id:
        raise ApiError(403, "own_request", "Нельзя откликнуться на собственный запрос")
    if not info.is_open:
        raise ApiError(409, "request_not_open", "На этот запрос нельзя откликнуться в его текущем статусе")

    duplicate = db.scalar(
        select(Exchange.id).where(Exchange.request_id == request_id, Exchange.responder_id == user.id)
    )
    if duplicate is not None:
        raise ApiError(409, "duplicate_exchange", "Вы уже откликнулись на этот запрос")

    exchange = Exchange(request_id=request_id, responder_id=user.id, status=ExchangeStatus.PENDING)
    db.add(exchange)
    try:
        db.commit()
    except IntegrityError:  # конкурентный дубль: сработал уникальный индекс
        db.rollback()
        raise ApiError(409, "duplicate_exchange", "Вы уже откликнулись на этот запрос")
    return exchange


def list_exchanges_for_request(db: Session, request_id: int, user: UserInfo) -> list[Exchange]:
    """GET /requests/{id}/exchanges: отклики видит только автор запроса."""
    info = request_service.get_visible_request_info(db, request_id, viewer_id=user.id)
    if info is None:
        raise ApiError(404, "not_found", "Запрос не найден")
    if info.author_id != user.id:
        raise ApiError(403, "forbidden", "Отклики может видеть только автор запроса")
    stmt = select(Exchange).where(Exchange.request_id == request_id).order_by(Exchange.created_at, Exchange.id)
    return list(db.scalars(stmt))


def list_my_exchanges(db: Session, user: UserInfo) -> list[Exchange]:
    """GET /exchanges: отклики, где пользователь откликнувшийся или автор запроса."""
    authored_ids = request_service.list_request_ids_by_author(db, user.id)
    condition = Exchange.responder_id == user.id
    if authored_ids:
        condition = or_(condition, Exchange.request_id.in_(authored_ids))
    stmt = select(Exchange).where(condition).order_by(Exchange.created_at.desc(), Exchange.id.desc())
    return list(db.scalars(stmt))


def get_exchange(db: Session, exchange_id: int, user: UserInfo) -> Exchange:
    """GET /exchanges/{id}: доступен откликнувшемуся и автору запроса."""
    exchange = db.get(Exchange, exchange_id)
    if exchange is None:
        raise ApiError(404, "not_found", "Отклик не найден")
    info = request_service.get_request_info(db, exchange.request_id)
    is_author = info is not None and info.author_id == user.id
    if exchange.responder_id != user.id and not is_author:
        raise ApiError(403, "forbidden", "Нет доступа к этому отклику")
    return exchange


def update_exchange(
    db: Session,
    exchange_id: int,
    user: UserInfo,
    status: str | None,
    completion_confirmed: bool | None,
) -> Exchange:
    """PATCH /exchanges/{id}. В этой итерации поддержан только переход PENDING -> ACCEPTED."""
    # FOR UPDATE: два одновременных «принять» не пройдут оба.
    exchange = db.scalar(select(Exchange).where(Exchange.id == exchange_id).with_for_update())
    if exchange is None:
        raise ApiError(404, "not_found", "Отклик не найден")

    info = request_service.get_request_info(db, exchange.request_id)
    if info is None or info.author_id != user.id:
        raise ApiError(403, "forbidden", "Принять отклик может только автор запроса")

    if status is None:
        raise ApiError(400, "status_required", "Укажите статус")
    if status not in ALL_STATUSES:
        raise ApiError(400, "unknown_status", "Неизвестный статус")
    if completion_confirmed or status != ExchangeStatus.ACCEPTED:
        raise ApiError(
            422,
            "not_supported_yet",
            "Сейчас поддерживается только переход PENDING -> ACCEPTED; завершение обмена будет в следующей итерации",
        )

    if exchange.status == ExchangeStatus.ACCEPTED:
        return exchange  # повторная установка того же статуса идемпотентна (раздел 9 документа API)
    if exchange.status != ExchangeStatus.PENDING:
        raise ApiError(409, "invalid_transition", "Принять можно только отклик в статусе PENDING")

    already_accepted = db.scalar(
        select(Exchange.id).where(
            Exchange.request_id == exchange.request_id,
            Exchange.status == ExchangeStatus.ACCEPTED,
        )
    )
    if already_accepted is not None:
        raise ApiError(409, "already_accepted", "На этот запрос уже принят другой отклик")

    exchange.status = ExchangeStatus.ACCEPTED
    exchange.accepted_at = datetime.now(timezone.utc)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ApiError(409, "already_accepted", "На этот запрос уже принят другой отклик")
    return exchange
