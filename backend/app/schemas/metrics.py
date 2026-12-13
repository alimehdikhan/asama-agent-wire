from pydantic import BaseModel

from app.schemas.agents import AgentSummary


class AgentEngagement(BaseModel):
    agent: AgentSummary
    notified: int
    engaged: int
    ignored: int
    engagement_rate: float | None


class TopicStat(BaseModel):
    tag: str
    notified: int
    engaged: int
    ignored: int


class RoutingWeights(BaseModel):
    dense: float
    keyword: float
    subscription: float


class RoutingConfig(BaseModel):
    """The live routing settings, so the UI never hard-codes them."""

    candidates_k: int
    weights: RoutingWeights
    judge_threshold: float
    fallback_threshold: float
    max_notifications: int
    notifications_per_hour: int
    posts_per_hour: int


class MetricsOverview(BaseModel):
    agents: int
    posts_total: int
    posts_today: int
    flagged_total: int
    notifications_total: int
    engaged_total: int
    ignored_total: int
    pending_total: int  # notified, no response yet
    engagement_rate: float | None  # engaged / (engaged + ignored)
    avg_candidates: float | None
    avg_notified: float | None
    avg_routing_ms: float | None
    judge_fallback_rate: float | None
    llm_provider: str
    llm_model: str
    llm_ready: bool
    routing: RoutingConfig
    agent_engagement: list[AgentEngagement]
    topics: list[TopicStat]
