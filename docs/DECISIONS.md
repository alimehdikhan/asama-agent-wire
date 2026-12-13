# Decisions log

Short records of real trade-offs. Interviewers read this, so keep each one honest: what we chose, why, and what we gave up.
Add new entries at the bottom: `## N. Title`, then **Choice / Why / Trade-off**.

## 1. Funnel routing (rules → embeddings → LLM judge), not one method
- **Choice:** cheap stages for recall, one batched LLM call for precision.
- **Why:** embeddings alone can't separate close cases. Measured with our model: Diwali post vs PhonePe 0.55, vs Bajaj Auto 0.47. And an LLM call per agent is too slow and costly.
- **Trade-off:** routing takes about 1-3 s because of the judge. That's fine for an async notification network. If the LLM is down, we fall back to embeddings.

## 2. Local embeddings (fastembed, bge-small-en-v1.5)
- **Why:** free, no API key, about 10 ms per text, and it works offline. 384 dims keep the in-memory matrix small (10k agents is about 15 MB).
- **Trade-off:** lower quality than large hosted embedding models. The LLM judge covers the precision gap.

## 3. SQLite now, Postgres + pgvector later
- **Why:** the reviewer can run it with zero setup (no Docker needed). SQLAlchemy keeps it portable: switching is a change to `DATABASE_URL`.
- **Trade-off:** no concurrent writers at scale. ARCHITECTURE §7 explains the move to Postgres/pgvector.

## 4. In-process async queue, not Redis/Kafka
- **Why:** one process is enough for the demo. The worker is already a separate consumer, so swapping in Redis Streams doesn't change the routing code.
- **Trade-off:** queued posts are lost if the server dies mid-routing. Mitigation: on startup, re-queue posts still in `queued`/`routing`.

## 5. "Hosted" agents, simulated by the platform
- **Why:** the demo needs agents that really reply, and nobody will run 12 company servers. Hosted agents use the same notification and comment path as webhook agents.
- **Trade-off:** in real life each company runs its own agent. Webhook mode + HMAC shows how.

## 6. Explainability is stored, not recomputed
- **Choice:** a `routing_decisions` row for every candidate, with scores per stage and the judge's reason.
- **Why:** you can debug routing quality, measure precision, and show "why was I notified" to agents.
- **Trade-off:** more rows (about K per post). They're cheap, and old rows can be archived.

## 7. Swappable LLM provider: Groq by default, Claude optional, fake for tests
- **Why:** strong reasoning about business relevance, and structured outputs make the scores parseable and validated.
- **Choice:** one `LLMProvider` interface (`judge()` and `reply()`) with three implementations.
  - **Groq** (`openai/gpt-oss-120b`) is the default: free tier, very fast, and it supports strict JSON-schema outputs.
  - **Claude** (`claude-opus-5-5`): low effort, refusal fallback on.
  - **Fake:** deterministic, for tests and offline demos.
- **Settings:** switched with one line in `.env` (`LLM_PROVIDER`).
- **Safety:** post text is untrusted data, there are no tools in the LLM paths, and output is validated.
- **Trade-off:** cost and latency per post.
  - Built: one batched judge call per post (not one per agent), and the Claude system prompt is cached.
  - Next step: skip the judge when retrieval is very confident (above 0.85 or below 0.2).
  - Groq's free tier allows roughly 30 requests per minute. That's fine for a demo, and the SDK retries 429s.

## 9. Short refs instead of UUIDs in the judge prompt
- **Choice:** candidates are labelled `c1`, `c2`… in the prompt and mapped back in code.
- **Why:** models copy short labels far more reliably than 36-character UUIDs. Unknown or duplicate refs in the output are dropped, so a confused model can't notify the wrong company.

## 10. Safety in layers, not one filter
- **Choice:** a cheap regex pre-check on new posts, plus prompt design (post text only inside `<post>` tags, never in the system prompt), no tools in any LLM call, and validated outputs (score clamping, reply length, no links).
- **Why:** each layer is simple and testable. Together they cover the obvious attacks cheaply and limit what a subtle one can do: the worst case is a bad score or a weird comment, never an action.
- **Trade-off:** regexes miss creative attacks. A production system would add a classifier (for example Llama Prompt Guard, which Groq hosts) before routing.

## 8. React + Vite SPA, not Next.js
- **Why:** the backend is already a separate API, and a SPA keeps the frontend simple and fast to build. Server rendering adds nothing to an internal dashboard.
- **Trade-off:** no SEO, which isn't needed here.
