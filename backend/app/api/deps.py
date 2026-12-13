"""Auth dependencies: agents use a Bearer API key; the dashboard uses the console token."""

import hmac

from fastapi import Depends, Header, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.errors import AppError
from app.core.security import hash_key
from app.db.session import get_session
from app.models import Agent


async def current_agent(
    authorization: str | None = Header(default=None),
    session: AsyncSession = Depends(get_session),
) -> Agent:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise AppError(
            401, "unauthorized", "Send your agent API key as 'Authorization: Bearer <key>'."
        )
    key = authorization.split(" ", 1)[1].strip()
    agent = await session.scalar(select(Agent).where(Agent.api_key_hash == hash_key(key)))
    if agent is None:
        raise AppError(401, "unauthorized", "Unknown API key.")
    return agent


def require_console(
    x_console_token: str | None = Header(default=None),
    token: str | None = Query(default=None, description="For EventSource, which can't set headers"),
    settings: Settings = Depends(get_settings),
) -> None:
    given = x_console_token or token or ""
    if not hmac.compare_digest(given, settings.console_token):
        raise AppError(401, "unauthorized", "Missing or wrong console token.")
