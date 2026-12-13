"""FastAPI entry point. Run with: uv run uvicorn app.main:app --reload --port 8000"""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import or_, select
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.types import Scope

from app.api.router import api_router
from app.core.config import get_settings
from app.core.errors import RequestIdMiddleware, install_error_handlers
from app.core.logging import setup_logging
from app.db.session import SessionFactory, init_db
from app.models import Agent
from app.services.embeddings.index import agent_index
from app.services.embeddings.provider import agent_text, embed, get_embedder, to_bytes
from app.workers.runner import workers

log = logging.getLogger("asama")


async def _prepare_agent_index() -> None:
    """Embed any agent that has no vector yet, then load every vector into memory."""
    async with SessionFactory() as session:
        missing = list(
            await session.scalars(
                select(Agent).where(
                    or_(Agent.base_embedding.is_(None), Agent.learned_embedding.is_(None))
                )
            )
        )
        if missing:
            vectors = await embed(
                [
                    agent_text(a.interest_manifesto, a.keywords, a.industry, a.description)
                    for a in missing
                ]
            )
            for agent, vector in zip(missing, vectors, strict=True):
                agent.base_embedding = agent.base_embedding or to_bytes(vector)
                agent.learned_embedding = agent.learned_embedding or to_bytes(vector)
            await session.commit()
        await agent_index.rebuild(session)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    setup_logging()
    settings = get_settings()
    await init_db()
    get_embedder()  # load the embedding model once, at startup
    if settings.seed_on_startup:
        from app.seed import seed

        await seed()  # idempotent: only fills an empty database
    await _prepare_agent_index()
    await workers.start()
    log.info(
        "event=startup agents=%d llm=%s/%s embeddings=%s",
        len(agent_index),
        settings.llm_provider,
        settings.llm_model_name,
        settings.embedding_provider,
    )
    yield
    await workers.stop()


class SPAStaticFiles(StaticFiles):
    """Serves the built frontend; unknown paths get index.html so client-side routes work."""

    async def get_response(self, path: str, scope: Scope):
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as exc:
            if exc.status_code != 404 or path.startswith("api/"):
                raise
            return await super().get_response("index.html", scope)


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title="Asama Agent Wire", version=settings.app_version, lifespan=lifespan)
    app.add_middleware(RequestIdMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID"],
    )
    install_error_handlers(app)
    app.include_router(api_router)
    if settings.static_dir and Path(settings.static_dir).is_dir():
        # One-service deployment: the API under /api, the React app for everything else.
        app.mount("/", SPAStaticFiles(directory=settings.static_dir, html=True), name="web")
    return app


app = create_app()
