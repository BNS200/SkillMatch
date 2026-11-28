"""Демо-данные. Запускаются при старте, если БД пустая и SEED_DEMO_DATA=true.

ТОКЕНЫ НИЖЕ ТОЛЬКО ДЛЯ УЧЕБНОГО ДЕМО. В реальной системе так делать нельзя.
"""
from sqlalchemy.orm import Session

from app.identity import service as identity
from app.request_management import service as requests
from app.skills import service as skills

SKILL_NAMES = ["Python", "SQL", "Figma", "JavaScript", "Git", "Английский язык", "Excel", "UX-дизайн"]

DEMO_USERS = [
    # имя, email, telegram, токен, умею, изучаю
    ("Иван", "ivan@example.com", "@ivan_demo", "token-ivan", ["Figma", "UX-дизайн"], ["SQL", "Python"]),
    ("Анна", "anna@example.com", "@anna_demo", "token-anna", ["Английский язык", "Excel"], ["Python", "JavaScript"]),
    ("Пётр", "petr@example.com", None, "token-petr", ["Git", "SQL"], ["Figma"]),
]

DEMO_REQUESTS = [
    # индекс автора, описание, навыки
    (0, "Ищу наставника по SQL: хочу разобраться с JOIN и оконными функциями. "
        "Взамен могу научить основам Figma: компоненты, auto layout и прототипы.", ["SQL", "Figma"]),
    (1, "Помогу с разговорным английским в обмен на помощь с первыми скриптами на Python и разбором ошибок.",
        ["Английский язык", "Python"]),
    (2, "Помогу настроить Git и работу с ветками в учебном проекте. "
        "Взамен нужна помощь с оформлением презентации в Figma.", ["Git", "Figma"]),
]


def seed_demo_data(db: Session) -> None:
    if identity.has_users(db):
        return
    ids = {name: skills.create_skill(db, name).id for name in SKILL_NAMES}
    users = []
    for name, email, telegram, token, knows, learns in DEMO_USERS:
        user = identity.create_user(db, name, email, telegram, token)
        identity.set_user_skills(db, user.id, [ids[s] for s in knows], [ids[s] for s in learns])
        users.append(user)
    for author_index, description, skill_names in DEMO_REQUESTS:
        requests.create_request(db, users[author_index].id, description, [ids[s] for s in skill_names])
