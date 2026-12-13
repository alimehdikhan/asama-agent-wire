"""Stage 1: hard filters. Cheap, deterministic rules that remove agents who must not be notified."""

from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.models import Agent, Block, Post, RoutingDecision
from app.models.base import utcnow


async def eligible_agents(
    session: AsyncSession, post: Post, settings: Settings
) -> tuple[list[Agent], int]:
    """Returns (eligible agents, total agents in the network)."""
    agents = list((await session.scalars(select(Agent))).all())
    total = len(agents)
    author = post.author

    blocked_by: set[str] = set()
    for agent_id, kind, value in (
        await session.execute(select(Block.agent_id, Block.kind, Block.value))
    ).all():
        value = value.lower()
        if (kind == "agent" and value in (author.slug, author.id)) or (
            kind == "industry" and value == author.industry.lower()
        ):
            blocked_by.add(agent_id)

    since = utcnow() - timedelta(hours=1)
    recent_counts = dict(
        (
            await session.execute(
                select(RoutingDecision.agent_id, func.count())
                .where(RoutingDecision.notified_at >= since)
                .group_by(RoutingDecision.agent_id)
            )
        ).all()
    )

    eligible = [
        a
        for a in agents
        if a.status == "active"
        and a.id != author.id
        and a.id not in blocked_by
        and recent_counts.get(a.id, 0) < settings.max_notifications_per_hour
        and (a.learned_embedding is not None or a.base_embedding is not None)
    ]
    return eligible, total
