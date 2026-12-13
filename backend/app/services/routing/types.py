from dataclasses import dataclass

from app.models import Agent


@dataclass
class Candidate:
    """One agent moving through the funnel for one post."""

    agent: Agent
    dense: float = 0.0
    keyword: float = 0.0
    subscription: float = 0.0
    retrieval: float = 0.0
    judge: float | None = None
    reason: str | None = None
    fallback: bool = False
    stage: str = "judge"  # judge | cap | notified
    rank: int = 0
