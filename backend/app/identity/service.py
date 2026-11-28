"""Внутренний интерфейс компонента Identity & Profile.

Другие компоненты получают данные о пользователях только через UserInfo
(id и имя: без email, telegram и токена).
"""
from dataclasses import dataclass

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.errors import ApiError
from app.skills import service as skills_service
from app.skills.service import SkillInfo

from .models import SkillType, User, UserSkill

MAX_SKILLS_PER_LIST = 20


@dataclass(frozen=True)
class UserInfo:
    id: int
    name: str


@dataclass(frozen=True)
class Profile:
    id: int
    name: str
    email: str
    telegram: str | None
    completed_count: int
    knows: list[SkillInfo]
    learns: list[SkillInfo]


def _info(user: User) -> UserInfo:
    return UserInfo(id=user.id, name=user.name)


def get_user_by_token(db: Session, token: str) -> UserInfo | None:
    user = db.scalar(select(User).where(User.api_token == token))
    return _info(user) if user else None


def get_users_info(db: Session, ids) -> dict[int, UserInfo]:
    ids = set(ids)
    if not ids:
        return {}
    return {u.id: _info(u) for u in db.scalars(select(User).where(User.id.in_(ids)))}


def get_known_skills(db: Session, user_ids) -> dict[int, list[SkillInfo]]:
    """Навыки «умею» для набора пользователей (публичная часть профиля: что человек может предложить)."""
    user_ids = set(user_ids)
    if not user_ids:
        return {}
    rows = db.scalars(
        select(UserSkill).where(UserSkill.user_id.in_(user_ids), UserSkill.type == SkillType.KNOWS)
    ).all()
    skills = skills_service.get_skills_by_ids(db, {r.skill_id for r in rows})
    result: dict[int, list[SkillInfo]] = {}
    for row in sorted(rows, key=lambda r: r.skill_id):
        result.setdefault(row.user_id, []).append(skills[row.skill_id])
    return result


def has_users(db: Session) -> bool:
    return db.scalar(select(func.count()).select_from(User)) > 0


def create_user(db: Session, name: str, email: str, telegram: str | None, api_token: str) -> UserInfo:
    user = User(name=name, email=email, telegram=telegram, api_token=api_token)
    db.add(user)
    db.commit()
    return _info(user)


def get_profile(db: Session, user_id: int) -> Profile:
    user = db.get(User, user_id)
    rows = db.scalars(select(UserSkill).where(UserSkill.user_id == user_id)).all()
    skills = skills_service.get_skills_by_ids(db, {r.skill_id for r in rows})

    def by_type(kind: str) -> list[SkillInfo]:
        return sorted((skills[r.skill_id] for r in rows if r.type == kind), key=lambda s: s.name)

    return Profile(
        id=user.id,
        name=user.name,
        email=user.email,
        telegram=user.telegram,
        completed_count=user.completed_count,
        knows=by_type(SkillType.KNOWS),
        learns=by_type(SkillType.LEARNS),
    )


def set_user_skills(db: Session, user_id: int, knows_ids: list[int], learns_ids: list[int]) -> Profile:
    """PUT /users/me/skills: заменяет набор целиком, поэтому операция идемпотентна."""
    knows = list(dict.fromkeys(knows_ids))
    learns = list(dict.fromkeys(learns_ids))
    if len(knows) > MAX_SKILLS_PER_LIST or len(learns) > MAX_SKILLS_PER_LIST:
        raise ApiError(422, "too_many_skills", f"Не больше {MAX_SKILLS_PER_LIST} навыков в каждом списке")
    if set(knows) & set(learns):
        raise ApiError(422, "skill_in_both_lists", "Навык нельзя указать одновременно как «умею» и «изучаю»")

    wanted = set(knows) | set(learns)
    found = skills_service.get_skills_by_ids(db, wanted)
    missing = sorted(wanted - found.keys())
    if missing:
        raise ApiError(404, "skill_not_found", f"Навыки не найдены: {missing}")

    db.execute(delete(UserSkill).where(UserSkill.user_id == user_id))
    for skill_id in knows:
        db.add(UserSkill(user_id=user_id, skill_id=skill_id, type=SkillType.KNOWS))
    for skill_id in learns:
        db.add(UserSkill(user_id=user_id, skill_id=skill_id, type=SkillType.LEARNS))
    db.commit()
    return get_profile(db, user_id)
