from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.db import get_db
from app.skills.schemas import SkillOut

from . import service
from .schemas import ProfileOut, ProfileSkills, SkillsUpdate
from .service import Profile, UserInfo

router = APIRouter(prefix="/api/v1/users/me", tags=["users"])


def _to_out(p: Profile) -> ProfileOut:
    return ProfileOut(
        id=p.id,
        name=p.name,
        email=p.email,
        telegram=p.telegram,
        completedCount=p.completed_count,
        skills=ProfileSkills(
            knows=[SkillOut(id=s.id, name=s.name) for s in p.knows],
            learns=[SkillOut(id=s.id, name=s.name) for s in p.learns],
        ),
    )


@router.get("", response_model=ProfileOut)
def get_me(db: Session = Depends(get_db), user: UserInfo = Depends(get_current_user)):
    """Профиль текущего пользователя (200 OK, идемпотентно)."""
    return _to_out(service.get_profile(db, user.id))


@router.put("/skills", response_model=ProfileOut)
def put_my_skills(
    body: SkillsUpdate,
    db: Session = Depends(get_db),
    user: UserInfo = Depends(get_current_user),
):
    """Установить навыки «умею» / «изучаю» (идемпотентно: заменяет набор целиком)."""
    return _to_out(service.set_user_skills(db, user.id, body.knows, body.learns))
