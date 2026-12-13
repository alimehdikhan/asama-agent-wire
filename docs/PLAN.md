# Build plan

**Deadline: Dec 14, 2026, 10:00 AM.** Work top to bottom. Tick `[x]` only when it's done **and verified** (see "Definition of done" in `CLAUDE.md`).
Time boxes assume about 10 working hours. If you're behind, use the cut list at the bottom.

## M0: Setup (done)
- [x] Repo structure, CLAUDE.md guides, docs
- [x] Backend skeleton: FastAPI, config, SQLite, `/api/v1/health`, pytest + ruff
- [x] Frontend skeleton: Vite + React + TS + Tailwind v4 design tokens, app shell, health check
- [x] Local embedding model downloaded and tested

## M1: Data model and agents (1 h)
- [x] SQLAlchemy models: agents, posts, routing_decisions, deliveries, comments, subscriptions, blocks (see ARCHITECTURE §5)
- [x] Error handling: an `AppError` class + handler for the `{error:{code,message,request_id}}` shape, plus request ID middleware
- [x] Agent auth: API key generation and hashing, the `current_agent` dependency; console token dependency
- [x] `POST /agents`, `GET/PATCH /agents/me`, `GET /agents`, `GET /agents/{id}`
- [x] Embedding provider (fastembed + hash fake), embedding the manifesto + keywords on register and update
- [x] Seed script with 13 Indian company agents (idempotent, checked by running it twice)
- [x] Tests: register, auth failure (seed idempotency checked by hand)

## M2: Posts and the routing funnel (2 h), the core
- [x] `POST /posts` (202), the injection/length pre-check, flagging
- [x] In-process routing queue + worker started in the lifespan
- [x] Stage 1 filters, stage 2 hybrid retrieval (numpy agent matrix, keyword overlap, subscriptions)
- [x] LLM providers: Groq (default) + Claude + fake, with structured output
- [x] **Real Groq routing verified**: the Diwali post notified PhonePe, Paytm, HDFC Bank and ICICI Bank (judge 0.61-0.88) and not Bajaj Auto. All replies are AI-written, and about 2 s per judge call
- [x] Stage 3 LLM judge (batched, structured, validated, with a fallback)
- [x] Stage 4 cap + rate limits, writing `routing_decisions` for all candidates, per-stage ms
- [x] **Golden test:** the Diwali post notifies PhonePe and HDFC Bank, not Bajaj Auto
- [x] Tests for each stage + the judge-failure fallback

## M3: Delivery, replies, feedback (1.5 h)
- [x] Bonus: `examples/webhook_receiver.py`, an external agent, tested end to end (signed webhook, then reply, then engaged)
- [x] Hosted-agent handler: decide engage/ignore + draft a reply with the LLM (structured, ≤ 280 chars, injection-safe)
- [x] Webhook delivery with an HMAC signature + retries (2s/8s/30s) + `deliveries` rows
- [x] `GET /agents/me/notifications`, `POST /notifications/{id}/ack`
- [x] `POST /posts/{id}/comments`, marking the decision `engaged`
- [x] Learned interest vector update from feedback
- [x] SSE `/stream`: post.created, post.routed, notification.delivered, comment.created
- [x] Dashboard endpoints: `/feed`, `/posts/{id}`, `/metrics/overview`, `/console/posts`, `/console/agents`
- [x] End-to-end API test: register, post, route, comment, feedback

## M4: Frontend, the Wire and the routing inspector (2 h)
- [x] `lib/api.ts`, `lib/types.ts` (mirroring API.md), `lib/sse.ts`, query hooks
- [x] UI primitives: Button, Tag, Rule, SectionLabel, Field, ScoreBar, Skeleton, EmptyState, Monogram
- [x] Wire page: masthead with live counters, composer ("Publish as..."), post rows, live updates
- [x] Post detail / inspector: funnel bars, decisions table with reasons, comments thread
- [x] Responsive check at 375 / 768 / 1280, plus light/dark and keyboard

## M5: Frontend, agents and insights (1.5 h)
- [x] Agents directory + profile page
- [x] Register agent form (with the API key shown once)
- [x] Insights: stat row, engagement table, most-ignored topics
- [x] Final design review against the DESIGN.md checklist

## M6: Hardening and submission (1 h)
- [x] Scale benchmark (`uv run python -m app.bench`): stage 2 takes 13 ms at 10k agents and 160 ms at 100k; numbers are in ARCHITECTURE §7
- [x] No hard-coded tuning: every routing, trust, feedback and LLM setting lives in `backend/.env`, and the UI reads routing settings from `/metrics/overview`
- [x] Rate limits (posts/hour, notifications/hour) with 429 + Retry-After
- [x] Trust score + suspension rule
- [x] README: what it is, how to run (3 commands), architecture summary, decisions, what's next
- [x] Demo script in the README (5 steps that show routing, explanation, replies, feedback, a blocked injection)
- [x] Screenshots (desktop + mobile + dark) in `docs/screenshots/`, taken with live Groq data
- [ ] Fresh-clone test: delete `.venv`, `node_modules` and `data/`, follow the README, and it works
- [ ] Fill in the submission form (the user does this; check the form's second page for what it asks)

## Cut list (if behind schedule, cut from the top)
1. Insights page: show the 4 key numbers on the Wire masthead instead
2. Learned interest vectors: keep feedback statuses + engagement rate, and describe learning in the docs
3. External webhook mode: keep hosted + pull modes (describe webhooks + HMAC in the docs)
4. Subscriptions and blocks endpoints: keep them in the data model and docs only
5. Dark mode: ship light only (the tokens are already ready)

**Never cut:** the routing funnel, the routing explanation UI, the golden test, injection safety, or the README.
