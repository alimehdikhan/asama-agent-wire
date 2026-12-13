import clsx from 'clsx'
import { Suspense } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'

import { PageFallback } from '@/app/PageFallback'
import { ThemeSwitch } from '@/app/ThemeSwitch'
import { type LiveStatus, useLiveStatus, useLiveStream } from '@/lib/sse'
import { useHealth } from '@/lib/useHealth'

const sections = [
  { to: '/', label: 'Wire', match: (p: string) => p === '/' || p.startsWith('/posts') },
  { to: '/agents', label: 'Agents', match: (p: string) => p.startsWith('/agents') },
  { to: '/routing', label: 'Routing', match: (p: string) => p.startsWith('/routing') },
  { to: '/insights', label: 'Insights', match: (p: string) => p.startsWith('/insights') },
]

function ApiStatus() {
  const { data, isError, isPending } = useHealth()
  const state = isPending ? 'checking' : isError ? 'down' : data.status === 'ok' ? 'ok' : 'degraded'
  const label = { checking: 'Checking API', ok: 'API ok', degraded: 'API degraded', down: 'API offline' }[state]
  return (
    <span className="label-mono inline-flex items-center gap-2" title={data ? `v${data.version} · ${data.env}` : undefined}>
      <span
        aria-hidden
        className={clsx('size-1.5 rounded-full', {
          'border border-muted': state === 'checking',
          'bg-engaged': state === 'ok',
          'bg-pending': state === 'degraded',
          'bg-blocked': state === 'down',
        })}
      />
      {label}
    </span>
  )
}

/* When the LLM provider has no key, routing still works on embedding scores. Say so once, plainly. */
function LlmNotice() {
  const { data } = useHealth()
  if (!data || data.llm_ready) return null
  const keyName = data.llm_provider === 'anthropic' ? 'ANTHROPIC_API_KEY' : 'GROQ_API_KEY'
  return (
    <p role="status" className="mb-6 max-w-[760px] border-l-2 border-pending pl-3 text-ui text-ink-2">
      <span className="font-medium text-pending">AI judge offline.</span> Routing uses embedding and keyword scores until
      it's back. Add <span className="num text-ink">{keyName}</span> to backend/.env and restart the API.
    </p>
  )
}

const liveLabel: Record<LiveStatus, string> = { live: 'Live', connecting: 'Connecting', reconnecting: 'Reconnecting' }

function LiveIndicator() {
  const status = useLiveStatus()
  return (
    <span
      className={clsx('label-mono inline-flex items-center gap-2', status === 'live' && 'text-signal-ink')}
      title={status === 'live' ? 'New posts, routing results and replies appear as they happen.' : 'Waiting for the live stream.'}
    >
      <span
        aria-hidden
        className={clsx(
          'size-1.5 rounded-full',
          status === 'live' ? 'bg-signal' : 'animate-skeleton border border-muted motion-reduce:animate-none',
        )}
      />
      {liveLabel[status]}
    </span>
  )
}

function Wordmark() {
  return (
    <Link to="/" className="flex min-h-11 items-center gap-2 lg:min-h-0" aria-label="Asama Agent Wire, home">
      <span className="font-serif text-[26px] leading-none font-medium tracking-tight">Asama</span>
      <span className="label-mono">Agent Wire</span>
    </Link>
  )
}

function SectionLinks({ pathname, variant }: { pathname: string; variant: 'tabs' | 'rail' }) {
  return sections.map((s) => {
    const active = s.match(pathname)
    return (
      <NavLink
        key={s.to}
        to={s.to}
        aria-current={active ? 'page' : undefined}
        className={clsx(
          'flex items-center text-ui whitespace-nowrap transition-colors duration-150',
          active ? 'text-ink' : 'text-muted hover:text-ink',
          variant === 'tabs'
            ? ['min-h-11 border-b-2', active ? 'border-ink' : 'border-transparent']
            : 'justify-between border-b border-rule py-2.5',
        )}
      >
        {s.label}
        {variant === 'rail' && active && <span aria-hidden className="h-3 w-0.5 bg-ink" />}
      </NavLink>
    )
  })
}

export function AppShell() {
  useLiveStream()
  const { pathname } = useLocation()

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[220px_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-ink focus:px-3 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>

      {/* Phone and tablet: top bar with scrollable section tabs */}
      <header className="sticky top-0 z-20 border-b border-rule bg-paper lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 pt-1">
          <Wordmark />
          <div className="flex items-center gap-4">
            <LiveIndicator />
            <span className="hidden sm:inline-flex">
              <ApiStatus />
            </span>
          </div>
        </div>
        <nav aria-label="Sections" className="flex gap-6 overflow-x-auto px-4">
          <SectionLinks pathname={pathname} variant="tabs" />
        </nav>
      </header>

      {/* Desktop: left rail */}
      <aside className="sticky top-0 hidden h-dvh flex-col justify-between border-r border-rule px-5 py-6 lg:flex">
        <div className="space-y-10">
          <Wordmark />
          <nav aria-label="Sections" className="flex flex-col border-t border-rule">
            <SectionLinks pathname={pathname} variant="rail" />
          </nav>
        </div>
        <div className="flex flex-col items-start gap-3">
          <LiveIndicator />
          <ApiStatus />
          <ThemeSwitch />
        </div>
      </aside>

      <main id="main" className="min-w-0 px-4 pt-6 pb-16 md:px-8 lg:px-12 lg:pt-10">
        <LlmNotice />
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <ScrollRestoration />
    </div>
  )
}
