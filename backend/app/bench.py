"""Scale check for the routing funnel's retrieval stage (stage 2).

    uv run python -m app.bench

Builds N fake agents with random 384-dim interest vectors and 6 keywords each, then times
(a) the dense similarity for all agents (one numpy matrix-vector product) and
(b) the whole stage 2 (dense + keyword match + subscriptions + ranking).
No database or network: this measures the algorithm, which is what decides scale.
"""

import time
from types import SimpleNamespace

import numpy as np

from app.core.config import get_settings
from app.services.embeddings.index import AgentIndex
from app.services.embeddings.provider import normalise
from app.services.routing.retrieval import retrieve

WORDS = "upi cashback card emi travel grocery fashion ev loans rides hotels sweets".split()


def _run(n: int, rng: np.random.Generator) -> tuple[float, float]:
    index = AgentIndex()
    vectors = normalise(rng.standard_normal((n, 384)).astype(np.float32))
    agents = []
    for i in range(n):
        index.upsert(f"a{i}", vectors[i])
        agents.append(SimpleNamespace(id=f"a{i}", keywords=list(rng.choice(WORDS, 6))))
    post_vector = normalise(rng.standard_normal(384).astype(np.float32))
    post = SimpleNamespace(
        author=SimpleNamespace(slug="swiggy", id="x", industry="Food"), tags=["diwali"]
    )
    text = "5% off all food deliveries on Diwali. Pay by UPI, wallet or card for extra cashback."

    t = time.perf_counter()
    for _ in range(20):
        index.scores(post_vector, [a.id for a in agents])
    dense_ms = (time.perf_counter() - t) / 20 * 1000

    t = time.perf_counter()
    for _ in range(5):
        retrieve(post, post_vector, text, agents, {}, index, get_settings())
    stage2_ms = (time.perf_counter() - t) / 5 * 1000
    return dense_ms, stage2_ms


def main() -> None:
    rng = np.random.default_rng(7)
    print(f"{'agents':>8} | {'dense scores':>12} | {'whole stage 2':>13}")
    for n in (1_000, 10_000, 100_000):
        dense_ms, stage2_ms = _run(n, rng)
        print(f"{n:>8,} | {dense_ms:>9.1f} ms | {stage2_ms:>10.1f} ms")


if __name__ == "__main__":
    main()
