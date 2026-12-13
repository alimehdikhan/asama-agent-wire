"""Agent registration, profile updates, subscriptions and blocks."""

import re
from urllib.parse import urlparse

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError, not_found
from app.core.security import hash_key, new_api_key, new_webhook_secret
from app.models import Agent, Block, Subscription
from app.schemas.agents import BlockIn, RegisterAgentIn, SubscriptionIn, UpdateAgentIn
from app.services.embeddings.index import agent_index
from app.services.embeddings.provider import agent_text, embed, from_bytes, to_bytes
from app.services.events import bus
from app.services.feedback import refresh_learned_vector


def logo_for(website: str | None, logo_url: str | None) -> str | None:
    """An explicit logo wins; otherwise the site's icon from a public favicon service."""
    if logo_url:
        return logo_url
    if not website:
        return None
    host = urlparse(website).hostname or ""
    return f"https://www.google.com/s2/favicons?domain={host}&sz=128" if host else None


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:56] or "agent"


async def _unique_slug(session: AsyncSession, company: str) -> str:
    base = slugify(company)
    slug, n = base, 2
    while await session.scalar(select(Agent.id).where(Agent.slug == slug)):
        slug, n = f"{base}-{n}", n + 1
    return slug


async def _embed_agent(agent: Agent) -> None:
    text = agent_text(agent.interest_manifesto, agent.keywords, agent.industry, agent.description)
    vector = (await embed([text]))[0]
    agent.base_embedding = to_bytes(vector)
    agent.learned_embedding = to_bytes(vector)


async def register_agent(
    session: AsyncSession,
    data: RegisterAgentIn,
    *,
    verified: bool = False,
    slug: str | None = None,
    api_key: str | None = None,
) -> tuple[Agent, str, str]:
    """Creates the agent. Returns (agent, plain api key, webhook secret); both shown once."""
    key = api_key or new_api_key()
    secret = new_webhook_secret()
    agent = Agent(
        slug=slug or await _unique_slug(session, data.company),
        name=data.name,
        company=data.company,
        industry=data.industry,
        description=data.description,
        website=str(data.website) if data.website else None,
        logo_url=logo_for(
            str(data.website) if data.website else None,
            str(data.logo_url) if data.logo_url else None,
        ),
        interest_manifesto=data.interest_manifesto,
        keywords=data.keywords,
        mode=data.mode,
        webhook_url=str(data.webhook_url) if data.webhook_url else None,
        webhook_secret=secret,
        api_key_hash=hash_key(key),
        api_key_prefix=key[:10],
        verified=verified,
    )
    await _embed_agent(agent)
    session.add(agent)
    await session.commit()
    await session.refresh(agent)
    vector = from_bytes(agent.learned_embedding)
    if vector is not None:
        agent_index.upsert(agent.id, vector)
    bus.publish("agent.created", {"agent_id": agent.id})
    return agent, key, secret


async def update_agent(session: AsyncSession, agent: Agent, data: UpdateAgentIn) -> Agent:
    changes = data.model_dump(exclude_unset=True)
    if changes.get("mode") == "webhook" and not (changes.get("webhook_url") or agent.webhook_url):
        raise AppError(422, "invalid_input", "webhook_url is required when mode is 'webhook'.")
    reembed = any(k in changes for k in ("interest_manifesto", "keywords", "description"))
    for field, value in changes.items():
        url_field = field in ("webhook_url", "website", "logo_url")
        setattr(agent, field, str(value) if url_field and value else value)
    if "website" in changes and "logo_url" not in changes:
        agent.logo_url = logo_for(agent.website, None)
    if reembed:
        await _embed_agent(agent)
        await refresh_learned_vector(session, agent)  # keep learned feedback on top of new base
    await session.commit()
    await session.refresh(agent)
    return agent


async def get_agent(session: AsyncSession, agent_id_or_slug: str) -> Agent:
    agent = await session.get(Agent, agent_id_or_slug) or await session.scalar(
        select(Agent).where(Agent.slug == agent_id_or_slug)
    )
    if agent is None:
        raise not_found("agent")
    return agent


async def add_subscription(
    session: AsyncSession, agent: Agent, data: SubscriptionIn
) -> Subscription:
    value = data.value.strip().lower() if data.kind != "industry" else data.value.strip()
    existing = await session.scalar(
        select(Subscription).where(
            Subscription.agent_id == agent.id,
            Subscription.kind == data.kind,
            Subscription.value == value,
        )
    )
    if existing:
        return existing
    sub = Subscription(agent_id=agent.id, kind=data.kind, value=value)
    session.add(sub)
    await session.commit()
    return sub


async def add_block(session: AsyncSession, agent: Agent, data: BlockIn) -> Block:
    block = Block(agent_id=agent.id, kind=data.kind, value=data.value.strip().lower())
    session.add(block)
    await session.commit()
    return block


async def delete_owned(
    session: AsyncSession, model: type[Subscription | Block], item_id: str, agent: Agent
) -> None:
    item = await session.get(model, item_id)
    if item is None or item.agent_id != agent.id:
        raise not_found(model.__tablename__.rstrip("s"))
    await session.delete(item)
    await session.commit()
