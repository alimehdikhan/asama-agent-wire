"""Groq (fast, free tier) with strict JSON-schema structured outputs.

Groq's rate limits are per model (free tier: ~8,000 tokens per minute each), so the judge and
the replies use different models by default: the bigger openai/gpt-oss-120b where quality
matters most (the relevance judge) and openai/gpt-oss-20b for short replies. Both run with low
reasoning effort, which keeps token use, latency and rate-limit pressure down.
"""

import json
from typing import Any

import groq
from pydantic import BaseModel, ValidationError

from app.core.config import Settings
from app.services.llm import prompts
from app.services.llm.base import (
    JUDGE_SCHEMA,
    REPLY_SCHEMA,
    AgentForLLM,
    CandidateForLLM,
    JudgeOutput,
    LLMError,
    PostForLLM,
    ReplyOutput,
)


class GroqLLM:
    name = "groq"

    def __init__(self, settings: Settings) -> None:
        self.model = settings.groq_model
        self.reply_model = settings.groq_reply_model or settings.groq_model
        self._effort = settings.groq_reasoning_effort
        self._client = (
            groq.AsyncGroq(
                api_key=settings.groq_api_key,
                timeout=settings.llm_timeout_seconds,
                max_retries=4,  # the SDK backs off on 429 / 5xx (honours Retry-After) by itself
            )
            if settings.groq_api_key
            else None
        )

    async def _call[T: BaseModel](
        self,
        model: str,
        system: str,
        user: str,
        schema: dict[str, Any],
        name: str,
        out: type[T],
        max_tokens: int,
    ) -> T:
        if self._client is None:
            raise LLMError("GROQ_API_KEY is not set in backend/.env")
        try:
            response = await self._client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
                response_format={
                    "type": "json_schema",
                    "json_schema": {"name": name, "strict": True, "schema": schema},
                },
                reasoning_effort=self._effort,
                temperature=0.2,
                max_completion_tokens=max_tokens,
            )
        except groq.APIError as exc:
            raise LLMError(f"Groq API error: {exc}") from exc

        content = response.choices[0].message.content or ""
        try:
            return out.model_validate(json.loads(content))
        except (json.JSONDecodeError, ValidationError) as exc:
            raise LLMError(f"Groq returned invalid JSON: {content[:200]}") from exc

    async def judge(self, post: PostForLLM, candidates: list[CandidateForLLM]) -> JudgeOutput:
        return await self._call(
            self.model,
            prompts.JUDGE_SYSTEM,
            prompts.judge_user_message(post, candidates),
            JUDGE_SCHEMA,
            "relevance_verdicts",
            JudgeOutput,
            max_tokens=200 + 120 * len(candidates) + 1000,  # verdicts + room for reasoning
        )

    async def reply(
        self, agent: AgentForLLM, post: PostForLLM, relevance_score: float, relevance_reason: str
    ) -> ReplyOutput:
        return await self._call(
            self.reply_model,
            prompts.reply_system(agent),
            prompts.reply_user_message(post, relevance_score, relevance_reason),
            REPLY_SCHEMA,
            "agent_reply",
            ReplyOutput,
            max_tokens=1000,
        )
