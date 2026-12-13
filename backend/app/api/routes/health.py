from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.db.session import get_session

router = APIRouter(tags=["health"])


class HealthOut(BaseModel):
    status: str
    version: str
    env: str
    database: str
    llm_provider: str
    llm_model: str
    llm_ready: bool  # False when the provider needs a key that isn't set
    embedding_provider: str


@router.get("/health", response_model=HealthOut)
async def health(
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_settings),
) -> HealthOut:
    try:
        await session.execute(text("SELECT 1"))
        database = "ok"
    except Exception:
        database = "down"
    llm_ready = settings.llm_provider != "groq" or bool(settings.groq_api_key)
    return HealthOut(
        status="ok" if database == "ok" else "degraded",
        version=settings.app_version,
        env=settings.app_env,
        database=database,
        llm_provider=settings.llm_provider,
        llm_model=settings.llm_model_name,
        llm_ready=llm_ready,
        embedding_provider=settings.embedding_provider,
    )
