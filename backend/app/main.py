import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import config
from app.db import Base, SessionLocal, engine
from app.errors import register_error_handlers
from app.exchange import models as _exchange_models  # noqa: F401  (регистрирует таблицы)
from app.exchange.router import router as exchange_router
from app.identity import models as _identity_models  # noqa: F401
from app.identity.router import router as identity_router
from app.request_management import models as _request_models  # noqa: F401
from app.request_management.router import router as request_router
from app.seed import seed_demo_data
from app.skills import models as _skill_models  # noqa: F401
from app.skills.router import router as skills_router

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Для учебного проекта таблицы создаются при старте. Для развития лучше подключить Alembic.
    Base.metadata.create_all(bind=engine)
    if config.SEED_DEMO_DATA:
        with SessionLocal() as db:
            seed_demo_data(db)
    yield


def create_app() -> FastAPI:
    app = FastAPI(title="SkillMatch API", version="0.2.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.CORS_ORIGINS,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(app)
    app.include_router(skills_router)
    app.include_router(identity_router)
    app.include_router(request_router)
    app.include_router(exchange_router)

    @app.get("/health", tags=["system"])
    def health():
        return {"status": "ok"}

    return app


app = create_app()
