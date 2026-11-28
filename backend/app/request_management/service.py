"""Внутренний интерфейс компонента Request Management.

Exchange & Chat не читает таблицу requests напрямую, а спрашивает у этого
компонента RequestInfo (слайд 6 архитектуры: «запрашивает статус запроса»).
"""
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import ApiError
from app.skills import service as skills_service
from app.skills.service import SkillInfo

from .models import Request, RequestSkill, RequestStatus

# Правила валидации (в документе API они названы «согласованными», но не перечислены:
# значения ниже предложение, их можно поменять).
DESCRIPTION_MIN = 10
DESCRIPTION_MAX = 2000
SKILLS_MIN = 1
SKILLS_MAX = 5


@dataclass(frozen=True)
class RequestInfo:
    id: int
    author_id: int
    status: str

    @property
    def is_open(self) -> bool:
        return self.status == RequestStatus.OPEN


def _info(req: Request) -> RequestInfo:
    return RequestInfo(id=req.id, author_id=req.author_id, status=req.status)


# ---------- собственный API компонента ----------
def create_request(
    db: Session,
    author_id: int,
    description: str,
    skill_ids: list[int],
    status: str = RequestStatus.OPEN,
) -> Request:
    text = (description or "").strip()
    if not text:
        raise ApiError(400, "description_required", "Описание запроса обязательно")
    if not DESCRIPTION_MIN <= len(text) <= DESCRIPTION_MAX:
        raise ApiError(
            422,
            "invalid_description",
            f"Описание должно быть от {DESCRIPTION_MIN} до {DESCRIPTION_MAX} символов",
        )
    ids = list(dict.fromkeys(skill_ids))
    if not SKILLS_MIN <= len(ids) <= SKILLS_MAX:
        raise ApiError(422, "invalid_skills", f"Выберите от {SKILLS_MIN} до {SKILLS_MAX} навыков")
    found = skills_service.get_skills_by_ids(db, ids)
    missing = [i for i in ids if i not in found]
    if missing:
        raise ApiError(404, "skill_not_found", f"Навыки не найдены: {missing}")

    req = Request(author_id=author_id, description=text, status=status)
    db.add(req)
    db.flush()  # получить req.id
    for skill_id in ids:
        db.add(RequestSkill(request_id=req.id, skill_id=skill_id))
    db.commit()
    return req


def list_requests(db: Session, author_id: int | None = None) -> list[Request]:
    """Без author_id: лента опубликованных (OPEN). С author_id: все запросы автора."""
    stmt = select(Request)
    if author_id is not None:
        stmt = stmt.where(Request.author_id == author_id)
    else:
        stmt = stmt.where(Request.status == RequestStatus.OPEN)
    stmt = stmt.order_by(Request.created_at.desc(), Request.id.desc())
    return list(db.scalars(stmt))


def get_visible_request(db: Session, request_id: int, viewer_id: int | None) -> Request | None:
    """Опубликованный запрос виден всем, неопубликованный только автору."""
    req = db.get(Request, request_id)
    if req is None:
        return None
    if req.status != RequestStatus.OPEN and req.author_id != viewer_id:
        return None
    return req


def get_requests_by_ids(db: Session, ids) -> dict[int, Request]:
    ids = set(ids)
    if not ids:
        return {}
    return {r.id: r for r in db.scalars(select(Request).where(Request.id.in_(ids)))}


def skills_for_requests(db: Session, request_ids) -> dict[int, list[SkillInfo]]:
    request_ids = set(request_ids)
    if not request_ids:
        return {}
    rows = db.scalars(select(RequestSkill).where(RequestSkill.request_id.in_(request_ids))).all()
    skills = skills_service.get_skills_by_ids(db, {r.skill_id for r in rows})
    result: dict[int, list[SkillInfo]] = {}
    for row in sorted(rows, key=lambda r: r.skill_id):
        result.setdefault(row.request_id, []).append(skills[row.skill_id])
    return result


# ---------- публичный интерфейс для других компонентов ----------
def get_request_info(db: Session, request_id: int) -> RequestInfo | None:
    req = db.get(Request, request_id)
    return _info(req) if req else None


def get_visible_request_info(db: Session, request_id: int, viewer_id: int | None) -> RequestInfo | None:
    req = get_visible_request(db, request_id, viewer_id)
    return _info(req) if req else None


def list_request_ids_by_author(db: Session, author_id: int) -> list[int]:
    return list(db.scalars(select(Request.id).where(Request.author_id == author_id)))
