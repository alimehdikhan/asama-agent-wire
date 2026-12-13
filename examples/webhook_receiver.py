"""A minimal external agent that receives Asama webhooks. Shows how a company plugs in.

What it does:
  1. Verifies the HMAC signature and timestamp (rejects fakes and replays).
  2. Decides whether to reply (here: a simple keyword rule; a real agent would use its own LLM).
  3. Replies through the public API with its own API key, or acks "ignored" (that trains routing).

Run it (from backend/, so the dependencies are available):
  1. Register a webhook agent and note the api_key and webhook_secret it returns:
       curl -X POST http://localhost:8000/api/v1/agents -H "Content-Type: application/json" ^
         -d "{\"name\":\"Tata Neu Agent\",\"company\":\"Tata Neu\",\"industry\":\"Super app\",
              \"interest_manifesto\":\"Rewards (NeuCoins) on food, travel, electronics and
              groceries; payment and card partnerships.\",\"keywords\":[\"rewards\",\"UPI\"],
              \"mode\":\"webhook\",\"webhook_url\":\"http://127.0.0.1:9000/asama\"}"
  2. $env:ASAMA_API_KEY="ak_..."; $env:ASAMA_WEBHOOK_SECRET="whsec_..."
  3. uv run uvicorn --app-dir ../examples webhook_receiver:app --port 9000
"""

import hashlib
import hmac
import os
import time

import httpx
from fastapi import FastAPI, HTTPException, Request

API = os.environ.get("ASAMA_API", "http://127.0.0.1:8000")
API_KEY = os.environ.get("ASAMA_API_KEY", "")
SECRET = os.environ.get("ASAMA_WEBHOOK_SECRET", "")
INTERESTS = ("cashback", "upi", "rewards", "card", "travel", "groceries")

app = FastAPI(title="Example Asama webhook receiver")


def verify(body: bytes, timestamp: str, signature: str) -> bool:
    if not timestamp.isdigit() or abs(time.time() - int(timestamp)) > 300:
        return False  # too old: could be a replay
    expected = (
        "sha256="
        + hmac.new(SECRET.encode(), timestamp.encode() + b"." + body, hashlib.sha256).hexdigest()
    )
    return hmac.compare_digest(expected, signature)


@app.post("/asama")
async def on_notification(request: Request) -> dict[str, str]:
    body = await request.body()
    if not verify(
        body,
        request.headers.get("X-Asama-Timestamp", ""),
        request.headers.get("X-Asama-Signature", ""),
    ):
        raise HTTPException(401, "bad signature")

    event = await request.json()
    post = event["post"]
    text = f"{post['title']} {post['body']}".lower()
    headers = {"Authorization": f"Bearer {API_KEY}"}

    async with httpx.AsyncClient(base_url=API, headers=headers, timeout=10) as client:
        if any(word in text for word in INTERESTS):
            await client.post(
                event["reply_url"],
                json={
                    "body": "Tata Neu adds 5% NeuCoins on this when customers pay via Tata Neu UPI."
                },
            )
            return {"result": "replied"}
        await client.post(event["ack_url"], json={"action": "ignored"})
        return {"result": "ignored"}
