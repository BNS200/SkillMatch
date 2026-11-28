"""Сборка RequestOut. Публичный интерфейс для других компонентов (например Exchange)."""
from sqlalchemy.orm import Session

from app.identity import service as identity_service
from app.identity.schemas import UserBrief
from app.skills.schemas import SkillOut

from . import service
from .models import Request
from .schemas import RequestOut


def build_request_outs(db: Session, requests: list[Request]) -> list[RequestOut]:
    skills = service.skills_for_requests(db, [r.id for r in requests])
    authors = identity_service.get_users_info(db, {r.author_id for r in requests})
    return [
        RequestOut(
            id=r.id,
            authorId=r.author_id,
            author=UserBrief(id=authors[r.author_id].id, name=authors[r.author_id].name),
            description=r.description,
            status=r.status,
            skills=[SkillOut(id=s.id, name=s.name) for s in skills.get(r.id, [])],
            createdAt=r.created_at,
        )
        for r in requests
    ]


def build_request_outs_by_ids(db: Session, ids) -> dict[int, RequestOut]:
    requests = list(service.get_requests_by_ids(db, ids).values())
    return {out.id: out for out in build_request_outs(db, requests)}
