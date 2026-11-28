import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base, get_db
from app.main import create_app
from app.seed import seed_demo_data


@pytest.fixture()
def client():
    """Приложение на чистой in-memory БД с демо-данными.

    Пользователи: Иван(1), Анна(2), Пётр(3).
    Навыки: Python(1), SQL(2), Figma(3), JavaScript(4), Git(5), Английский язык(6), Excel(7), UX-дизайн(8).
    Запросы (все OPEN): 1 - Иван, 2 - Анна, 3 - Пётр.
    """
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    with Session() as db:
        seed_demo_data(db)

    app = create_app()

    def override_get_db():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    test_client = TestClient(app)
    test_client.Session = Session  # для подготовки данных, которых нет в API (например CLOSED)
    yield test_client
    engine.dispose()


def auth(name: str) -> dict:
    return {"Authorization": f"Bearer token-{name}"}
