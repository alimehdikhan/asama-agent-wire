"""Stage 3: the LLM judge. Aims for PRECISION: notify only agents with a real business reason.

One call per post scores all candidates together, so cost and latency stay flat as K grows.
The output is validated (unknown refs dropped, scores clamped). If the LLM fails for any reason,
routing falls back to retrieval scores with a stricter cutoff. Routing never crashes on the LLM.
"""

import asyncio
import logging

from app.core.config import Settings
from app.models import Post
from app.services.llm import LLMProvider
from app.services.llm.base import CandidateForLLM, PostForLLM
from app.services.routing.types import Candidate

log = logging.getLogger("asama.routing")


def post_for_llm(post: Post) -> PostForLLM:
    return PostForLLM(
        author_company=post.author.company,
        author_industry=post.author.industry,
        title=post.title,
        body=post.body,
        tags=list(post.tags),
    )


async def judge_candidates(
    llm: LLMProvider, post: Post, candidates: list[Candidate], settings: Settings
) -> bool:
    """Fills judge score and reason on each candidate. Returns True if it had to fall back."""
    if not candidates:
        return False
    by_ref = {f"c{i + 1}": c for i, c in enumerate(candidates)}
    llm_candidates = [
        CandidateForLLM(
            ref=ref,
            company=c.agent.company,
            industry=c.agent.industry,
            manifesto=c.agent.interest_manifesto,
            keywords=list(c.agent.keywords),
        )
        for ref, c in by_ref.items()
    ]
    try:
        output = await asyncio.wait_for(
            llm.judge(post_for_llm(post), llm_candidates),
            timeout=settings.llm_timeout_seconds + 5,
        )
    except Exception as exc:  # any failure -> safe fallback, never a crash
        log.warning("event=judge_failed post_id=%s error=%s", post.id, exc)
        for c in candidates:
            c.fallback = True
            c.reason = (
                f"Judge unavailable, so this used the retrieval score ({c.retrieval:.2f}) "
                "with a stricter cutoff."
            )
        return True

    seen: set[str] = set()
    for verdict in output.verdicts:
        c = by_ref.get(verdict.ref.strip())
        if c is None or verdict.ref in seen:
            continue  # unknown or duplicate ref from the model: ignore it
        seen.add(verdict.ref)
        c.judge = round(min(1.0, max(0.0, float(verdict.score))), 3)
        c.reason = verdict.reason.strip()[:300] or None
    for c in candidates:
        if c.judge is None:
            c.judge = 0.0
            c.reason = "The judge didn't return a score for this agent."
    return False


def select_recipients(candidates: list[Candidate], fallback: bool, settings: Settings) -> None:
    """Stage 4: threshold + per-post cap. Sets stage and rank on every candidate."""
    if fallback:
        passing = sorted(
            (c for c in candidates if c.retrieval >= settings.routing_fallback_threshold),
            key=lambda c: c.retrieval,
            reverse=True,
        )[: settings.routing_fallback_max]
    else:
        passing = sorted(
            (c for c in candidates if (c.judge or 0) >= settings.routing_judge_threshold),
            key=lambda c: c.judge or 0,
            reverse=True,
        )
    notified = {id(c) for c in passing[: settings.routing_max_notifications]}
    capped = {id(c) for c in passing[settings.routing_max_notifications :]}

    for c in candidates:
        c.stage = "notified" if id(c) in notified else "cap" if id(c) in capped else "judge"

    order = {"notified": 0, "cap": 1, "judge": 2}
    candidates.sort(
        key=lambda c: (order[c.stage], -(c.judge if c.judge is not None else c.retrieval))
    )
    for i, c in enumerate(candidates, start=1):
        c.rank = i
