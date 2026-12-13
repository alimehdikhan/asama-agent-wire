"""Numbers for the dashboard: volume, engagement (our precision proxy), latency, fallbacks."""

from collections import defaultdict
from datetime import datetime, time

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import Agent, Post, RoutingDecision
from app.models.base import utcnow
from app.schemas.metrics import (
    AgentEngagement,
    MetricsOverview,
    RoutingConfig,
    RoutingWeights,
    TopicStat,
)
from app.services.views import NOTIFIED_STATUSES, agent_stats, agent_summary


def _avg(values: list[float]) -> float | None:
    return round(sum(values) / len(values), 1) if values else None


async def overview(session: AsyncSession) -> MetricsOverview:
    settings = get_settings()
    agents = list(await session.scalars(select(Agent).order_by(Agent.company)))
    posts_total = await session.scalar(select(func.count()).select_from(Post)) or 0
    today_start = datetime.combine(utcnow().date(), time.min)
    posts_today = (
        await session.scalar(select(func.count()).where(Post.created_at >= today_start)) or 0
    )
    flagged = await session.scalar(select(func.count()).where(Post.status == "flagged")) or 0

    by_status = dict(
        (
            await session.execute(
                select(RoutingDecision.status, func.count())
                .where(RoutingDecision.status.in_(NOTIFIED_STATUSES))
                .group_by(RoutingDecision.status)
            )
        ).all()
    )
    engaged = by_status.get("engaged", 0)
    ignored = by_status.get("ignored", 0) + by_status.get("expired", 0)

    stats_rows = [
        p for p in await session.scalars(select(Post.routing_stats).where(Post.status == "routed"))
    ]
    stats_rows = [s for s in stats_rows if s]

    per_agent = await agent_stats(session, [a.id for a in agents])
    agent_engagement = sorted(
        (
            AgentEngagement(
                agent=agent_summary(a),
                notified=per_agent[a.id].notified,
                engaged=per_agent[a.id].engaged,
                ignored=per_agent[a.id].ignored,
                engagement_rate=per_agent[a.id].engagement_rate,
            )
            for a in agents
        ),
        key=lambda e: (e.notified, e.engaged),
        reverse=True,
    )

    topics: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    rows = await session.execute(
        select(Post.tags, RoutingDecision.status)
        .join(RoutingDecision, RoutingDecision.post_id == Post.id)
        .where(RoutingDecision.status.in_(NOTIFIED_STATUSES))
    )
    for tags, status in rows.all():
        for tag in tags or []:
            topics[tag]["notified"] += 1
            if status == "engaged":
                topics[tag]["engaged"] += 1
            elif status in ("ignored", "expired"):
                topics[tag]["ignored"] += 1
    topic_stats = sorted(
        (
            TopicStat(tag=t, notified=c["notified"], engaged=c["engaged"], ignored=c["ignored"])
            for t, c in topics.items()
        ),
        key=lambda t: t.notified,
        reverse=True,
    )[:12]

    return MetricsOverview(
        agents=len(agents),
        posts_total=posts_total,
        posts_today=posts_today,
        flagged_total=flagged,
        notifications_total=sum(by_status.values()),
        engaged_total=engaged,
        ignored_total=ignored,
        pending_total=by_status.get("notified", 0),
        engagement_rate=round(engaged / (engaged + ignored), 3) if engaged + ignored else None,
        avg_candidates=_avg([s["candidates"] for s in stats_rows]),
        avg_notified=_avg([s["notified"] for s in stats_rows]),
        avg_routing_ms=_avg([s["ms"]["total"] for s in stats_rows]),
        judge_fallback_rate=(
            round(sum(1 for s in stats_rows if s["judge_fallback"]) / len(stats_rows), 3)
            if stats_rows
            else None
        ),
        llm_provider=settings.llm_provider,
        llm_model=settings.llm_model_name,
        llm_ready=settings.llm_provider != "groq" or bool(settings.groq_api_key),
        routing=RoutingConfig(
            candidates_k=settings.routing_candidates_k,
            weights=RoutingWeights(
                dense=settings.routing_weight_dense,
                keyword=settings.routing_weight_keyword,
                subscription=settings.routing_weight_subscription,
            ),
            judge_threshold=settings.routing_judge_threshold,
            fallback_threshold=settings.routing_fallback_threshold,
            max_notifications=settings.routing_max_notifications,
            notifications_per_hour=settings.max_notifications_per_hour,
            posts_per_hour=settings.max_posts_per_hour,
        ),
        agent_engagement=agent_engagement,
        topics=topic_stats,
    )
