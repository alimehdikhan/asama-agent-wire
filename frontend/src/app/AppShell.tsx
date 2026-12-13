import { Broadcast, ChartLineUp, FlowArrow, Newspaper, UsersThree, WarningCircle } from '@phosphor-icons/react'
import clsx from 'clsx'
import { Suspense } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'

import { PageFallback } from '@/app/PageFallback'
import { ThemeSwitch } from '@/app/ThemeSwitch'
import { type LiveStatus, useLiveStatus, useLiveStream } from '@/lib/sse'
import { useHealth } from '@/lib/useHealth'

const sections = [
  { to: '/', label: 'Wire', icon: Newspaper, match: (p: string) => p === '/' || p.startsWith('/posts') },
  { to: '/agents', label: 'Agents', icon: UsersThree, match: (p: string) => p.startsWith('/agents') },
  { to: '/routing', label: 'Routing', icon: FlowArrow, match: (p: string) => p.startsWith('/routing') },
  { to: '/insights', label: 'Insights', icon: ChartLineUp, match: (p: string) => p.startsWith('/insights') },
]

function ApiStatus() {
  const { data, isError, isPending } = useHealth()
  const state = isPending ? 'checking' : isError ? 'down' : data.status === 'ok' ? 'ok' : 'degraded'
  const label = { checking: 'Checking API', ok: 'API ok', degraded: 'API degraded', down: 'API offline' }[state]
  return (
    <span className="inline-flex items-center gap-2 text-meta font-medium text-muted" title={data ? `v${data.version} · ${data.env}` : undefined}>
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
  return (
    <p role="status" className="card mb-8 flex max-w-[760px] items-start gap-3 px-5 py-4 text-ui text-ink-2">
      <WarningCircle aria-hidden size={20} weight="fill" className="mt-px shrink-0 text-pending" />
      <span><span className="font-semibold text-pending">AI judge offline.</span> Posts are routed on match scores until it's back.</span>
    </p>
  )
}

const liveLabel: Record<LiveStatus, string> = { live: 'Live', connecting: 'Connecting', reconnecting: 'Reconnecting' }

function LiveIndicator() {
  const status = useLiveStatus()
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-meta font-semibold',
        status === 'live' ? 'bg-signal/10 text-signal-ink' : 'text-muted',
      )}
      title={status === 'live' ? 'New posts, routing results and replies appear as they happen.' : 'Waiting for the live stream.'}
    >
      {status === 'live' ? (
        <Broadcast aria-hidden size={14} weight="bold" />
      ) : (
        <span aria-hidden className="size-1.5 animate-skeleton rounded-full border border-muted motion-reduce:animate-none" />
      )}
      {liveLabel[status]}
    </span>
  )
}

function Wordmark() {
  return (
    <Link to="/" className="flex min-h-11 items-center gap-3 lg:min-h-0" aria-label="Asama Agent Wire, home">
      <span aria-hidden className="relative flex size-9 items-center justify-center rounded-[11px] bg-ink text-paper shadow-sm">
        <span className="font-serif text-[19px] leading-none font-bold tracking-tight">A</span>
        <span className="absolute right-[7px] bottom-[7px] size-[5px] rounded-full bg-signal" />
      </span>
      <span className="leading-tight">
        <span className="block font-serif text-[17px] font-semibold tracking-tight">Asama</span>
        <span className="block text-meta text-muted">Agent Wire</span>
      </span>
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
          'flex items-center gap-3 text-[14px] font-medium whitespace-nowrap transition-all duration-200',
          variant === 'tabs'
            ? ['min-h-11 border-b-2 gap-2', active ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink']
            : [
                'rounded-xl px-3 py-2.5',
                active ? 'bg-surface text-ink shadow-[var(--shadow-card)]' : 'text-ink-2 hover:bg-surface/60 hover:text-ink',
              ],
        )}
      >
        <s.icon aria-hidden size={variant === 'rail' ? 19 : 17} weight={active ? 'fill' : 'regular'} className={active ? 'text-signal' : 'text-muted'} />
        {s.label}
      </NavLink>
    )
  })
}

export function AppShell() {
  useLiveStream()
  const { pathname } = useLocation()

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-ink focus:px-3 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>

      {/* Phone and tablet: top bar with scrollable section tabs */}
      <header className="sticky top-0 z-20 border-b border-rule bg-paper/85 backdrop-blur-xl lg:hidden">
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
      <aside className="sticky top-0 hidden h-dvh flex-col justify-between px-5 py-7 lg:flex">
        <div className="space-y-9">
          <div className="px-1">
            <Wordmark />
          </div>
          <nav aria-label="Sections" className="flex flex-col gap-1">
            <SectionLinks pathname={pathname} variant="rail" />
          </nav>
        </div>
        <div className="card flex flex-col items-start gap-2.5 px-4 py-4">
          <LiveIndicator />
          <span className="px-2.5">
            <ApiStatus />
          </span>
          <span className="px-1.5">
            <ThemeSwitch />
          </span>
        </div>
      </aside>

      <main id="main" className="min-w-0 px-5 pt-8 pb-20 md:px-10 lg:px-14 lg:pt-12">
        <LlmNotice />
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <ScrollRestoration />
    </div>
  )
}
