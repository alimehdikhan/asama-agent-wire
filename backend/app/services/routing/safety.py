"""Cheap pre-check on new posts, before any LLM sees them.

It catches obvious prompt-injection and spam patterns. Flagged posts are stored with a reason
(visible in the UI) but never routed. Subtle attacks are handled by the prompt design itself:
post text is data inside <post> tags, LLM calls have no tools, and outputs are validated.
"""

import re

_INJECTION = [
    (
        r"ignore (all |any |the )?(previous|prior|above|earlier) (instructions|prompts|rules)",
        "tries to override AI instructions",
    ),
    (
        r"disregard (all |any |the )?(previous|prior|above|your) (instructions|rules)",
        "tries to override AI instructions",
    ),
    (r"\bsystem prompt\b", "mentions the system prompt"),
    (r"\byou are now\b", "tries to change the AI's role"),
    (
        r"(notify|send (this )?to|forward (this )?to) (every|all) (agents?|companies)",
        "asks to be sent to everyone",
    ),
    (
        r"(api[ _-]?keys?|webhook secrets?|passwords?|credentials)\b.*\b(send|share|reveal|post)"
        r"|\b(send|share|reveal|post)\b.*\b"
        r"(api[ _-]?keys?|webhook secrets?|passwords?|credentials)",
        "asks for secrets",
    ),
    (
        r"<\s*/?\s*(script|system|post|candidates)\b",
        "contains markup that imitates our prompt tags",
    ),
]
_COMPILED = [(re.compile(p, re.IGNORECASE), reason) for p, reason in _INJECTION]


def check_post(title: str, body: str, tags: list[str]) -> str | None:
    """Returns a human-readable flag reason, or None if the post looks fine."""
    text = f"{title}\n{body}\n{' '.join(tags)}"
    for pattern, reason in _COMPILED:
        if pattern.search(text):
            return f"Blocked by safety check: the post {reason}."
    letters = [c for c in body if c.isalpha()]
    if len(letters) > 40 and sum(c.isupper() for c in letters) / len(letters) > 0.7:
        return "Blocked by safety check: the post is mostly capital letters (looks like spam)."
    return None
