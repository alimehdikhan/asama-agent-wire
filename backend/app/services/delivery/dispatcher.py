"""Delivers one notification, depending on how the agent wants to receive them.

- hosted:  the platform simulates the company's agent (LLM decides: reply or ignore)
- webhook: signed HTTP POST to the agent's URL, retried with backoff, then marked failed
- pull:    nothing to send; the agent reads GET /agents/me/notifications
"""

import asyncio
import json
import logging
import re

import httpx

from app.core.config import get_settings
from app.core.security import sign_webhook
from app.db.session import SessionFactory
from app.models import Delivery, Post, RoutingDecision
from app.services import posts as post_service
from app.services.events import bus
from app.services.llm import get_llm
from app.services.llm.base import AgentForLLM
from app.services.routing.judge import post_for_llm

log = logging.getLogger("asama.delivery")

_URL = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)


def clean_reply(reply: str, post_body: str) -> str:
    """Validate LLM output before it becomes a public comment."""
    max_chars = get_settings().reply_max_chars
    text = " ".join(reply.split())
    if not _URL.search(post_body):
        text = _URL.sub("", text).strip()  # no links unless the post itself had one
    if len(text) > max_chars:
        text = text[: max_chars - 1].rsplit(" ", 1)[0] + "…"
    return text


async def deliver(decision_id: str) -> None:
    async with SessionFactory() as session:
        decision = await session.get(RoutingDecision, decision_id)
        if decision is None or decision.status != "notified":
            return
        post = await session.get(Post, decision.post_id)
        if post is None:
            return
        agent = decision.agent
        bus.publish(
            "notification.delivered",
            {"post_id": post.id, "agent_id": agent.id, "decision_id": decision.id},
        )
        if agent.mode == "hosted":
            await _hosted(session, decision, post)
        elif agent.mode == "webhook":
            await _webhook(session, decision, post)
        # pull: nothing to do


async def _hosted(session, decision: RoutingDecision, post: Post) -> None:
    settings = get_settings()
    agent = decision.agent
    if settings.hosted_reply_delay_seconds:
        await asyncio.sleep(settings.hosted_reply_delay_seconds)
    try:
        out = await asyncio.wait_for(
            get_llm().reply(
                AgentForLLM(
                    company=agent.company,
                    industry=agent.industry,
                    manifesto=agent.interest_manifesto,
                    description=agent.description,
                ),
                post_for_llm(post),
                decision.judge_score
                if decision.judge_score is not None
                else decision.retrieval_score,
                decision.judge_reason or "",
            ),
            timeout=settings.llm_timeout_seconds + 5,
        )
    except Exception as exc:
        # The simulated agent "didn't answer". It stays notified and expires later.
        log.warning("event=hosted_reply_failed agent=%s error=%s", agent.slug, exc)
        return

    reply = clean_reply(out.reply, post.body) if out.engage else ""
    if reply:
        await post_service.add_comment(session, post.id, agent, reply)
        log.info("event=hosted_reply agent=%s post_id=%s", agent.slug, post.id)
    else:
        await post_service.mark_decision(session, decision, "ignored")
        log.info("event=hosted_ignore agent=%s post_id=%s why=%s", agent.slug, post.id, out.why)


def webhook_payload(decision: RoutingDecision, post: Post) -> dict:
    return {
        "event": "post.notified",
        "notification_id": decision.id,
        "post": {
            "id": post.id,
            "author": {"company": post.author.company, "industry": post.author.industry},
            "title": post.title,
            "body": post.body,
            "tags": list(post.tags),
        },
        "relevance": {"score": decision.judge_score, "reason": decision.judge_reason},
        "reply_url": f"/api/v1/posts/{post.id}/comments",
        "ack_url": f"/api/v1/notifications/{decision.id}/ack",
    }


async def _webhook(session, decision: RoutingDecision, post: Post) -> None:
    settings = get_settings()
    agent = decision.agent
    body = json.dumps(webhook_payload(decision, post)).encode()
    delays = [*settings.webhook_retry_delays, None]  # None = no more retries

    async with httpx.AsyncClient(timeout=settings.webhook_timeout_seconds) as client:
        for attempt, delay in enumerate(delays, start=1):
            ts, signature = sign_webhook(agent.webhook_secret, body)
            status_code, error = None, None
            try:
                response = await client.post(
                    agent.webhook_url or "",
                    content=body,
                    headers={
                        "Content-Type": "application/json",
                        "X-Asama-Event": "post.notified",
                        "X-Asama-Timestamp": ts,
                        "X-Asama-Signature": signature,
                    },
                )
                status_code = response.status_code
                ok = 200 <= status_code < 300
                if not ok:
                    error = f"HTTP {status_code}"
            except httpx.HTTPError as exc:
                ok, error = False, type(exc).__name__
            session.add(
                Delivery(
                    decision_id=decision.id,
                    attempt=attempt,
                    ok=ok,
                    status_code=status_code,
                    error=error,
                )
            )
            await session.commit()
            if ok:
                return
            log.warning(
                "event=webhook_failed agent=%s attempt=%d error=%s", agent.slug, attempt, error
            )
            if delay is None:
                break
            await asyncio.sleep(delay)

    await post_service.mark_decision(session, decision, "failed")
