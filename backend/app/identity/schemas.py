from pydantic import BaseModel, Field

from app.skills.schemas import SkillOut


class UserBrief(BaseModel):
    """Публичные данные пользователя: только id и имя."""
    id: int
    name: str


class ProfileSkills(BaseModel):
    knows: list[SkillOut]
    learns: list[SkillOut]


class ProfileOut(BaseModel):
    id: int
    name: str
    email: str
    telegram: str | None = None
    completedCount: int
    skills: ProfileSkills


class SkillsUpdate(BaseModel):
    knows: list[int] = Field(default_factory=list)
    learns: list[int] = Field(default_factory=list)
