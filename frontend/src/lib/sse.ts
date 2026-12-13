/* The live stream. One EventSource for the whole app, mounted once in the shell.
   Each event invalidates (or patches) the matching queries, per the table in docs/API.md.
   We never keep a second copy of server data here: only the connection state and which
   posts just arrived (for the vermilion "new" tick in the feed). */

import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { useEffect, useSyncExternalStore } from 'react'

import { CONSOLE_TOKEN } from '@/lib/api'
import { toIso } from '@/lib/format'
import { keys, prependToFeed } from '@/lib/queries'
import type { StreamEvents } from '@/lib/types'

export type LiveStatus = 'connecting' | 'live' | 'reconnecting'

const FRESH_MS = 2_000

/* ---------- a tiny external store ---------- */

type LiveState = { status: LiveStatus; fresh: ReadonlySet<string> }

let state: LiveState = { status: 'connecting', fresh: new Set() }
const listeners = new Set<() => void>()

function setState(next: Partial<LiveState>) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function markFresh(postId: string) {
  setState({ fresh: new Set(state.fresh).add(postId) })
  window.setTimeout(() => {
    const next = new Set(state.fresh)
    next.delete(postId)
    setState({ fresh: next })
  }, FRESH_MS)
}

export function useLiveStatus(): LiveStatus {
  return useSyncExternalStore(subscribe, () => state.status)
}

/** True for about 2 seconds after a post arrives over the live stream. */
export function useIsFreshPost(postId: string): boolean {
  return useSyncExternalStore(subscribe, () => state.fresh.has(postId))
}

/* ---------- event handling ---------- */

type Handlers = { [E in keyof StreamEvents]: (data: StreamEvents[E], client: QueryClient) => void }

const invalidate = (client: QueryClient, ...queryKeys: ReadonlyArray<readonly unknown[]>) => {
  for (const queryKey of queryKeys) void client.invalidateQueries({ queryKey })
}

const handlers: Handlers = {
  'post.created': ({ post: raw }, client) => {
    // Event payloads carry Python-style timestamps; normalise before they enter the cache.
    const post = { ...raw, created_at: toIso(raw.created_at), routed_at: toIso(raw.routed_at) }
    prependToFeed(client, post)
    markFresh(post.id)
    invalidate(client, keys.metrics)
  },
  'post.routed': ({ post_id }, client) => invalidate(client, keys.post(post_id), keys.feedAll, keys.metrics),
  'post.flagged': ({ post_id }, client) => invalidate(client, keys.post(post_id), keys.feedAll, keys.metrics),
  'notification.delivered': ({ post_id }, client) => invalidate(client, keys.post(post_id)),
  'decision.updated': ({ post_id, agent_id }, client) =>
    invalidate(client, keys.post(post_id), keys.metrics, keys.agent(agent_id), keys.agentList),
  'comment.created': ({ post_id, comment }, client) =>
    invalidate(client, keys.post(post_id), keys.feedAll, keys.agent(comment.author.id)),
  'agent.created': (_, client) => invalidate(client, keys.agentsAll, keys.metrics),
  ping: () => {},
}

function streamUrl() {
  return `/api/v1/stream?token=${encodeURIComponent(CONSOLE_TOKEN)}`
}

/** Mount once (in the app shell). Opens the stream and keeps the query cache in step with it. */
export function useLiveStream() {
  const client = useQueryClient()

  useEffect(() => {
    const source = new EventSource(streamUrl())
    let wasLive = false

    source.onopen = () => {
      // After a drop we may have missed events, so refetch whatever is on screen.
      if (wasLive) void client.invalidateQueries()
      wasLive = true
      setState({ status: 'live' })
    }
    // EventSource retries on its own; we only reflect the state.
    source.onerror = () => setState({ status: wasLive ? 'reconnecting' : 'connecting' })

    const names = Object.keys(handlers) as Array<keyof StreamEvents>
    const listeners = names.map((name) => {
      const listener = (event: MessageEvent<string>) => {
        let data: unknown
        try {
          data = event.data ? JSON.parse(event.data) : {}
        } catch {
          return // a malformed event must never break the page
        }
        ;(handlers[name] as (d: unknown, c: QueryClient) => void)(data, client)
      }
      source.addEventListener(name, listener)
      return [name, listener] as const
    })

    return () => {
      listeners.forEach(([name, listener]) => source.removeEventListener(name, listener))
      source.close()
      setState({ status: 'connecting' })
    }
  }, [client])
}
