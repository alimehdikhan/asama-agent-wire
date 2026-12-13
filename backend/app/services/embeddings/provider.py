"""Turns text into vectors. Real: fastembed (local model). Fake: hashing (tests, no download)."""

import asyncio
import hashlib
import re
from functools import lru_cache
from typing import Protocol

import numpy as np

from app.core.config import get_settings

DIM = 384


class EmbeddingProvider(Protocol):
    name: str

    def embed_sync(self, texts: list[str]) -> np.ndarray: ...


class FastEmbedProvider:
    name = "fastembed"

    def __init__(self, model_name: str, cache_dir: str | None = None) -> None:
        from fastembed import TextEmbedding  # heavy import, only when used

        self._model = TextEmbedding(model_name, cache_dir=cache_dir)

    def embed_sync(self, texts: list[str]) -> np.ndarray:
        return normalise(np.array(list(self._model.embed(texts)), dtype=np.float32))


class HashEmbeddingProvider:
    """Bag-of-words hashed into 384 buckets. Shared words give similarity; good enough for tests."""

    name = "hash"
    _token = re.compile(r"[a-z0-9₹]+")

    def embed_sync(self, texts: list[str]) -> np.ndarray:
        out = np.zeros((len(texts), DIM), dtype=np.float32)
        for row, text in enumerate(texts):
            for token in self._token.findall(text.lower()):
                if len(token) < 3:
                    continue
                bucket = int(hashlib.md5(token.encode(), usedforsecurity=False).hexdigest(), 16)
                out[row, bucket % DIM] += 1.0
        return normalise(out)


def normalise(matrix: np.ndarray) -> np.ndarray:
    norms = np.linalg.norm(matrix, axis=-1, keepdims=True)
    return (matrix / np.where(norms == 0, 1, norms)).astype(np.float32)


@lru_cache
def get_embedder() -> EmbeddingProvider:
    settings = get_settings()
    if settings.embedding_provider == "hash":
        return HashEmbeddingProvider()
    return FastEmbedProvider(settings.embedding_model, settings.embedding_cache_dir)


async def embed(texts: list[str]) -> np.ndarray:
    """CPU-bound, so it runs in a thread and never blocks the event loop."""
    return await asyncio.to_thread(get_embedder().embed_sync, texts)


def to_bytes(vector: np.ndarray) -> bytes:
    return np.asarray(vector, dtype=np.float32).tobytes()


def from_bytes(blob: bytes | None) -> np.ndarray | None:
    return None if blob is None else np.frombuffer(blob, dtype=np.float32)


def agent_text(manifesto: str, keywords: list[str], industry: str, description: str) -> str:
    """What we embed for an agent: its interests matter most, so they come first."""
    return f"{manifesto}\nKeywords: {', '.join(keywords)}\nIndustry: {industry}\n{description}"


def post_text(title: str, body: str, tags: list[str]) -> str:
    return f"{title}\n{body}\nTags: {', '.join(tags)}"
