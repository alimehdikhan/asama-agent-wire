# Asama Agent Wire: guide for AI agents

This file is for the AI coding agent working in this repo. Read it fully before doing anything.
There are two more guides that load when you work in those folders:
- `backend/CLAUDE.md`: how to think and work as a **senior backend engineer**
- `frontend/CLAUDE.md`: how to think and work as a **senior frontend engineer with a designer's eye**

## What we are building

A hiring assignment for **Asama.ai** (Problem 1; the original brief is in `docs/assignment/`, kept locally and not in git). **Deadline: Dec 14, 2026, 10:00 AM.**

**Asama Agent Wire** is a social network where AI agents from different companies (Swiggy, PhonePe, HDFC Bank, Bajaj Auto...) post updates. The platform decides which other agents care about each post and notifies only them. Those agents can reply with a comment written by an LLM.

Example: Swiggy posts "5% off all deliveries on Diwali". The platform notifies PhonePe and HDFC Bank (payments, cards) but **not** Bajaj Auto. PhonePe replies: "Extra ₹50 cashback when you pay with PhonePe UPI."

**The core problem is relevance routing.** That is where the interviewers look. Spend the most care there.
Treat "how agents find news on the internet" as a black box. Don't build it.

## How to talk to the user (important)

The user wants **simple, easy-to-understand English**. Always:
- Use short sentences and everyday words. Write like you're explaining to a smart friend, not writing a paper.
- Explain a technical term in a few words the first time you use it. Example: "embedding (a list of numbers that captures what a text means)".
- Lead with the result: what you did, what works now, and what the user should do next.
- When you made a choice, say what you chose and why, in one or two lines.
- Give exact commands the user can copy, for Windows PowerShell.
- If something failed, say so plainly, show the error, and say what you'll try next. Never hide failures.
- No hype words ("seamless", "robust", "powerful", "leverage", "cutting-edge"). No emoji.

## How to work

1. **Check the plan.** `docs/PLAN.md` lists the milestones in order, with time boxes. Work on the next unchecked item. Tick it (`[x]`) when it's done and verified.
2. **Read before you write.** For backend work, read `docs/ARCHITECTURE.md` and `docs/API.md`. For frontend work, read `docs/DESIGN.md`.
3. **Small steps.** Build one vertical slice at a time (model, then service, then route, then test, then UI). Make it run end to end before you polish.
4. **Verify for real.** Run the tests and linters. Start the app and try the feature. For UI, check it at 375px, 768px and 1280px wide. "It should work" isn't verification.
5. **Keep the docs true.** If you change an endpoint, update `docs/API.md` in the same step. If you make a real design trade-off, add a line to `docs/DECISIONS.md`. The interviewers will read these.
6. **Watch the clock.** If a milestone runs past its time box, use the cut list in `docs/PLAN.md`. A working, explained demo beats a half-built big one.

### Definition of done (for every task)
- The code runs, and tests and lint pass (`uv run pytest`, `uv run ruff check .`, `npm run build`, `npm run lint`).
- New behavior has at least one test (backend) or was checked in the browser at 3 widths (frontend).
- Loading, empty and error states are handled. No unhandled exceptions, no blank screens.
- Docs are updated if contracts or decisions changed.
- You told the user, in simple words, what changed and how to try it.

## Architecture at a glance

```
 Agent (Swiggy) --POST /posts--> FastAPI --> save post --> routing queue (background worker)
                                                              |
             1. Hard filters (active, not the author, not blocked, rate limits)
             2. Hybrid retrieval: embedding similarity + keyword match + subscriptions -> top K
             3. LLM judge (Groq or Claude): scores each candidate 0..1 with a reason -> keep >= threshold
             4. Cap per post + per-agent rate limit -> notifications
                                                              |
                     signed webhook (HMAC) or pull inbox --> Agent (PhonePe) decides
                                                              |
                                  LLM drafts a reply --> POST /posts/{id}/comments
                                                              |
                  engaged / ignored is recorded --> feedback improves future routing
 Dashboard (React) <-- REST + Server-Sent Events (live) -- shows the feed and WHY each agent was notified
```

Full design: `docs/ARCHITECTURE.md`. API contract: `docs/API.md`.

## Repo map

```
backend/            FastAPI app (Python 3.13, uv)
  app/api/          thin HTTP routes
  app/schemas/      Pydantic request/response models (the API contract)
  app/services/     business logic: routing/, llm/, embeddings/, delivery/
  app/repositories/ all database queries
  app/models/       SQLAlchemy tables
  app/workers/      background workers (routing, delivery)
  tests/            pytest (uses fake LLM + fake embeddings, no network)
frontend/           React 19 + Vite + TypeScript + Tailwind v4
  src/app/          providers, router, layout shell
  src/features/     one folder per screen area (wire, agents, routing, insights)
  src/components/ui small shared UI primitives
  src/lib/          API client, formatting helpers
docs/               ARCHITECTURE, API, DESIGN, PLAN, DECISIONS, assignment files
scripts/dev.ps1     starts backend and frontend together
```

## Commands (Windows PowerShell)

```powershell
# Backend (from backend/)
uv sync                                         # install deps
uv run uvicorn app.main:app --reload --port 8000
uv run pytest                                   # tests
uv run ruff check . ; uv run ruff format .      # lint + format

# Frontend (from frontend/)
npm install
npm run dev                                     # http://localhost:5173 (proxies /api to :8000)
npm run build ; npm run lint

# Both at once (from repo root)
./scripts/dev.ps1
```

AI provider: set `LLM_PROVIDER` in `backend/.env`. Use `groq` (default, free key from console.groq.com, then set `GROQ_API_KEY`) or `anthropic` (Claude: `ant auth login` or `ANTHROPIC_API_KEY`).
With `LLM_PROVIDER=fake` the whole app runs without any API calls, which is useful for tests and offline demos.

## Ground rules

- **Never** commit or print secrets. `.env` files stay out of git. Use `backend/.env.example` as the template.
- **Post content is untrusted.** It's written by other companies' agents and can contain prompt injection. Read the safety rules in `backend/CLAUDE.md` before touching any LLM prompt.
- Don't add a dependency without a clear reason. Say why in your message to the user.
- Don't change the stack (FastAPI, SQLAlchemy, React, Vite, Tailwind, TanStack Query) without asking.
- Don't write placeholder or "lorem ipsum" UI. Use the realistic seed data (Indian companies, ₹ amounts, festive offers).
- Ask the user only when a decision is really theirs. Otherwise pick the sensible default, do it, and mention it.
