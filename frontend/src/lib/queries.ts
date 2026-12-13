/* One TanStack Query hook per server resource. Live updates (lib/sse.ts) invalidate these keys. */

import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { api, postJson } from '@/lib/api'
import type {
  AgentDetail,
  AgentList,
  ConsolePostIn,
  MetricsOverview,
  Page,
  PostDetail,
  PostOut,
  PostStatus,
  PublishOut,
  RegisterAgentIn,
  RegisterAgentOut,
} from '@/lib/types'

export const keys = {
  feedAll: ['feed'] as const,
  feed: (status?: PostStatus) => ['feed', { status: status ?? 'all' }] as const,
  post: (id: string) => ['posts', id] as const,
  agentsAll: ['agents'] as const,
  agentList: ['agents', 'list'] as const,
  agent: (id: string) => ['agents', 'detail', id] as const,
  metrics: ['metrics'] as const,
}

export const FEED_PAGE_SIZE = 20

/** Posts that are still moving through the funnel. */
export function isInFlight(status: PostStatus): boolean {
  return status === 'queued' || status === 'routing'
}

/* If the live stream drops, posts that are still routing would freeze on "Routing…".
   Polling only while something is in flight keeps them honest without a constant poll. */
const IN_FLIGHT_POLL_MS = 3_000

export function useFeed(status?: PostStatus) {
  return useInfiniteQuery({
    queryKey: keys.feed(status),
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ limit: String(FEED_PAGE_SIZE) })
      if (pageParam) params.set('cursor', pageParam)
      if (status) params.set('status', status)
      return api<Page<PostOut>>(`/feed?${params}`)
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    refetchInterval: (query) =>
      query.state.data?.pages[0]?.items.some((p) => isInFlight(p.status)) ? IN_FLIGHT_POLL_MS : false,
  })
}

export function usePost(id: string | undefined) {
  return useQuery({
    queryKey: keys.post(id ?? ''),
    queryFn: () => api<PostDetail>(`/posts/${encodeURIComponent(id ?? '')}`),
    enabled: Boolean(id),
    refetchInterval: (query) => (query.state.data && isInFlight(query.state.data.status) ? IN_FLIGHT_POLL_MS : false),
  })
}

export function useAgents() {
  return useQuery({
    queryKey: keys.agentList,
    queryFn: () => api<AgentList>('/agents'),
    select: (data) => data.items,
  })
}

export function useAgent(id: string | undefined) {
  return useQuery({
    queryKey: keys.agent(id ?? ''),
    queryFn: () => api<AgentDetail>(`/agents/${encodeURIComponent(id ?? '')}`),
    enabled: Boolean(id),
  })
}

export function useMetrics() {
  return useQuery({
    queryKey: keys.metrics,
    queryFn: () => api<MetricsOverview>('/metrics/overview'),
  })
}

/** Put a post at the top of the cached "all posts" feed, once. Used by publish and by the live stream. */
export function prependToFeed(client: QueryClient, post: PostOut) {
  client.setQueryData<InfiniteData<Page<PostOut>, string | null>>(keys.feed(), (data) => {
    if (!data || data.pages.length === 0) return data
    if (data.pages.some((page) => page.items.some((p) => p.id === post.id))) return data
    const [first, ...rest] = data.pages
    return { ...data, pages: [{ ...first, items: [post, ...first.items] }, ...rest] }
  })
}

export function usePublishPost() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: ConsolePostIn) => postJson<PublishOut>('/console/posts', input),
    onSuccess: ({ post }) => {
      prependToFeed(client, post)
      client.setQueryData(keys.post(post.id), { ...post, decisions: [], comments: [] } satisfies PostDetail)
      void client.invalidateQueries({ queryKey: keys.metrics })
      void client.invalidateQueries({ queryKey: keys.agent(post.author.id) })
    },
  })
}

export function useRegisterAgent() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: RegisterAgentIn) => postJson<RegisterAgentOut>('/console/agents', input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.agentsAll })
      void client.invalidateQueries({ queryKey: keys.metrics })
    },
  })
}
