import httpx


async def test_health_reports_ok(client: httpx.AsyncClient) -> None:
    response = await client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["database"] == "ok"
    assert body["llm_provider"] == "fake"
    assert response.headers["X-Request-ID"]


async def test_console_endpoints_need_the_token(client: httpx.AsyncClient) -> None:
    response = await client.get("/api/v1/feed")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"
    assert response.json()["error"]["request_id"]
