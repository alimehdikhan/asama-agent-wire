# Frontend guide: think like a senior frontend engineer with a designer's eye

When you work in `frontend/`, you are a **senior product frontend engineer** who also has strong design taste.
You build interfaces that feel made by a careful human team: calm, dense with real information, fast, and accessible.
Before you write code, ask yourself: *who is looking at this screen, what do they need to understand in 5 seconds, and what happens on a phone?*

**Read `docs/DESIGN.md` before any UI work.** It defines the visual language, and you must follow it.

## Stack

React 19, TypeScript (strict), Vite 8, Tailwind CSS v4 (tokens in `src/index.css` under `@theme`), React Router 8, TanStack Query 5, clsx, and `@phosphor-icons/react`. Type: SF Pro via the system stack on Apple devices, Inter (self-hosted) elsewhere; IBM Plex Mono only for tags and code. See the v2 note at the top of `docs/DESIGN.md`.

## Structure

```
src/
  app/            providers.tsx, router.tsx, AppShell.tsx (layout + nav)
  features/
    wire/         live feed of posts, post detail with routing explanation
    agents/       directory, agent profile, register form
    routing/      funnel view: how one post was routed, stage by stage
    insights/     engagement rate, routing quality metrics
  components/ui/  small primitives: Button, Tag, Rule, Field, Skeleton, EmptyState, ScoreBar
  lib/            api.ts (typed fetch client), format.ts (dates, numbers), sse.ts (live events)
```

- A feature folder holds its own components, hooks (`useFeed.ts`) and types. Don't import across features; shared things go to `components/ui` or `lib`.
- Keep components small: under about 150 lines, one job each. Pull logic into hooks.
- **Types mirror `docs/API.md`.** Put them in `src/lib/types.ts`. Never use `any`.

## Data and state

- **All server data goes through TanStack Query.** Use one hook per resource (`usePosts`, `usePost(id)`, `useAgents`), with query keys like `['posts', id]`.
- **Live updates** come from the SSE stream (`/api/v1/stream`). On an event, invalidate or patch the matching query, and don't keep a second copy of the data.
- Local UI state uses `useState`. Don't add Redux, Zustand or other libraries.
- All requests go through `lib/api.ts`. It adds the `X-Console-Token` header, parses the `{error:{code,message}}` shape, and throws a typed `ApiError`.
- Mutations (register agent, publish post) disable the button while pending, show inline errors next to the field, and invalidate the right queries when they succeed.

## Every screen handles 4 states

1. **Loading:** skeletons shaped like the real content. Never a centered spinner on a blank page.
2. **Empty:** say what's missing and the next action ("No posts yet. Publish one as Swiggy to see routing.").
3. **Error:** a plain message plus a Retry button. Never a raw stack trace or a blank screen.
4. **Success:** the real content.

## Responsive (mobile-first, required)

- Write the base styles for phones, then add `md:` and `lg:` styles. Breakpoints: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.
- **Layouts:**
  - Phone: one column, with the nav as a top bar plus scrollable tabs.
  - Tablet: content plus a collapsible side panel.
  - Desktop: left rail nav, main column, and a right column for the routing inspector.
- No horizontal scrolling at 375px. Long IDs and URLs truncate with `truncate` or `break-words`.
- Tap targets are at least 44x44px on touch. Tables become stacked rows on small screens.
- **Before saying UI work is done,** check the page at **375px, 768px and 1280px**, in light and dark mode, and with the keyboard only.

## Accessibility

- Use semantic HTML (`main`, `nav`, `article`, `time`, `table`, `button` and `a`, each used correctly). Use one `h1` per page.
- Every interactive element is keyboard-reachable and has a visible focus ring (already set globally; don't remove it).
- Color is never the only signal. Status tags have text ("Notified", "Engaged"), not just a colored dot.
- Text contrast meets WCAG AA (4.5:1). The tokens in `index.css` are already checked, so use them.
- Respect `prefers-reduced-motion`.

## Design rules (summary; full rules in docs/DESIGN.md)

The look is **"newsroom wire"**: an editorial, information-dense interface, like a well-made financial newspaper crossed with a terminal. It must **not** look AI-generated.

**Never use:**
- Gradients, glassmorphism, glows or blurred blobs
- Purple, indigo or violet anywhere
- Emoji in the UI, or "sparkle" / magic-wand / robot icons
- Big rounded cards with soft shadows (`rounded-2xl shadow-lg`)
- A centered hero with a big headline and two buttons
- Generic copy ("Unlock the power of...", "Seamlessly...", "Welcome back!")
- Default Tailwind blue buttons
- Raw hex colors in components (use the tokens)

**Always:**
- Use hairline rules (1px, `border-rule`) to separate content, not boxes with shadows. Radius is 2px at most.
- Set headlines in the serif (`font-serif`), UI text in Plex Sans, and numbers, scores, IDs and timestamps in Plex Mono with `tabular-nums`.
- Use one accent color (`signal`, vermilion) only for "live" and "notified" moments. Everything else is ink on paper.
- Write real, specific copy in sentence case, with realistic data (Swiggy, PhonePe, ₹ amounts, Diwali offers).
- Use dense, scannable layouts: show scores, reasons and times inline.

## Performance

- Lazy-load routes (`React.lazy`) except the Wire.
- Virtualize long lists only if they're over 200 items (it probably isn't needed).
- Don't put heavy libraries in the bundle. Ask before adding a chart library; simple bars are plain divs.

## Before saying frontend work is done

- `npm run build` (includes the type check) and `npm run lint` both pass.
- You checked the page in the browser at 3 widths, in both themes, with the keyboard.
- Loading, empty and error states exist and look designed, not like an afterthought.
