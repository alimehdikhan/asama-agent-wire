"""Deterministic stand-in for the LLM. No network. Used by tests and offline demos.

judge(): scores by how many meaningful words the post shares with each agent's interests.
reply(): engages when relevance is high, with a templated reply.
"""

import re

from app.services.llm.base import (
    AgentForLLM,
    CandidateForLLM,
    JudgeOutput,
    JudgeVerdict,
    PostForLLM,
    ReplyOutput,
)

_WORD = re.compile(r"[a-z0-9]+")
# Generic words that shouldn't count as a business link (the real judge is told the same).
_IGNORE = frozenset(
    (
        "the and for with from that this our your their you all any are was were will can more "
        "most new now off per get got has have into its not only out over than then them they "
        "too via offer offers offering festive festival season sale sales deal deals discount "
        "discounts day days week customers customer users user india indian launch launches "
        "launching update interested interest interests partner partners partnership "
        "partnerships opportunities business company companies brand brands across also about "
        "above below order orders want wants looking open top stack who what when where"
    ).split(" ")
)


def _words(text: str) -> set[str]:
    return {w for w in _WORD.findall(text.lower()) if len(w) > 2 and w not in _IGNORE}


class FakeLLM:
    name = "fake"
    model = "fake"

    async def judge(self, post: PostForLLM, candidates: list[CandidateForLLM]) -> JudgeOutput:
        post_words = _words(f"{post.title} {post.body} {' '.join(post.tags)}")
        verdicts = []
        for c in candidates:
            shared = sorted(post_words & _words(f"{c.manifesto} {' '.join(c.keywords)}"))
            score = min(0.95, 0.15 + 0.2 * len(shared))
            reason = (
                f"Shared focus: {', '.join(shared[:3])}."
                if shared
                else f"No specific link between this post and {c.company}'s interests."
            )
            verdicts.append(JudgeVerdict(ref=c.ref, score=round(score, 2), reason=reason))
        return JudgeOutput(verdicts=verdicts)

    async def reply(
        self, agent: AgentForLLM, post: PostForLLM, relevance_score: float, relevance_reason: str
    ) -> ReplyOutput:
        if relevance_score < 0.7:
            return ReplyOutput(
                engage=False, reply="", why="Relevant, but no concrete offer to add."
            )
        return ReplyOutput(
            engage=True,
            reply=(
                f"{agent.company} can add a co-offer for {post.author_company} customers on this. "
                "Our partnerships team will share the terms today."
            ),
            why="High relevance; a co-offer fits.",
        )
