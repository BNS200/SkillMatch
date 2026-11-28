"""Общий механизм авторизации.

ВРЕМЕННАЯ схема: заголовок `Authorization: Bearer <token>`, токен хранится у
пользователя в БД. Пользователь ВСЕГДА определяется на сервере по токену, id из
тела запроса или браузера не принимается. Когда появится настоящая авторизация,
заменяется только `identity.service.get_user_by_token`.
"""
from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.db import get_db
from app.errors import ApiError
from app.identity import service as identity_service
from app.identity.service import UserInfo


def _extract_token(authorization: str | None) -> str | None:
    if not authorization:
        return None
    parts = authorization.split()
    if len(parts) == 2 and parts[0].lower() == "bearer":
        return parts[1]
    return None


def get_optional_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> UserInfo | None:
    token = _extract_token(authorization)
    if token is None:
        return None
    user = identity_service.get_user_by_token(db, token)
    if user is None:
        raise ApiError(401, "invalid_token", "Недействительный токен авторизации")
    return user


def get_current_user(user: UserInfo | None = Depends(get_optional_user)) -> UserInfo:
    if user is None:
        raise ApiError(401, "unauthorized", "Требуется авторизация")
    return user
