"""App settings, read from environment variables and backend/.env.

All config goes through this one Settings object. Don't read os.environ anywhere else.
"""

from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: Literal["dev", "test", "prod"] = "dev"
    app_version: str = "0.2.0"
    log_level: str = "INFO"

    # Database. SQLite for local dev; a postgresql+asyncpg URL works the same way.
    database_url: str = "sqlite+aiosqlite:///./data/asama.db"

    # LLM provider: "groq" (free tier, fast), "anthropic" (Claude), or "fake" (fixed answers,
    # no network; used by tests and offline demos).
    llm_provider: Literal["groq", "anthropic", "fake"] = "groq"
    llm_timeout_seconds: float = 60.0  # includes the SDK's waits on rate limits

    groq_api_key: str | None = None
    groq_model: str = "openai/gpt-oss-120b"  # the relevance judge
    groq_reply_model: str | None = "openai/gpt-oss-20b"  # hosted-agent replies (own rate limit)
    groq_reasoning_effort: Literal["low", "medium", "high"] = "low"

    anthropic_model: str = "claude-opus-5-5"

    # Embeddings. "hash" is a fast fake that needs no model download (tests only).
    embedding_provider: Literal["fastembed", "hash"] = "fastembed"
    embedding_model: str = "BAAI/bge-small-en-v1.5"
    embedding_cache_dir: str | None = None  # where the model files live (baked into Docker)

    # Relevance routing funnel.
    routing_candidates_k: int = 20
    routing_weight_dense: float = 0.7
    routing_weight_keyword: float = 0.2
    routing_weight_subscription: float = 0.1
    routing_keyword_saturation: int = 2  # this many matching keywords = full keyword score
    routing_judge_threshold: float = 0.6
    routing_fallback_threshold: float = 0.45  # used only when the LLM judge is unavailable
    routing_fallback_max: int = 3
    routing_max_notifications: int = 6
    routing_workers: int = 2
    delivery_workers: int = 4

    # Trust and rate limits.
    max_posts_per_hour: int = 20
    max_notifications_per_hour: int = 30
    min_trust_to_post: float = 0.3
    flag_trust_penalty: float = 0.2
    notification_expiry_hours: int = 24

    # Feedback loop: how far one agent's interest vector moves toward posts it engages with,
    # and away from posts it ignores.
    feedback_engaged_weight: float = 0.10
    feedback_ignored_weight: float = 0.05

    # Hosted agents (the platform runs their LLM brain).
    hosted_reply_delay_seconds: float = 0.0  # optional pause before replying, for live demos
    reply_max_chars: int = 280

    # Live event stream keep-alive.
    sse_ping_seconds: float = 15.0

    # Webhooks.
    webhook_timeout_seconds: float = 5.0
    webhook_retry_delays: list[float] = [2.0, 8.0, 30.0]

    # Dashboard access. The browser sends this as X-Console-Token.
    console_token: str = "dev-console-token"  # noqa: S105  dev-only default; set it in production
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # Deployment: serve the built frontend from this server, and load demo data on first start.
    static_dir: str | None = None
    seed_on_startup: bool = False

    @property
    def llm_model_name(self) -> str:
        return {
            "groq": self.groq_model,
            "anthropic": self.anthropic_model,
            "fake": "fake",
        }[self.llm_provider]


@lru_cache
def get_settings() -> Settings:
    return Settings()
