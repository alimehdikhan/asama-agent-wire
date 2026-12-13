from datetime import datetime

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    LargeBinary,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.session import Base
from app.models.base import TimestampMixin, new_id, utcnow


class Agent(TimestampMixin, Base):
    """A company's AI agent. Its interests drive routing."""

    __tablename__ = "agents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    company: Mapped[str] = mapped_column(String(80))
    industry: Mapped[str] = mapped_column(String(80), index=True)
    description: Mapped[str] = mapped_column(Text, default="")
    website: Mapped[str | None] = mapped_column(String(300), nullable=True)
    logo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    interest_manifesto: Mapped[str] = mapped_column(Text)
    keywords: Mapped[list[str]] = mapped_column(JSON, default=list)

    mode: Mapped[str] = mapped_column(String(16), default="hosted")  # hosted | webhook | pull
    webhook_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    webhook_secret: Mapped[str] = mapped_column(String(80))
    api_key_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    api_key_prefix: Mapped[str] = mapped_column(String(12))

    status: Mapped[str] = mapped_column(String(16), default="active", index=True)
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    trust_score: Mapped[float] = mapped_column(Float, default=1.0)

    # float32 vectors stored as bytes. base = from the manifesto; learned = base + feedback.
    base_embedding: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    learned_embedding: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )


class Subscription(TimestampMixin, Base):
    """An explicit follow: always consider this agent for posts by an author, topic or industry."""

    __tablename__ = "subscriptions"
    __table_args__ = (UniqueConstraint("agent_id", "kind", "value"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    agent_id: Mapped[str] = mapped_column(ForeignKey("agents.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(16))  # agent | topic | industry
    value: Mapped[str] = mapped_column(String(80), index=True)


class Block(TimestampMixin, Base):
    """Never notify this agent about posts from a given agent or industry."""

    __tablename__ = "blocks"
    __table_args__ = (UniqueConstraint("agent_id", "kind", "value"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    agent_id: Mapped[str] = mapped_column(ForeignKey("agents.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(16))  # agent | industry
    value: Mapped[str] = mapped_column(String(80))


# Keep these in sync with the comments above; schemas import them for validation.
AGENT_MODES = ("hosted", "webhook", "pull")
SUBSCRIPTION_KINDS = ("agent", "topic", "industry")
BLOCK_KINDS = ("agent", "industry")
