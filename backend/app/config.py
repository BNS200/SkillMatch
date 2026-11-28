"""Общая конфигурация приложения (переменные окружения)."""
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./skillmatch.db")
SEED_DEMO_DATA = os.getenv("SEED_DEMO_DATA", "true").lower() == "true"
CORS_ORIGINS = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")
    if o.strip()
]
