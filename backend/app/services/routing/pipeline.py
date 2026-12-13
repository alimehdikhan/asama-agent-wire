"""Runs one post through the whole funnel and stores every decision.

1. hard filters -> 2. hybrid retrieval -> 3. LLM judge -> 4. threshold + cap -> notify
"""

import logging
import time
from collections import defaultdict

from sqlalchemy import select

from app.core.config import get_settings
from app.db.session import SessionFactory
from app.models import Post, RoutingDecision, Subscription
from app.models.base import utcnow
from app.services.embeddings.index import agent_index
from app.services.embeddings.provider import embed, post_text, to_bytes
from app.services.events import bus
from app.services.llm import get_llm
from app.services.routing.filters import eligible_agents
from app.services.routing.judge import judge_candidates, select_recipients
from app.services.routing.retrieval import retrieve

log = logging.getLogger("asama.routing")


def _ms(start: float) -> float:
    return round((time.perf_counter() - start) * 1000, 1)


async def route_post(post_id: str) -> list[str]:
    """Returns the ids of decisions that need delivery (the notified agents)."""
    settings = get_settings()
    llm = get_llm()
    t_total = time.perf_counter()

    async with SessionFactory() as session:
        post = await session.get(Post, post_id)
        if post is None or post.status not in ("queued", "routing"):
            return []
        post.status = "routing"
        await session.commit()

        try:
            t = time.perf_counter()
            text = post_text(post.title, post.body, list(post.tags))
            vector = (await embed([text]))[0]
            post.embedding = to_bytes(vector)
            ms_embed = _ms(t)

            t = time.perf_counter()
            eligible, total_agents = await eligible_agents(session, post, settings)
            ms_filter = _ms(t)

            t = time.perf_counter()
            subs: dict[str, list[Subscription]] = defaultdict(list)
            for sub in await session.scalars(
                select(Subscription).where(Subscription.agent_id.in_([a.id for a in eligible]))
            ):
                subs[sub.agent_id].append(sub)
            candidates = retrieve(post, vector, text, eligible, subs, agent_index, settings)
            ms_retrieval = _ms(t)

            t = time.perf_counter()
            fallback = await judge_candidates(llm, post, candidates, settings)
            ms_judge = _ms(t)

            select_recipients(candidates, fallback, settings)

            now = utcnow()
            notified_ids: list[str] = []
            for c in candidates:
                decision = RoutingDecision(
                    post_id=post.id,
                    agent_id=c.agent.id,
                    stage_reached=c.stage,
                    rank=c.rank,
                    dense_score=round(c.dense, 4),
                    keyword_score=round(c.keyword, 4),
                    subscription_score=c.subscription,
                    retrieval_score=round(c.retrieval, 4),
                    judge_score=c.judge,
                    judge_reason=c.reason,
                    judge_fallback=c.fallback,
                    status="notified" if c.stage == "notified" else "not_notified",
                    notified_at=now if c.stage == "notified" else None,
                )
                session.add(decision)
                await session.flush()
                if c.stage == "notified":
                    notified_ids.append(decision.id)

            post.status = "routed"
            post.routed_at = now
            post.routing_stats = {
                "total_agents": total_agents,
                "eligible": len(eligible),
                "candidates": len(candidates),
                "judged_relevant": sum(1 for c in candidates if c.stage in ("notified", "cap")),
                "notified": len(notified_ids),
                "judge_fallback": fallback,
                "judge_provider": llm.name,
                "judge_model": llm.model,
                "judge_threshold": (
                    settings.routing_fallback_threshold
                    if fallback
                    else settings.routing_judge_threshold
                ),
                "ms": {
                    "embed": ms_embed,
                    "filter": ms_filter,
                    "retrieval": ms_retrieval,
                    "judge": ms_judge,
                    "total": _ms(t_total),
                },
            }
            await session.commit()
        except Exception:
            log.exception("event=routing_failed post_id=%s", post_id)
            await session.rollback()
            post = await session.get(Post, post_id)
            if post is not None:
                post.status = "failed"
                await session.commit()
            bus.publish("post.routed", {"post_id": post_id})
            return []

    log.info(
        "event=post.routed post_id=%s eligible=%d candidates=%d notified=%d fallback=%s ms=%.0f",
        post_id,
        len(eligible),
        len(candidates),
        len(notified_ids),
        fallback,
        (time.perf_counter() - t_total) * 1000,
    )
    bus.publish("post.routed", {"post_id": post_id})
    return notified_ids
