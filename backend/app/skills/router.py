from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db

from . import service
from .schemas import SkillOut

router = APIRouter(prefix="/api/v1", tags=["skills"])


@router.get("/skills", response_model=list[SkillOut])
def get_skills(db: Session = Depends(get_db)):
    """Справочник навыков (200 OK, идемпотентно)."""
    return [SkillOut(id=s.id, name=s.name) for s in service.list_skills(db)]
