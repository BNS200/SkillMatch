from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import get_current_user, get_optional_user
from app.db import get_db
from app.errors import ApiError
from app.identity.service import UserInfo

from . import presenters, service
from .schemas import CreateRequestBody, RequestOut

router = APIRouter(prefix="/api/v1/requests", tags=["requests"])


@router.get("", response_model=list[RequestOut])
def list_requests(
    mine: bool = False,
    db: Session = Depends(get_db),
    viewer: UserInfo | None = Depends(get_optional_user),
):
    """Список запросов. По умолчанию лента опубликованных; ?mine=true: все мои запросы."""
    if mine:
        if viewer is None:
            raise ApiError(401, "unauthorized", "Требуется авторизация")
        requests = service.list_requests(db, author_id=viewer.id)
    else:
        requests = service.list_requests(db)
    return presenters.build_request_outs(db, requests)


@router.post("", response_model=RequestOut, status_code=201)
def create_request(
    body: CreateRequestBody,
    db: Session = Depends(get_db),
    user: UserInfo = Depends(get_current_user),
):
    """Контракт №1: создать запрос и связать его с навыками. Автор берётся из токена."""
    req = service.create_request(db, user.id, body.description, body.skillIds)
    return presenters.build_request_outs(db, [req])[0]


@router.get("/{request_id}", response_model=RequestOut)
def get_request(
    request_id: int,
    db: Session = Depends(get_db),
    viewer: UserInfo | None = Depends(get_optional_user),
):
    """Карточка запроса. Нет такого или недоступен -> 404."""
    req = service.get_visible_request(db, request_id, viewer.id if viewer else None)
    if req is None:
        raise ApiError(404, "not_found", "Не найдено")
    return presenters.build_request_outs(db, [req])[0]
