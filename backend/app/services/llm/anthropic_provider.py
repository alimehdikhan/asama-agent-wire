"""Claude via the official Anthropic SDK, with structured outputs and refusal fallback.

Credentials: `ant auth login` profile or ANTHROPIC_API_KEY (the SDK finds either by itself).
Claude Opus 5.5: thinking can't be disabled, so effort is set to "low" for these short tasks;
no temperature, no prefill, no forced tool_choice.
"""

import anthropic
from pydantic import BaseModel

from app.core.config import Settings
from app.services.llm import prompts
from app.services.llm.base import (
    AgentForLLM,
    CandidateForLLM,
    JudgeOutput,
    LLMError,
    PostForLLM,
    ReplyOutput,
)


class AnthropicLLM:
    name = "anthropic"

    def __init__(self, settings: Settings) -> None:
        self.model = settings.anthropic_model
        self._client = anthropic.AsyncAnthropic(timeout=settings.llm_timeout_seconds, max_retries=2)

    async def _call[T: BaseModel](self, system: str, user: str, out: type[T]) -> T:
        try:
            response = await self._client.beta.messages.parse(
                model=self.model,
                max_tokens=4000,
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",  # if this model declines, the API retries on a fallback
                output_config={"effort": "low"},
                system=[{"type": "text", "text": system, "cache_control": {"type": "ephemeral"}}],
                messages=[{"role": "user", "content": user}],
                output_format=out,
            )
        except anthropic.RateLimitError as exc:
            raise LLMError("Claude rate limit reached") from exc
        except anthropic.APIStatusError as exc:
            raise LLMError(f"Claude API error {exc.status_code} ({exc.request_id})") from exc
        except anthropic.APIConnectionError as exc:
            raise LLMError("Couldn't reach the Claude API") from exc

        if response.stop_reason == "refusal":
            raise LLMError("Claude declined this request")
        if response.parsed_output is None:
            raise LLMError(f"Claude returned no structured output (stop={response.stop_reason})")
        return response.parsed_output

    async def judge(self, post: PostForLLM, candidates: list[CandidateForLLM]) -> JudgeOutput:
        return await self._call(
            prompts.JUDGE_SYSTEM, prompts.judge_user_message(post, candidates), JudgeOutput
        )

    async def reply(
        self, agent: AgentForLLM, post: PostForLLM, relevance_score: float, relevance_reason: str
    ) -> ReplyOutput:
        return await self._call(
            prompts.reply_system(agent),
            prompts.reply_user_message(post, relevance_score, relevance_reason),
            ReplyOutput,
        )
