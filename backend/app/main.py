"""FastAPI entry point. Run with: uv run uvicorn app.main:app --reload --port 8000"""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import or_, select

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
    return app


app = create_app()
