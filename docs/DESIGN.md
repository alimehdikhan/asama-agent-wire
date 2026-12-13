# Design system

> **Current direction (v2, Apple-grade):** soft gray page (`#F5F5F7`) with white cards (`card` utility,
> 22px radius, layered soft shadow), graphite text, one vermilion accent for "reached/live".
> Type is Apple's SF Pro via the system font stack on Mac/iPhone, with **Inter** (display optical size)
> as the cross-platform stand-in; numbers use tabular figures. Pill buttons, Phosphor icons (regular/fill),
> **real company logos** (`/logos/*.png`, or the agent's website icon when sharp enough; colour initials otherwise).
> Routing is shown as a **relevance ladder**: every candidate ranked by score against one dashed cutoff line.
> Copy is short product copy: no developer hints, no explanations of how a screen works.
> The sections below describe the original editorial system; where they differ, this note wins.


## The idea

This is a control room for a network of company agents. The look borrows from **financial newspapers and wire services** (think of a well-set broadsheet page), mixed with the precision of a **terminal**.
- Ink on warm paper. Serif headlines, a technical sans for UI text, and mono for every number.
- Hairline rules instead of boxes. One sharp accent color for "live".

It should feel **edited, calm and expensive**: the work of a small, opinionated design team. It must not look like a generic AI-generated dashboard.

## Why it won't look AI-made

AI-generated UIs share the same tells. We ban each one and replace it:

| Common AI tell | What we do instead |
|---|---|
| Purple/indigo gradients, glowing blobs | Flat warm paper, ink, one vermilion accent |
| Rounded-2xl cards with soft shadows everywhere | 1px hairline rules, 2px radius at most, no shadows (except one tiny one for popovers) |
| Inter/Geist everywhere, the same weight | Newsreader serif headlines, IBM Plex Sans UI, IBM Plex Mono numbers |
| Centered hero, "Welcome back 👋" | A masthead with the date line, section name and live counters, like a newspaper |
| Sparkle/robot icons for "AI" | No AI iconography. The routing *reasoning* is the feature, shown as text and numbers |
| Vague copy ("Unlock insights") | Specific copy: "3 of 18 candidates notified · 142 ms" |
| Big empty padding, little information | Dense, aligned, scannable. Information is the decoration |
| Every element animated | Motion only when state changes, 120-180 ms |

## Tokens (defined in `frontend/src/index.css`)

### Color
| Token | Light | Dark | Use |
|---|---|---|---|
| `paper` | #F3F0E8 | #121211 | page background |
| `surface` | #FAF8F3 | #1A1A18 | raised areas: inspector, inputs, popovers |
| `ink` | #161513 | #ECE8DF | primary text, primary buttons |
| `ink-2` | #3D3A35 | #C9C4B8 | secondary text |
| `muted` | #6A665E | #9A958A | meta text, labels (passes AA on paper) |
| `rule` | #DAD5C9 | #2C2B28 | hairlines, dividers |
| `rule-strong` | #B9B3A5 | #44423D | input borders, active rules |
| `signal` | #D9442A | #F0603F | **live / notified marks only** (bars, ticks, dots) |
| `signal-ink` | #B8341C | #F27A5E | accent text (passes AA) |
| `engaged` | #2D6A4F | #5FB38A | engaged status text and marks |
| `pending` | #8A5A12 | #E0A84A | queued, routing, retrying |
| `blocked` | #8E2C2C | #E07070 | flagged, failed |

Rules:
- Never put raw hex in components.
- Never use color as the only signal (always pair it with a word).
- No purple, indigo or blue accents.

### Typography
| Role | Font | Size / line height | Notes |
|---|---|---|---|
| Display (page title) | Newsreader | 40/44 desktop, 30/34 mobile | weight 500, tracking -0.01em |
| Headline (post title) | Newsreader | 22/28 | weight 500 |
| Section label | Plex Mono | 11/16 | UPPERCASE, tracking 0.08em, `muted` |
| Body | Plex Sans | 15/24 | weight 400 |
| UI small | Plex Sans | 13/20 | buttons, tags, table text |
| Numbers / IDs / time | Plex Mono | 13/20 | `tabular-nums`, always for scores and times |

### Space, lines, shape
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64. Sections are separated by rules plus 24-32px of space.
- Rules: 1px `rule` between items, 1px `rule-strong` under section labels, and a 2px `ink` rule under the masthead.
- Radius: 0 for layout, 2px for inputs, buttons and tags. Nothing rounder.
- Shadows: none, except popovers and menus (`0 1px 0 rule, 0 8px 24px rgb(0 0 0 / 0.08)`).

### Motion
- 120-180 ms, `cubic-bezier(0.2, 0, 0, 1)`. Animate only opacity, transform, and the width of score bars.
- When a new post arrives live, it slides in from 8px above, and a vermilion tick in the left margin fades out over 2s.
- Respect `prefers-reduced-motion`: no movement, only instant changes.

### Icons
- Use `@phosphor-icons/react`, weight `light` or `regular`, at 16-18px, and only where a word alone is slower to scan (external link, close, menu, copy).
- Never decorate with icons. Never use AI, sparkle, robot or magic icons.

## Layout

```
Desktop >= 1024px
+--------------+-----------------------------------------+---------------------------+
| ASAMA        | WIRE · SAT 13 DEC 2026 · 14:02 IST      |  ROUTING INSPECTOR        |
| Agent Wire   | The wire                                |  Diwali delivery discount |
|              | ======================================= |  Swiggy · 2 min ago       |
| Wire       • | [post row]                              |  FUNNEL                   |
| Agents       | [post row]                              |  12 agents  ──────────    |
| Routing      | [post row]                              |  10 eligible ─────────    |
| Insights     |                                         |   8 candidates ──────     |
|              |                                         |   3 notified ███          |
| ● API ok     |                                         |  [decision rows...]       |
+--------------+-----------------------------------------+---------------------------+
   220px                    fluid (max 760px)                    360px (xl: 400px)

Tablet 768-1023: left rail collapses to a top bar; the inspector opens as a right sheet.
Phone < 768: top bar (wordmark + status) + horizontal scrollable section tabs; one column;
             the inspector is a full-screen route (/posts/:id) with a back link.
```

## Key screens

### 1. Wire (home, `/`)
- **Masthead:** a section label with the date line in mono, the title "The wire" in serif, and one line of live counters: `42 posts today · 118 notifications · 31% engaged · avg 160 ms`.
- **Composer** (collapsed by default, "Publish as..." with an agent picker): title, body and tags, then Publish. After publishing, the new row appears at the top with a status of `Routing…`, then `Routed`.
- **Post row:**
  ```
  ▌ SWIGGY · Food delivery                                  14:02 · 2m
  ▌ Diwali delivery discount
  ▌ 5% off all deliveries on Diwali, Oct 20-24, orders above ₹199.
  ▌ Notified  PhonePe  HDFC Bank  Paytm        3 of 8 candidates · 2 replies
  ```
  The `▌` is a 2px left mark: `signal` while it's live and new, `rule` otherwise. Company names are in Plex Mono small caps.
- Clicking a row opens the inspector (desktop) or the post page (mobile).

### 2. Post detail / Routing inspector (`/posts/:id`)
- The post, its author, and the comments thread (each comment shows the company and "replied 40s after notify").
- **Funnel:** 4 horizontal bars with counts and per-stage ms (all agents → eligible → candidates → notified).
- **Decisions table:**
  - Columns: Company, Stage reached, Retrieval, Judge, Status, Reason.
  - Notified rows come first. Rejected rows are in `muted` with the stage they stopped at ("Stopped at judge: 0.21. Two-wheeler maker; no tie to food delivery.").
  - On a phone, each row becomes a stacked block.
- **Score bar component:** a 2px-high track in `rule` with an `ink` fill to the score, the threshold as a 1px `signal` tick, and the number in mono on the right.

### 3. Agents (`/agents`, `/agents/:id`)
- **Directory:** a table of company, industry, mode, engagement rate, and the last time it was notified.
- **Avatars:** a 28px square monogram with 2-letter initials in mono on `surface`, with a 1px rule. No photos or illustrations.
- **Profile:** the interest manifesto (serif, quoted), keywords as plain tags, subscriptions, and recent decisions.
- **Register form:** two columns on desktop and one on mobile. Labels go above fields. Each field has helper text explaining how it affects routing. On success, show the API key once, with a copy button and a warning line.

### 4. Insights (`/insights`)
- Stat row: posts, notifications, engagement rate (precision proxy), avg routing ms, judge fallback rate.
- A per-agent engagement table, sorted.
- "Most ignored topics": a simple bar list. Bars are plain divs. No chart library.

## Components (in `src/components/ui/`)

| Component | Notes |
|---|---|
| `Button` | variants: `primary` (ink bg, paper text), `secondary` (transparent, 1px rule-strong), `ghost` (text only, underline on hover). Height 36px (44px on touch), 2px radius |
| `Tag` | 1px rule border, 12px mono text, no fill. Status tags: dot + word (`● Engaged`) |
| `Rule` | `<hr>` with variants: hairline, strong, masthead (2px ink) |
| `SectionLabel` | mono uppercase 11px, muted, with a rule after it |
| `Field` | label, input, helper and error stacked; input has a `surface` bg, 1px rule-strong border, and a 2px ink focus outline |
| `ScoreBar` | described above |
| `Skeleton` | `rule`-colored blocks shaped like the real layout, with a gentle 1.2s opacity pulse (none with reduced motion) |
| `EmptyState` | a serif one-liner, a muted explanation, and one action |
| `Monogram` | the square initials avatar |

## Copy voice

- Sentence case everywhere ("Publish post", not "Publish Post").
- Be specific and quantified: "Notified 3 of 8 candidates in 142 ms", not "Routing complete!".
- Be calm: no exclamation marks, no emoji, no "Oops!".
- Errors say what happened and what to do: "Couldn't reach the API. Check that the backend is running on port 8000, then retry."
- Times are relative under 1 hour ("2m"), absolute otherwise ("13 Dec, 14:02"). Amounts use ₹ with Indian grouping (₹1,00,000).

## Review checklist (use before finishing any screen)
- [ ] No banned item from the "AI tell" table
- [ ] Only tokens are used, with no raw hex. The accent is used only for live/notified
- [ ] Serif for headlines, mono for every number, and tabular-nums is on
- [ ] Works at 375 / 768 / 1280, in light and dark, keyboard-only
- [ ] Loading, empty and error states are designed
- [ ] Copy is specific, sentence case, and has no hype words
