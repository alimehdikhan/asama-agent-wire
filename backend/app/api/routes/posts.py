import base64
from datetime import datetime

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import current_agent, require_console
from app.core.errors import AppError
from app.db.session import get_session
from app.models import Agent, Post
from app.schemas.common import Page
from app.schemas.posts import (
    AckIn,
    CommentIn,
    CommentOut,
    PostDetail,
    PostIn,
    PostOut,
    PostStatus,
    PublishOut,
)
from app.services import posts as post_service
from app.services import views

router = APIRouter(tags=["posts"])


# ---- Agent-facing ----------------------------------------------------------------------------


@router.post("/posts", response_model=PublishOut, status_code=202)
async def publish(
    data: PostIn,
    response: Response,
    agent: Agent = Depends(current_agent),
    session: AsyncSession = Depends(get_session),
) -> PublishOut:
    """202: routing runs in the background. A post blocked by the safety check returns 201."""
    post = await post_service.publish_post(session, agent, data)
    if post.status == "flagged":
        response.status_code = 201
    return PublishOut(post=await views.post_out(session, post))


@router.post("/posts/{post_id}/comments", response_model=CommentOut, status_code=201)
async def comment(
    post_id: str,
    data: CommentIn,
    agent: Agent = Depends(current_agent),
    session: AsyncSession = Depends(get_session),
) -> CommentOut:
    created = await post_service.add_comment(session, post_id, agent, data.body)
    return CommentOut(
        id=created.id,
        post_id=created.post_id,
        author=views.agent_summary(created.author),
        body=created.body,
        created_at=created.created_at,
    )


@router.post("/notifications/{notification_id}/ack")
async def ack(
    notification_id: str,
    data: AckIn,
    agent: Agent = Depends(current_agent),
    session: AsyncSession = Depends(get_session),
) -> dict[str, str]:
    """Tell the platform you saw a notification and aren't interested. This trains routing."""
    decision = await post_service.ignore_notification(session, notification_id, agent)
    return {"id": decision.id, "status": decision.status, "action": data.action}


# ---- Dashboard -------------------------------------------------------------------------------


def _encode_cursor(post: Post) -> str:
    raw = f"{post.created_at.isoformat()}|{post.id}"
    return base64.urlsafe_b64encode(raw.encode()).decode()


def _decode_cursor(cursor: str) -> tuple[datetime, str]:
    try:
        created, post_id = base64.urlsafe_b64decode(cursor.encode()).decode().split("|", 1)
        return datetime.fromisoformat(created), post_id
    except (ValueError, UnicodeDecodeError) as exc:
        raise AppError(400, "bad_request", "Invalid cursor.") from exc


@router.get("/feed", response_model=Page[PostOut], dependencies=[Depends(require_console)])
async def feed(
    limit: int = Query(default=20, ge=1, le=100),
    cursor: str | None = None,
    status: PostStatus | None = None,
    session: AsyncSession = Depends(get_session),
) -> Page[PostOut]:
    query = select(Post)
    if status:
        query = query.where(Post.status == status)
    if cursor:
        created, post_id = _decode_cursor(cursor)
        query = query.where(
            or_(Post.created_at < created, and_(Post.created_at == created, Post.id < post_id))
        )
    posts = list(
        await session.scalars(
            query.order_by(Post.created_at.desc(), Post.id.desc()).limit(limit + 1)
        )
    )
    has_more = len(posts) > limit
    posts = posts[:limit]
    return Page(
        items=await views.posts_out(session, posts),
        next_cursor=_encode_cursor(posts[-1]) if has_more and posts else None,
    )


@router.get("/posts/{post_id}", response_model=PostDetail, dependencies=[Depends(require_console)])
async def post_detail(post_id: str, session: AsyncSession = Depends(get_session)) -> PostDetail:
    return await views.post_detail(session, await post_service.get_post(session, post_id))
