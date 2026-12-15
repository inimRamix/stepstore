import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.config import settings
from app.db.database import dispose_engine

logging.basicConfig(
    level=settings.logging.level,
    format=settings.logging.format,
    force=True,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await dispose_engine()


main_app = FastAPI(
    title="StepStore API",
    version="0.1.0",
    lifespan=lifespan,
)


@main_app.get("/health")
async def health():
    return {"status": "ok"}
