from datetime import datetime

from pydantic import BaseModel

from app.identity.schemas import UserBrief
from app.skills.schemas import SkillOut


class CreateRequestBody(BaseModel):
    description: str
    skillIds: list[int]


class RequestOut(BaseModel):
    """Контракт №1 из документа API + author (имя автора для ленты)."""
    id: int
    authorId: int
    author: UserBrief
    description: str
    status: str
    skills: list[SkillOut]
    createdAt: datetime
