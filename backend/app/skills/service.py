"""Внутренний интерфейс компонента Skills & Search."""
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Skill


@dataclass(frozen=True)
class SkillInfo:
    id: int
    name: str


def _info(skill: Skill) -> SkillInfo:
    return SkillInfo(id=skill.id, name=skill.name)


def list_skills(db: Session) -> list[SkillInfo]:
    return [_info(s) for s in db.scalars(select(Skill).order_by(Skill.name))]


def get_skills_by_ids(db: Session, ids) -> dict[int, SkillInfo]:
    ids = set(ids)
    if not ids:
        return {}
    return {s.id: _info(s) for s in db.scalars(select(Skill).where(Skill.id.in_(ids)))}


def create_skill(db: Session, name: str) -> SkillInfo:
    skill = Skill(name=name)
    db.add(skill)
    db.commit()
    return _info(skill)
