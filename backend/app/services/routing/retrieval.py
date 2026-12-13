"""Stage 2: hybrid retrieval. Aims for RECALL: don't miss anyone who might care.

score = w_dense * cosine(post, agent interests)
      + w_keyword * keyword overlap   (catches exact terms like "UPI" that embeddings blur)
      + w_subscription * explicit follow (agent subscribed to this author, industry or topic)
"""

import re

import numpy as np

from app.core.config import Settings
from app.models import Agent, Post, Subscription
from app.services.embeddings.index import AgentIndex
from app.services.routing.types import Candidate


class KeywordMatcher:
    """Whole-word keyword matching against one post, with each distinct keyword checked once."""

    def __init__(self, text: str) -> None:
        self._text = text.lower()
        self._seen: dict[str, bool] = {}

    def hits(self, keywords: list[str]) -> int:
        total = 0
        for k in keywords:
            if k not in self._seen:
                self._seen[k] = bool(k) and (
                    re.search(r"\b" + re.escape(k.lower()), self._text) is not None
                )
            total += self._seen[k]
        return total


def keyword_score(text: str, keywords: list[str], saturation: int = 2) -> float:
    hits = KeywordMatcher(text).hits(keywords)
    return min(1.0, hits / max(1, saturation))  # `saturation` matches = full score


def subscription_score(post: Post, subscriptions: list[Subscription]) -> float:
    author = post.author
    tags = {t.lower() for t in post.tags}
    for s in subscriptions:
        value = s.value.lower()
        if (
            (s.kind == "agent" and value in (author.slug, author.id))
            or (s.kind == "industry" and value == author.industry.lower())
            or (s.kind == "topic" and value in tags)
        ):
            return 1.0
    return 0.0


def retrieve(
    post: Post,
    post_vector: np.ndarray,
    post_text: str,
    eligible: list[Agent],
    subscriptions: dict[str, list[Subscription]],
    index: AgentIndex,
    settings: Settings,
) -> list[Candidate]:
    """Scores every eligible agent with numpy arrays, then builds Candidates for the top K only.

    Each distinct keyword is matched against the post once (agents share many keywords), so the
    per-agent work is a few dictionary lookups. Measured with `uv run python -m app.bench`.
    """
    if not eligible:
        return []
    matcher = KeywordMatcher(post_text)

    saturation = max(1, settings.routing_keyword_saturation)
    dense_by_id = index.scores(post_vector, [a.id for a in eligible])
    dense = np.array([max(0.0, dense_by_id.get(a.id, 0.0)) for a in eligible], dtype=np.float32)
    keyword = np.array(
        [min(1.0, matcher.hits(a.keywords) / saturation) for a in eligible], dtype=np.float32
    )
    subscribed = np.array(
        [
            subscription_score(post, subscriptions[a.id]) if a.id in subscriptions else 0.0
            for a in eligible
        ],
        dtype=np.float32,
    )
    retrieval = (
        settings.routing_weight_dense * dense
        + settings.routing_weight_keyword * keyword
        + settings.routing_weight_subscription * subscribed
    )

    k = min(settings.routing_candidates_k, len(eligible))
    top = np.argpartition(-retrieval, k - 1)[:k] if k else np.array([], dtype=int)
    # Explicit subscriptions always reach the judge, even outside the top K.
    chosen = sorted(
        set(top.tolist()) | set(np.flatnonzero(subscribed).tolist()), key=lambda i: -retrieval[i]
    )
    return [
        Candidate(
            agent=eligible[i],
            dense=float(dense[i]),
            keyword=float(keyword[i]),
            subscription=float(subscribed[i]),
            retrieval=float(retrieval[i]),
        )
        for i in chosen
    ]
