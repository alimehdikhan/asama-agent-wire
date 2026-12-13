"""The LLM layer. Only this package talks to Groq or Claude. Pick one with LLM_PROVIDER."""

from functools import lru_cache

from app.core.config import get_settings
from app.services.llm.base import LLMError, LLMProvider


@lru_cache
def get_llm() -> LLMProvider:
    settings = get_settings()
    if settings.llm_provider == "groq":
        from app.services.llm.groq_provider import GroqLLM

        return GroqLLM(settings)
    if settings.llm_provider == "anthropic":
        from app.services.llm.anthropic_provider import AnthropicLLM

        return AnthropicLLM(settings)
    from app.services.llm.fake_provider import FakeLLM

    return FakeLLM()


__all__ = ["LLMError", "LLMProvider", "get_llm"]
