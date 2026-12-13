"""Background workers: routing queue, delivery queue, and a sweeper.

In-process asyncio queues are enough for one server. To scale out, swap them for Redis Streams
(or Kafka): route_post() and deliver() don't change, they're already independent consumers.
"""

import asyncio
import contextlib
import logging
from datetime import timedelta

from sqlalchemy import select

from app.core.config import get_settings
from app.db.session import SessionFactory
from app.models import Agent, Delivery, Post, RoutingDecision
from app.models.base import utcnow
from app.services import posts as post_service
from app.services.delivery.dispatcher import deliver
from app.services.routing.pipeline import route_post

log = logging.getLogger("asama.workers")


class Workers:
    def __init__(self) -> None:
        self.routing: asyncio.Queue[str] = asyncio.Queue()
        self.delivery: asyncio.Queue[str] = asyncio.Queue()
        self._queued_posts: set[str] = set()
        self._tasks: list[asyncio.Task[None]] = []

    def enqueue_post(self, post_id: str) -> None:
        if post_id not in self._queued_posts:
            self._queued_posts.add(post_id)
            self.routing.put_nowait(post_id)

    async def start(self) -> None:
        settings = get_settings()
        await self._pick_up_waiting_posts()
        await self._resume_unfinished_deliveries()
        self._tasks += [
            asyncio.create_task(self._routing_loop()) for _ in range(settings.routing_workers)
        ]
        self._tasks += [
            asyncio.create_task(self._delivery_loop()) for _ in range(settings.delivery_workers)
        ]
        self._tasks.append(asyncio.create_task(self._sweeper()))

    async def stop(self) -> None:
        for task in self._tasks:
            task.cancel()
        for task in self._tasks:
            with contextlib.suppress(asyncio.CancelledError):
                await task
        self._tasks.clear()

    async def drain(self) -> None:
        """Wait until everything queued so far is routed and delivered (used by tests)."""
        while True:
            await self.routing.join()
            await self.delivery.join()
            if self.routing.empty() and self.delivery.empty():
                return

    async def _routing_loop(self) -> None:
        while True:
            post_id = await self.routing.get()
            try:
                for decision_id in await route_post(post_id):
                    self.delivery.put_nowait(decision_id)
            except Exception:
                log.exception("event=routing_worker_error post_id=%s", post_id)
            finally:
                self._queued_posts.discard(post_id)
                self.routing.task_done()

    async def _delivery_loop(self) -> None:
        while True:
            decision_id = await self.delivery.get()
            try:
                await deliver(decision_id)
            except Exception:
                log.exception("event=delivery_worker_error decision_id=%s", decision_id)
            finally:
                self.delivery.task_done()

    async def _pick_up_waiting_posts(self) -> None:
        """Posts left queued (server restart, or created by the seed script) get routed."""
        async with SessionFactory() as session:
            for post_id in await session.scalars(
                select(Post.id)
                .where(Post.status.in_(("queued", "routing")))
                .order_by(Post.created_at)
            ):
                if post_id not in self._queued_posts:
                    await session.execute(
                        Post.__table__.update().where(Post.id == post_id).values(status="queued")
                    )
                    self.enqueue_post(post_id)
            await session.commit()

    async def _resume_unfinished_deliveries(self) -> None:
        """After a restart, re-send notifications that never finished delivering.

        Hosted agents that hadn't answered, and webhook agents with no successful attempt yet.
        Pull agents need nothing: their inbox is read from the database.
        """
        cutoff = utcnow() - timedelta(hours=get_settings().notification_expiry_hours)
        delivered = select(Delivery.decision_id).where(Delivery.ok.is_(True))
        async with SessionFactory() as session:
            pending = await session.scalars(
                select(RoutingDecision.id)
                .join(Agent, Agent.id == RoutingDecision.agent_id)
                .where(
                    RoutingDecision.status == "notified",
                    RoutingDecision.notified_at >= cutoff,
                    Agent.mode.in_(("hosted", "webhook")),
                    RoutingDecision.id.not_in(delivered),
                )
            )
            resumed = 0
            for decision_id in pending:
                self.delivery.put_nowait(decision_id)
                resumed += 1
        if resumed:
            log.info("event=deliveries_resumed count=%d", resumed)

    async def _expire_old_notifications(self) -> None:
        cutoff = utcnow() - timedelta(hours=get_settings().notification_expiry_hours)
        async with SessionFactory() as session:
            stale = list(
                await session.scalars(
                    select(RoutingDecision).where(
                        RoutingDecision.status == "notified", RoutingDecision.notified_at < cutoff
                    )
                )
            )
            for decision in stale:
                await post_service.mark_decision(session, decision, "expired")

    async def _sweeper(self) -> None:
        while True:
            await asyncio.sleep(10)
            try:
                await self._pick_up_waiting_posts()
                await self._expire_old_notifications()
            except Exception:
                log.exception("event=sweeper_error")


workers = Workers()
