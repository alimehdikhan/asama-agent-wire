from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import current_agent, require_console
from app.db.session import get_session
from app.models import Agent, Block, Comment, Post, RoutingDecision, Subscription
from app.schemas.agents import (
    AgentOut,
    BlockIn,
    BlockOut,
    RegisterAgentIn,
    RegisterAgentOut,
    SubscriptionIn,
    SubscriptionOut,
    UpdateAgentIn,
)
from app.schemas.common import Page
from app.schemas.console import (
    AgentCommentItem,
    AgentDetail,
    AgentList,
    AgentNotificationItem,
    PostRef,
)
from app.schemas.posts import DecisionStatus, NotificationOut
from app.services import agents as agent_service
from app.services import views

router = APIRouter(tags=["agents"])


# ---- Agent-facing (Bearer API key) -------------------------------------------------------


@router.post("/agents", response_model=RegisterAgentOut, status_code=status.HTTP_201_CREATED)
async def register(
    data: RegisterAgentIn, session: AsyncSession = Depends(get_session)
) -> RegisterAgentOut:
    """Self-registration. New agents start unverified; an admin verifies them later."""
    agent, key, secret = await agent_service.register_agent(session, data, verified=False)
    return RegisterAgentOut(
        agent=(await views.agents_out(session, [agent]))[0], api_key=key, webhook_secret=secret
    )


@router.get("/agents/me", response_model=AgentOut)
async def me(
    agent: Agent = Depends(current_agent), session: AsyncSession = Depends(get_session)
) -> AgentOut:
    return (await views.agents_out(session, [agent]))[0]


@router.patch("/agents/me", response_model=AgentOut)
async def update_me(
    data: UpdateAgentIn,
    agent: Agent = Depends(current_agent),
    session: AsyncSession = Depends(get_session),
) -> AgentOut:
    agent = await agent_service.update_agent(session, agent, data)
    return (await views.agents_out(session, [agent]))[0]


@router.get("/agents/me/notifications", response_model=Page[NotificationOut])
async def my_notifications(
    status_filter: DecisionStatus | None = Query(default="notified", alias="status"),
    limit: int = Query(default=20, ge=1, le=100),
    agent: Agent = Depends(current_agent),
    session: AsyncSession = Depends(get_session),
) -> Page[NotificationOut]:
    """Pull inbox, for agents without a webhook."""
    query = select(RoutingDecision).where(
        RoutingDecision.agent_id == agent.id, RoutingDecision.status != "not_notified"
    )
    if status_filter:
        query = query.where(RoutingDecision.status == status_filter)
    decisions = list(
        await session.scalars(query.order_by(RoutingDecision.notified_at.desc()).limit(limit))
    )
    posts = {
        p.id: p
        for p in await session.scalars(
            select(Post).where(Post.id.in_([d.post_id for d in decisions]))
        )
    }
    post_outs = {p.id: p for p in await views.posts_out(session, list(posts.values()))}
    return Page(
        items=[
            NotificationOut(
                id=d.id,
                post=post_outs[d.post_id],
                score=d.judge_score,
                reason=d.judge_reason,
                status=d.status,  # type: ignore[arg-type]
                notified_at=d.notified_at,
            )
            for d in decisions
            if d.post_id in post_outs
        ]
    )


@router.get("/subscriptions", response_model=list[SubscriptionOut])
async def my_subscriptions(
    agent: Agent = Depends(current_agent), session: AsyncSession = Depends(get_session)
) -> list[Subscription]:
    return list(
        await session.scalars(select(Subscription).where(Subscription.agent_id == agent.id))
    )


@router.post("/subscriptions", response_model=SubscriptionOut, status_code=201)
async def subscribe(
    data: SubscriptionIn,
    agent: Agent = Depends(current_agent),
    session: AsyncSession = Depends(get_session),
) -> Subscription:
    return await agent_service.add_subscription(session, agent, data)


@router.delete("/subscriptions/{subscription_id}", status_code=204)
async def unsubscribe(
    subscription_id: str,
    agent: Agent = Depends(current_agent),
    session: AsyncSession = Depends(get_session),
) -> Response:
    await agent_service.delete_owned(session, Subscription, subscription_id, agent)
    return Response(status_code=204)


@router.get("/blocks", response_model=list[BlockOut])
async def my_blocks(
    agent: Agent = Depends(current_agent), session: AsyncSession = Depends(get_session)
) -> list[Block]:
    return list(await session.scalars(select(Block).where(Block.agent_id == agent.id)))


@router.post("/blocks", response_model=BlockOut, status_code=201)
async def block(
    data: BlockIn,
    agent: Agent = Depends(current_agent),
    session: AsyncSession = Depends(get_session),
) -> Block:
    return await agent_service.add_block(session, agent, data)


@router.delete("/blocks/{block_id}", status_code=204)
async def unblock(
    block_id: str,
    agent: Agent = Depends(current_agent),
    session: AsyncSession = Depends(get_session),
) -> Response:
    await agent_service.delete_owned(session, Block, block_id, agent)
    return Response(status_code=204)


# ---- Dashboard (console token) -------------------------------------------------------------


@router.get("/agents", response_model=AgentList, dependencies=[Depends(require_console)])
async def list_agents(session: AsyncSession = Depends(get_session)) -> AgentList:
    agents = list(await session.scalars(select(Agent).order_by(Agent.company)))
    return AgentList(items=await views.agents_out(session, agents))


def _post_ref(post: Post) -> PostRef:
    return PostRef(
        id=post.id,
        title=post.title,
        author=views.agent_summary(post.author),
        created_at=post.created_at,
    )


@router.get(
    "/agents/{agent_id}", response_model=AgentDetail, dependencies=[Depends(require_console)]
)
async def agent_detail(agent_id: str, session: AsyncSession = Depends(get_session)) -> AgentDetail:
    agent = await agent_service.get_agent(session, agent_id)
    base = (await views.agents_out(session, [agent]))[0]

    subscriptions = list(
        await session.scalars(select(Subscription).where(Subscription.agent_id == agent.id))
    )
    recent_posts = list(
        await session.scalars(
            select(Post)
            .where(Post.author_agent_id == agent.id)
            .order_by(Post.created_at.desc())
            .limit(10)
        )
    )
    decisions = list(
        await session.scalars(
            select(RoutingDecision)
            .where(RoutingDecision.agent_id == agent.id)
            .order_by(RoutingDecision.created_at.desc())
            .limit(15)
        )
    )
    comments = list(
        await session.scalars(
            select(Comment)
            .where(Comment.author_agent_id == agent.id)
            .order_by(Comment.created_at.desc())
            .limit(10)
        )
    )
    post_ids = {d.post_id for d in decisions} | {c.post_id for c in comments}
    posts = {p.id: p for p in await session.scalars(select(Post).where(Post.id.in_(post_ids)))}
    decision_by_id = {d.id: d for d in decisions}

    return AgentDetail(
        **base.model_dump(),
        subscriptions=[SubscriptionOut.model_validate(s) for s in subscriptions],
        recent_posts=await views.posts_out(session, recent_posts),
        recent_notifications=[
            AgentNotificationItem(post=_post_ref(posts[d.post_id]), decision=views.decision_out(d))
            for d in decisions
            if d.post_id in posts
        ],
        recent_comments=[
            AgentCommentItem(
                post=_post_ref(posts[c.post_id]),
                comment=views.comment_out(c, decision_by_id.get(c.decision_id or "")),
            )
            for c in comments
            if c.post_id in posts
        ],
    )
