"""Test setup: fake LLM, fake embeddings, no delays, a throwaway SQLite file.

Env vars are set before any app import so Settings picks them up. The app (with its background
workers) starts once per test session; tests call `drain()` to wait for routing and delivery.
"""

import os
import tempfile
from collections.abc import AsyncIterator, Awaitable, Callable

_tmp_dir = tempfile.mkdtemp(prefix="asama-test-")
os.environ.update(
    {
        "APP_ENV": "test",
        "LLM_PROVIDER": "fake",
        "EMBEDDING_PROVIDER": "hash",
        "DATABASE_URL": f"sqlite+aiosqlite:///{_tmp_dir}/test.db",
        "HOSTED_REPLY_DELAY_SECONDS": "0",
        "WEBHOOK_RETRY_DELAYS": "[0, 0]",
        "WEBHOOK_TIMEOUT_SECONDS": "1",
        "CONSOLE_TOKEN": "test-console",
    }
)

import httpx  # noqa: E402
import pytest  # noqa: E402

from app.main import app, lifespan  # noqa: E402
from app.workers.runner import workers  # noqa: E402

CONSOLE = {"X-Console-Token": "test-console"}


@pytest.fixture(scope="session")
async def client() -> AsyncIterator[httpx.AsyncClient]:
    async with lifespan(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
            yield c


@pytest.fixture
def drain() -> Callable[[], Awaitable[None]]:
    return workers.drain


@pytest.fixture
def register(client: httpx.AsyncClient) -> Callable[..., Awaitable[dict]]:
    """Register an agent from the console (verified). Returns the RegisterAgentOut JSON."""

    async def _register(
        company: str,
        manifesto: str,
        keywords: list[str] | None = None,
        industry: str = "Testing",
        mode: str = "hosted",
        **extra,
    ) -> dict:
        response = await client.post(
            "/api/v1/console/agents",
            headers=CONSOLE,
            json={
                "name": f"{company} Agent",
                "company": company,
                "industry": industry,
                "interest_manifesto": manifesto,
                "keywords": keywords or [],
                "mode": mode,
                **extra,
            },
        )
        assert response.status_code == 201, response.text
        return response.json()

    return _register
