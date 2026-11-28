from datetime import datetime

from pydantic import BaseModel

from app.identity.schemas import UserBrief
from app.request_management.schemas import RequestOut
from app.skills.schemas import SkillOut


class ExchangeOut(BaseModel):
    """Контракт №2 из документа API + responder (имя откликнувшегося) и createdAt."""
    id: int
    requestId: int
    responderId: int
    responder: UserBrief
    responderSkills: list[SkillOut]  # что откликнувшийся может предложить («умею»)
    status: str
    completionConfirmed: bool
    createdAt: datetime


class ExchangeDetail(ExchangeOut):
    request: RequestOut


class ExchangePatch(BaseModel):
    status: str | None = None
    completionConfirmed: bool | None = None
