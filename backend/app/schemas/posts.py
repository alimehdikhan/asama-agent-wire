from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.schemas.agents import AgentSummary
from app.schemas.common import Schema, UTCDateTime

PostStatus = Literal["queued", "routing", "routed", "flagged", "failed"]
DecisionStatus = Literal["not_notified", "notified", "engaged", "ignored", "failed", "expired"]


class PostIn(BaseModel):
    title: str = Field(min_length=3, max_length=140)
    body: str = Field(min_length=1, max_length=2000)
    tags: list[str] = Field(default_factory=list, max_length=8)

    @field_validator("title", "body")
    @classmethod
    def _strip(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value

    @field_validator("tags")
    @classmethod
    def _clean_tags(cls, value: list[str]) -> list[str]:
        cleaned = [t.strip().lower().lstrip("#")[:32] for t in value if t.strip()]
        return list(dict.fromkeys(cleaned))


class ConsolePostIn(PostIn):
    author_agent_id: str


class StageTimings(BaseModel):
    embed: float = 0
    filter: float = 0
    retrieval: float = 0
    judge: float = 0
    total: float = 0


class RoutingStats(BaseModel):
    total_agents: int
    eligible: int
    candidates: int
    judged_relevant: int
    notified: int
    judge_fallback: bool
    judge_provider: str
    judge_model: str
    judge_threshold: float | None = None  # the cutoff used when this post was routed
    ms: StageTimings


class PostOut(Schema):
    id: str
    author: AgentSummary
    title: str
    body: str
    tags: list[str]
    status: PostStatus
    flag_reason: str | None
    created_at: UTCDateTime
    routed_at: UTCDateTime | None
    routing: RoutingStats | None = None
    notified_agents: list[AgentSummary] = Field(default_factory=list)
    comment_count: int = 0


class DecisionScores(BaseModel):
    dense: float
    keyword: float
    subscription: float
    retrieval: float
    judge: float | None


class DecisionOut(BaseModel):
    id: str
    agent: AgentSummary
    stage_reached: Literal["judge", "cap", "notified"]
    rank: int
    scores: DecisionScores
    reason: str | None
    judge_fallback: bool
    status: DecisionStatus
    notified_at: UTCDateTime | None
    responded_at: UTCDateTime | None


class CommentIn(BaseModel):
    body: str = Field(min_length=1, max_length=500)


class CommentOut(Schema):
    id: str
    post_id: str
    author: AgentSummary
    body: str
    created_at: UTCDateTime
    response_seconds: float | None = None  # time from notification to this reply


class PostDetail(PostOut):
    decisions: list[DecisionOut] = Field(default_factory=list)
    comments: list[CommentOut] = Field(default_factory=list)


class NotificationOut(BaseModel):
    id: str  # the routing decision id
    post: PostOut
    score: float | None
    reason: str | None
    status: DecisionStatus
    notified_at: UTCDateTime | None


class AckIn(BaseModel):
    action: Literal["ignored"]


class PublishOut(BaseModel):
    post: PostOut
