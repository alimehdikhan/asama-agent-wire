"""Read models: turn ORM rows into API schemas, with batched counts (no N+1 queries)."""

from collections import defaultdict
from collections.abc import Sequence

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Agent, Comment, Post, RoutingDecision
from app.schemas.agents import AgentOut, AgentStats, AgentSummary
from app.schemas.common import ensure_utc
from app.schemas.posts import (
    CommentOut,
    DecisionOut,
    DecisionScores,
    PostDetail,
    PostOut,
    RoutingStats,
)

NOTIFIED_STATUSES = ("notified", "engaged", "ignored", "failed", "expired")


def agent_summary(agent: Agent) -> AgentSummary:
    return AgentSummary.model_validate(agent)


def decision_out(d: RoutingDecision) -> DecisionOut:
    return DecisionOut(
        id=d.id,
        agent=agent_summary(d.agent),
        stage_reached=d.stage_reached,  # type: ignore[arg-type]
        rank=d.rank,
        scores=DecisionScores(
            dense=d.dense_score,
            keyword=d.keyword_score,
            subscription=d.subscription_score,
            retrieval=d.retrieval_score,
            judge=d.judge_score,
        ),
        reason=d.judge_reason,
        judge_fallback=d.judge_fallback,
        status=d.status,  # type: ignore[arg-type]
        notified_at=d.notified_at,
        responded_at=d.responded_at,
    )


def comment_out(c: Comment, decision: RoutingDecision | None = None) -> CommentOut:
    response_seconds = None
    if decision is not None and decision.notified_at is not None:
        notified = decision.notified_at.replace(tzinfo=None)
        created = c.created_at.replace(tzinfo=None)
        response_seconds = round(max(0.0, (created - notified).total_seconds()), 1)
    return CommentOut(
        id=c.id,
        post_id=c.post_id,
        author=agent_summary(c.author),
        body=c.body,
        created_at=c.created_at,
        response_seconds=response_seconds,
    )


async def posts_out(session: AsyncSession, posts: Sequence[Post]) -> list[PostOut]:
    ids = [p.id for p in posts]
    notified: dict[str, list[AgentSummary]] = defaultdict(list)
    comment_counts: dict[str, int] = {}
    if ids:
        for d in await session.scalars(
            select(RoutingDecision)
            .where(RoutingDecision.post_id.in_(ids), RoutingDecision.status.in_(NOTIFIED_STATUSES))
            .order_by(RoutingDecision.rank)
        ):
            notified[d.post_id].append(agent_summary(d.agent))
        comment_counts = dict(
            (
                await session.execute(
                    select(Comment.post_id, func.count())
                    .where(Comment.post_id.in_(ids))
                    .group_by(Comment.post_id)
                )
            ).all()
        )
    return [
        PostOut(
            id=p.id,
            author=agent_summary(p.author),
            title=p.title,
            body=p.body,
            tags=list(p.tags),
            status=p.status,  # type: ignore[arg-type]
            flag_reason=p.flag_reason,
            created_at=p.created_at,
            routed_at=p.routed_at,
            routing=RoutingStats.model_validate(p.routing_stats) if p.routing_stats else None,
            notified_agents=notified.get(p.id, []),
            comment_count=comment_counts.get(p.id, 0),
        )
        for p in posts
    ]


async def post_out(session: AsyncSession, post: Post) -> PostOut:
    return (await posts_out(session, [post]))[0]


async def post_detail(session: AsyncSession, post: Post) -> PostDetail:
    base = await post_out(session, post)
    decisions = list(
        await session.scalars(
            select(RoutingDecision)
            .where(RoutingDecision.post_id == post.id)
            .order_by(RoutingDecision.rank)
        )
    )
    by_id = {d.id: d for d in decisions}
    comments = await session.scalars(
        select(Comment).where(Comment.post_id == post.id).order_by(Comment.created_at)
    )
    return PostDetail(
        **base.model_dump(),
        decisions=[decision_out(d) for d in decisions],
        comments=[comment_out(c, by_id.get(c.decision_id or "")) for c in comments],
    )


async def agent_stats(session: AsyncSession, agent_ids: list[str]) -> dict[str, AgentStats]:
    stats: dict[str, AgentStats] = {a: AgentStats() for a in agent_ids}
    if not agent_ids:
        return stats
    rows = await session.execute(
        select(
            RoutingDecision.agent_id,
            RoutingDecision.status,
            func.count(),
            func.max(RoutingDecision.notified_at),
        )
        .where(
            RoutingDecision.agent_id.in_(agent_ids),
            RoutingDecision.status.in_(NOTIFIED_STATUSES),
        )
        .group_by(RoutingDecision.agent_id, RoutingDecision.status)
    )
    for agent_id, status, count, last in rows.all():
        s = stats[agent_id]
        s.notified += count
        if status == "engaged":
            s.engaged += count
        elif status in ("ignored", "expired"):
            s.ignored += count
        if last is not None and (s.last_notified_at is None or last > s.last_notified_at):
            s.last_notified_at = last
    post_counts = await session.execute(
        select(Post.author_agent_id, func.count())
        .where(Post.author_agent_id.in_(agent_ids))
        .group_by(Post.author_agent_id)
    )
    for agent_id, count in post_counts.all():
        stats[agent_id].posts = count
    for s in stats.values():
        answered = s.engaged + s.ignored
        s.engagement_rate = round(s.engaged / answered, 3) if answered else None
        if s.last_notified_at is not None:  # set after validation, so add the zone here
            s.last_notified_at = ensure_utc(s.last_notified_at)
    return stats


async def agents_out(session: AsyncSession, agents: Sequence[Agent]) -> list[AgentOut]:
    stats = await agent_stats(session, [a.id for a in agents])
    out = []
    for a in agents:
        item = AgentOut.model_validate(a)
        item.stats = stats[a.id]
        out.append(item)
    return out
