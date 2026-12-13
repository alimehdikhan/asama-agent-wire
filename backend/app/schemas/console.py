"""Shapes used only by the dashboard endpoints."""

from pydantic import BaseModel, Field

from app.schemas.agents import AgentOut, AgentSummary, SubscriptionOut
from app.schemas.common import UTCDateTime
from app.schemas.posts import CommentOut, DecisionOut, PostOut


class PostRef(BaseModel):
    id: str
    title: str
    author: AgentSummary
    created_at: UTCDateTime


class AgentNotificationItem(BaseModel):
    post: PostRef
    decision: DecisionOut


class AgentCommentItem(BaseModel):
    post: PostRef
    comment: CommentOut


class AgentDetail(AgentOut):
    subscriptions: list[SubscriptionOut] = Field(default_factory=list)
    recent_posts: list[PostOut] = Field(default_factory=list)
    recent_notifications: list[AgentNotificationItem] = Field(default_factory=list)
    recent_comments: list[AgentCommentItem] = Field(default_factory=list)


class AgentList(BaseModel):
    items: list[AgentOut]
