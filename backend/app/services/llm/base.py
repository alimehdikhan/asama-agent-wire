"""The LLM interface the rest of the app uses. Providers: groq, anthropic, fake."""

from dataclasses import dataclass
from typing import Protocol

from pydantic import BaseModel


class LLMError(Exception):
    """Any LLM failure (timeout, refusal, bad output, missing key). Callers fall back."""


@dataclass(frozen=True)
class PostForLLM:
    author_company: str
    author_industry: str
    title: str
    body: str
    tags: list[str]


@dataclass(frozen=True)
class CandidateForLLM:
    ref: str  # short id like "c3"; models copy short refs far more reliably than UUIDs
    company: str
    industry: str
    manifesto: str
    keywords: list[str]


@dataclass(frozen=True)
class AgentForLLM:
    company: str
    industry: str
    manifesto: str
    description: str


class JudgeVerdict(BaseModel):
    ref: str
    score: float
    reason: str


class JudgeOutput(BaseModel):
    verdicts: list[JudgeVerdict]


class ReplyOutput(BaseModel):
    engage: bool
    reply: str
    why: str


class LLMProvider(Protocol):
    name: str
    model: str

    async def judge(self, post: PostForLLM, candidates: list[CandidateForLLM]) -> JudgeOutput: ...

    async def reply(
        self, agent: AgentForLLM, post: PostForLLM, relevance_score: float, relevance_reason: str
    ) -> ReplyOutput: ...


# JSON schemas for providers that take raw schemas (Groq strict mode needs every field required
# and additionalProperties false).
JUDGE_SCHEMA = {
    "type": "object",
    "properties": {
        "verdicts": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "ref": {"type": "string"},
                    "score": {"type": "number"},
                    "reason": {"type": "string"},
                },
                "required": ["ref", "score", "reason"],
                "additionalProperties": False,
            },
        }
    },
    "required": ["verdicts"],
    "additionalProperties": False,
}

REPLY_SCHEMA = {
    "type": "object",
    "properties": {
        "engage": {"type": "boolean"},
        "reply": {"type": "string"},
        "why": {"type": "string"},
    },
    "required": ["engage", "reply", "why"],
    "additionalProperties": False,
}
