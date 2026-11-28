from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.db import get_db
from app.identity import service as identity_service
from app.identity.schemas import UserBrief
from app.identity.service import UserInfo
from app.request_management import presenters
from app.skills.schemas import SkillOut

from . import service
from .models import Exchange
from .schemas import ExchangeDetail, ExchangeOut, ExchangePatch

router = APIRouter(prefix="/api/v1", tags=["exchanges"])


def _outs(db: Session, exchanges: list[Exchange]) -> list[ExchangeOut]:
    responder_ids = {e.responder_id for e in exchanges}
    responders = identity_service.get_users_info(db, responder_ids)
    offers = identity_service.get_known_skills(db, responder_ids)
    return [
        ExchangeOut(
            id=e.id,
            requestId=e.request_id,
            responderId=e.responder_id,
            responder=UserBrief(id=responders[e.responder_id].id, name=responders[e.responder_id].name),
            responderSkills=[SkillOut(id=sk.id, name=sk.name) for sk in offers.get(e.responder_id, [])],
            status=e.status,
            completionConfirmed=e.completion_confirmed,
            createdAt=e.created_at,
        )
        for e in exchanges
    ]


def _details(db: Session, exchanges: list[Exchange]) -> list[ExchangeDetail]:
    outs = _outs(db, exchanges)
    requests = presenters.build_request_outs_by_ids(db, {e.request_id for e in exchanges})
    return [ExchangeDetail(**o.model_dump(), request=requests[o.requestId]) for o in outs]


@router.post("/requests/{request_id}/exchanges", response_model=ExchangeOut, status_code=201)
def create_exchange(
    request_id: int,
    db: Session = Depends(get_db),
    user: UserInfo = Depends(get_current_user),
):
    """Контракт №2: откликнуться на запрос (создать Exchange, статус PENDING)."""
    return _outs(db, [service.respond_to_request(db, request_id, user)])[0]


@router.get("/requests/{request_id}/exchanges", response_model=list[ExchangeOut])
def list_request_exchanges(
    request_id: int,
    db: Session = Depends(get_db),
    user: UserInfo = Depends(get_current_user),
):
    """Отклики на запрос (только автор)."""
    return _outs(db, service.list_exchanges_for_request(db, request_id, user))


@router.get("/exchanges", response_model=list[ExchangeDetail])
def list_my_exchanges(db: Session = Depends(get_db), user: UserInfo = Depends(get_current_user)):
    """Мои отклики и отклики на мои запросы."""
    return _details(db, service.list_my_exchanges(db, user))


@router.get("/exchanges/{exchange_id}", response_model=ExchangeDetail)
def get_exchange(
    exchange_id: int,
    db: Session = Depends(get_db),
    user: UserInfo = Depends(get_current_user),
):
    return _details(db, [service.get_exchange(db, exchange_id, user)])[0]


@router.patch("/exchanges/{exchange_id}", response_model=ExchangeOut)
def patch_exchange(
    exchange_id: int,
    body: ExchangePatch,
    db: Session = Depends(get_db),
    user: UserInfo = Depends(get_current_user),
):
    """Изменить статус отклика. Сейчас: {"status": "ACCEPTED"} (только автор запроса)."""
    exchange = service.update_exchange(db, exchange_id, user, body.status, body.completionConfirmed)
    return _outs(db, [exchange])[0]
