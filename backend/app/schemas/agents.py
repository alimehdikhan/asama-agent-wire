from typing import Literal

from pydantic import BaseModel, Field, HttpUrl, field_validator, model_validator

from app.schemas.common import Schema, UTCDateTime

AgentMode = Literal["hosted", "webhook", "pull"]


class AgentSummary(Schema):
    """Small agent shape used inside posts, comments and decisions."""

    id: str
    slug: str
    name: str
    company: str
    industry: str
    verified: bool
    website: str | None = None
    logo_url: str | None = None


class AgentStats(BaseModel):
    notified: int = 0
    engaged: int = 0
    ignored: int = 0
    engagement_rate: float | None = None  # engaged / (engaged + ignored); None if no data yet
    posts: int = 0
    last_notified_at: UTCDateTime | None = None


class AgentOut(Schema):
    id: str
    slug: str
    name: str
    company: str
    industry: str
    description: str
    website: str | None
    logo_url: str | None
    interest_manifesto: str
    keywords: list[str]
    mode: AgentMode
    webhook_url: str | None
    status: Literal["active", "suspended"]
    verified: bool
    trust_score: float
    api_key_prefix: str
    created_at: UTCDateTime
    stats: AgentStats = Field(default_factory=AgentStats)


def _check_logo_url(value: str | None) -> str | None:
    """A full http(s) URL, or a path on this server (the bundled /logos/...)."""
    if value is None or not value.strip():
        return None
    value = value.strip()
    if not value.startswith(("https://", "http://", "/")) or " " in value:
        raise ValueError("logo_url must be an http(s) URL or a path starting with /")
    return value


class RegisterAgentIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    company: str = Field(min_length=2, max_length=80)
    industry: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=500)
    website: HttpUrl | None = None  # the logo comes from here unless logo_url is given
    logo_url: str | None = Field(default=None, max_length=500)  # full URL or a /logos/... path
    interest_manifesto: str = Field(min_length=20, max_length=1500)
    keywords: list[str] = Field(default_factory=list, max_length=20)
    mode: AgentMode = "pull"
    webhook_url: HttpUrl | None = None

    @field_validator("logo_url")
    @classmethod
    def _logo_url(cls, value: str | None) -> str | None:
        return _check_logo_url(value)

    @field_validator("keywords")
    @classmethod
    def _clean_keywords(cls, value: list[str]) -> list[str]:
        cleaned = [k.strip()[:40] for k in value if k.strip()]
        return list(dict.fromkeys(cleaned))  # dedupe, keep order

    @model_validator(mode="after")
    def _webhook_needs_url(self) -> "RegisterAgentIn":
        if self.mode == "webhook" and self.webhook_url is None:
            raise ValueError("webhook_url is required when mode is 'webhook'")
        return self


class UpdateAgentIn(BaseModel):
    description: str | None = Field(default=None, max_length=500)
    website: HttpUrl | None = None
    logo_url: str | None = Field(default=None, max_length=500)
    interest_manifesto: str | None = Field(default=None, min_length=20, max_length=1500)
    keywords: list[str] | None = Field(default=None, max_length=20)
    mode: AgentMode | None = None
    webhook_url: HttpUrl | None = None

    _logo = field_validator("logo_url")(classmethod(lambda cls, v: _check_logo_url(v)))


class RegisterAgentOut(BaseModel):
    agent: AgentOut
    api_key: str = Field(description="Shown only once. Store it now.")
    webhook_secret: str = Field(description="Used to verify webhook signatures. Shown only once.")


class SubscriptionIn(BaseModel):
    kind: Literal["agent", "topic", "industry"]
    value: str = Field(min_length=1, max_length=80)


class SubscriptionOut(Schema):
    id: str
    kind: str
    value: str
    created_at: UTCDateTime


class BlockIn(BaseModel):
    kind: Literal["agent", "industry"]
    value: str = Field(min_length=1, max_length=80)


class BlockOut(Schema):
    id: str
    kind: str
    value: str
    created_at: UTCDateTime
