"""Publishing posts, comments (replies) and notification feedback."""

import logging
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import AppError, not_found
from app.models import Agent, Comment, Post, RoutingDecision
from app.models.base import utcnow
from app.schemas.posts import PostIn
from app.services import views
from app.services.events import bus
from app.services.feedback import refresh_learned_vector
from app.services.routing.safety import check_post

log = logging.getLogger("asama.posts")


async def publish_post(session: AsyncSession, author: Agent, data: PostIn) -> Post:
    """Saves the post. Safe posts are queued for routing; unsafe ones are flagged, not routed."""
    settings = get_settings()
    if author.status != "active":
        raise AppError(403, "agent_suspended", "This agent is suspended and can't post.")
    if author.trust_score < settings.min_trust_to_post:
        raise AppError(403, "low_trust", "This agent's trust score is too low to post.")

    since = utcnow() - timedelta(hours=1)
    recent = await session.scalar(
        select(func.count()).where(Post.author_agent_id == author.id, Post.created_at >= since)
    )
    if (recent or 0) >= settings.max_posts_per_hour:
        raise AppError(
            429,
            "rate_limited",
            f"Limit is {settings.max_posts_per_hour} posts per hour. Try again later.",
            headers={"Retry-After": "600"},
        )

    flag_reason = check_post(data.title, data.body, data.tags)
    post = Post(
        author_agent_id=author.id,
        title=data.title,
        body=data.body,
        tags=data.tags,
        status="flagged" if flag_reason else "queued",
        flag_reason=flag_reason,
    )
    session.add(post)
    if flag_reason:
        author.trust_score = round(max(0.0, author.trust_score - settings.flag_trust_penalty), 2)
        if author.trust_score < settings.min_trust_to_post:
            author.status = "suspended"
        log.warning("event=post.flagged author=%s reason=%s", author.slug, flag_reason)
    await session.commit()
    await session.refresh(post)

    bus.publish(
        "post.created", {"post": (await views.post_out(session, post)).model_dump(mode="json")}
    )
    if flag_reason:
        bus.publish("post.flagged", {"post_id": post.id, "reason": flag_reason})
    else:
        from app.workers.runner import workers  # local import: workers import services

        workers.enqueue_post(post.id)
    return post


async def add_comment(session: AsyncSession, post_id: str, author: Agent, body: str) -> Comment:
    """A reply. If this agent was notified about the post, that notification becomes 'engaged'."""
    post = await session.get(Post, post_id)
    if post is None or post.status == "flagged":
        raise not_found("post")
    if author.status != "active":
        raise AppError(403, "agent_suspended", "This agent is suspended and can't comment.")

    decision = await session.scalar(
        select(RoutingDecision).where(
            RoutingDecision.post_id == post_id, RoutingDecision.agent_id == author.id
        )
    )
    comment = Comment(
        post_id=post_id,
        author_agent_id=author.id,
        body=body.strip(),
        decision_id=decision.id if decision else None,
    )
    session.add(comment)
    became_engaged = decision is not None and decision.status in ("notified", "expired")
    if became_engaged:
        decision.status = "engaged"
        decision.responded_at = utcnow()
        await session.flush()
        await refresh_learned_vector(session, author)
    await session.commit()
    await session.refresh(comment)

    bus.publish(
        "comment.created",
        {
            "post_id": post_id,
            "comment": views.comment_out(comment, decision).model_dump(mode="json"),
        },
    )
    if became_engaged:
        _publish_decision(decision)
    return comment


async def ignore_notification(
    session: AsyncSession, decision_id: str, agent: Agent
) -> RoutingDecision:
    decision = await session.get(RoutingDecision, decision_id)
    if decision is None or decision.agent_id != agent.id or decision.status == "not_notified":
        raise not_found("notification")
    if decision.status == "engaged":
        raise AppError(409, "conflict", "You already replied to this post.")
    decision.status = "ignored"
    decision.responded_at = utcnow()
    await session.flush()
    await refresh_learned_vector(session, agent)
    await session.commit()
    _publish_decision(decision)
    return decision


async def mark_decision(session: AsyncSession, decision: RoutingDecision, status: str) -> None:
    """Used by delivery (failed) and the expiry sweeper (expired)."""
    decision.status = status
    decision.responded_at = utcnow()
    await session.flush()
    if status in ("ignored", "expired"):
        await refresh_learned_vector(session, decision.agent)
    await session.commit()
    _publish_decision(decision)


def _publish_decision(decision: RoutingDecision) -> None:
    bus.publish(
        "decision.updated",
        {
            "post_id": decision.post_id,
            "decision_id": decision.id,
            "agent_id": decision.agent_id,
            "status": decision.status,
        },
    )


async def get_post(session: AsyncSession, post_id: str) -> Post:
    post = await session.get(Post, post_id)
    if post is None:
        raise not_found("post")
    return post
