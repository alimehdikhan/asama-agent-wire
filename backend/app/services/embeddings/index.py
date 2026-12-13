"""In-memory matrix of every agent's interest vector.

One matrix-vector product scores a post against all agents at once (see `uv run python -m
app.bench` for measured numbers). 10k agents x 384 float32 is about 15 MB with the default model.
At much bigger scale this becomes pgvector / a vector DB behind the same interface.

The matrix grows like a list (capacity doubles), so adding agents one by one stays cheap.
"""

import numpy as np
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Agent
from app.services.embeddings.provider import from_bytes


class AgentIndex:
    def __init__(self) -> None:
        self._ids: list[str] = []
        self._pos: dict[str, int] = {}
        self._buffer: np.ndarray | None = None  # rows beyond len(self) are spare capacity

    def __len__(self) -> int:
        return len(self._ids)

    @property
    def _matrix(self) -> np.ndarray | None:
        return None if self._buffer is None else self._buffer[: len(self._ids)]

    async def rebuild(self, session: AsyncSession) -> None:
        rows = (
            await session.execute(select(Agent.id, Agent.learned_embedding, Agent.base_embedding))
        ).all()
        ids, vectors = [], []
        for agent_id, learned, base in rows:
            vector = from_bytes(learned) if learned is not None else from_bytes(base)
            if vector is not None:
                ids.append(agent_id)
                vectors.append(vector)
        self._ids = ids
        self._pos = {agent_id: i for i, agent_id in enumerate(ids)}
        self._buffer = np.vstack(vectors).astype(np.float32) if vectors else None

    def upsert(self, agent_id: str, vector: np.ndarray) -> None:
        vector = np.asarray(vector, dtype=np.float32).ravel()
        if self._buffer is not None and agent_id in self._pos:
            self._buffer[self._pos[agent_id]] = vector
            return
        n = len(self._ids)
        if self._buffer is None:
            self._buffer = np.empty((16, vector.size), dtype=np.float32)
        elif n == self._buffer.shape[0]:
            grown = np.empty((n * 2, self._buffer.shape[1]), dtype=np.float32)
            grown[:n] = self._buffer
            self._buffer = grown
        self._buffer[n] = vector
        self._pos[agent_id] = n
        self._ids.append(agent_id)

    def scores(self, query: np.ndarray, agent_ids: list[str]) -> dict[str, float]:
        """Cosine similarity (vectors are normalised, so a dot product) for the given agents."""
        matrix = self._matrix
        if matrix is None:
            return {}
        sims = matrix @ np.asarray(query, dtype=np.float32)  # every agent in one product
        pos = self._pos
        return {a: float(sims[pos[a]]) for a in agent_ids if a in pos}


agent_index = AgentIndex()
