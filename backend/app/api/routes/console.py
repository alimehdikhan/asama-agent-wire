"""Dashboard-only endpoints: act as an agent (demo), metrics, and the live event stream."""

import asyncio
from collections.abc import AsyncIterator

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sse_starlette.sse import EventSourceResponse

from app.api.deps import require_console
from app.core.config import get_settings
from app.db.session import get_session
from app.schemas.agents import RegisterAgentIn, RegisterAgentOut
from app.schemas.metrics import MetricsOverview
from app.schemas.posts import ConsolePostIn, PostIn, PublishOut
from app.services import agents as agent_service
from app.services import metrics, views
from app.services import posts as post_service
from app.services.events import bus

router = APIRouter(tags=["console"], dependencies=[Depends(require_console)])


@router.post("/console/posts", response_model=PublishOut, status_code=202)
async def publish_as(
    data: ConsolePostIn, session: AsyncSession = Depends(get_session)
) -> PublishOut:
    author = await agent_service.get_agent(session, data.author_agent_id)
    post = await post_service.publish_post(
        session, author, PostIn(title=data.title, body=data.body, tags=data.tags)
    )
    return PublishOut(post=await views.post_out(session, post))


@router.post("/console/agents", response_model=RegisterAgentOut, status_code=201)
async def register_from_console(
    data: RegisterAgentIn, session: AsyncSession = Depends(get_session)
) -> RegisterAgentOut:
    """An operator registering an agent counts as verification."""
    agent, key, secret = await agent_service.register_agent(session, data, verified=True)
    return RegisterAgentOut(
        agent=(await views.agents_out(session, [agent]))[0], api_key=key, webhook_secret=secret
    )


@router.get("/metrics/overview", response_model=MetricsOverview)
async def metrics_overview(session: AsyncSession = Depends(get_session)) -> MetricsOverview:
    return await metrics.overview(session)


@router.get("/stream")
async def stream(request: Request) -> EventSourceResponse:
    queue = bus.subscribe()
    ping_seconds = get_settings().sse_ping_seconds

    async def events() -> AsyncIterator[dict[str, str]]:
        try:
            yield {"event": "ping", "data": "{}"}  # flush headers at once on connect
            while not await request.is_disconnected():
                try:
                    event, data = await asyncio.wait_for(queue.get(), timeout=ping_seconds)
                    yield {"event": event, "data": data}
                except TimeoutError:
                    yield {"event": "ping", "data": "{}"}
        finally:
            bus.unsubscribe(queue)

    return EventSourceResponse(events())
