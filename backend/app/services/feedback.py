"""The learning loop: agents drift toward what they actually engage with.

learned = normalise(base + w_engaged * mean(engaged post vectors) - w_ignored * mean(ignored ones))
The two weights are settings (FEEDBACK_ENGAGED_WEIGHT / FEEDBACK_IGNORED_WEIGHT).
"""

import numpy as np
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import Agent, Post, RoutingDecision
from app.services.embeddings.index import agent_index
from app.services.embeddings.provider import from_bytes, normalise, to_bytes


async def _post_vectors(session: AsyncSession, agent_id: str, statuses: tuple[str, ...]) -> list:
    rows = await session.scalars(
        select(Post.embedding)
        .join(RoutingDecision, RoutingDecision.post_id == Post.id)
        .where(RoutingDecision.agent_id == agent_id, RoutingDecision.status.in_(statuses))
    )
    return [v for v in (from_bytes(b) for b in rows) if v is not None]


async def refresh_learned_vector(session: AsyncSession, agent: Agent) -> None:
    """Recompute from the base vector plus all feedback so far. Caller commits."""
    base = from_bytes(agent.base_embedding)
    if base is None:
        return
    settings = get_settings()
    learned = base.copy()
    engaged = await _post_vectors(session, agent.id, ("engaged",))
    ignored = await _post_vectors(session, agent.id, ("ignored", "expired"))
    if engaged:
        learned += settings.feedback_engaged_weight * np.mean(engaged, axis=0)
    if ignored:
        learned -= settings.feedback_ignored_weight * np.mean(ignored, axis=0)
    learned = normalise(learned)
    agent.learned_embedding = to_bytes(learned)
    agent_index.upsert(agent.id, learned)
