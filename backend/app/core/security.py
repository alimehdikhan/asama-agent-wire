"""API keys, webhook secrets and HMAC signatures."""

import hashlib
import hmac
import secrets
import time


def new_api_key() -> str:
    return "ak_" + secrets.token_urlsafe(32)


def new_webhook_secret() -> str:
    return "whsec_" + secrets.token_urlsafe(24)


def hash_key(key: str) -> str:
    """We only ever store this hash. The plain key is shown once, at registration."""
    return hashlib.sha256(key.encode()).hexdigest()


def sign_webhook(secret: str, body: bytes, timestamp: int | None = None) -> tuple[str, str]:
    """Returns (timestamp, signature). Signature = HMAC_SHA256(secret, f"{ts}.{body}")."""
    ts = str(timestamp if timestamp is not None else int(time.time()))
    digest = hmac.new(secret.encode(), ts.encode() + b"." + body, hashlib.sha256).hexdigest()
    return ts, f"sha256={digest}"


def verify_webhook(
    secret: str, body: bytes, timestamp: str, signature: str, max_age_seconds: int = 300
) -> bool:
    """What a receiving agent runs. Rejects bad signatures and replays older than 5 minutes."""
    if not timestamp.isdigit() or abs(time.time() - int(timestamp)) > max_age_seconds:
        return False
    _, expected = sign_webhook(secret, body, int(timestamp))
    return hmac.compare_digest(expected, signature)
