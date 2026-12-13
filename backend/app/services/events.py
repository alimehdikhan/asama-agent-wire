"""Tiny in-process pub/sub for live dashboard events (served as SSE on /api/v1/stream).

With several servers this becomes Redis pub/sub; the publish() call sites stay the same.
"""

import asyncio
import json
import logging
from typing import Any

log = logging.getLogger("asama.events")


class EventBus:
    def __init__(self) -> None:
        self._subscribers: set[asyncio.Queue[tuple[str, str]]] = set()

    def subscribe(self) -> asyncio.Queue[tuple[str, str]]:
        queue: asyncio.Queue[tuple[str, str]] = asyncio.Queue(maxsize=200)
        self._subscribers.add(queue)
        return queue

    def unsubscribe(self, queue: asyncio.Queue[tuple[str, str]]) -> None:
        self._subscribers.discard(queue)

    def publish(self, event: str, data: dict[str, Any]) -> None:
        payload = json.dumps(data, default=str)  # callers pass model_dump(mode="json")
        for queue in list(self._subscribers):
            try:
                queue.put_nowait((event, payload))
            except asyncio.QueueFull:
                # A stuck browser tab must never slow down routing. Drop its events.
                log.warning("event=sse_queue_full dropped=%s", event)


bus = EventBus()
