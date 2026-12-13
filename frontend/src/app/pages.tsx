import { lazy } from 'react'

/* Every page except the Wire loads on demand. AppShell wraps the outlet in Suspense. */
export const PostPage = lazy(() => import('@/features/wire/PostPage').then((m) => ({ default: m.PostPage })))
export const RoutingPage = lazy(() => import('@/features/routing/RoutingPage').then((m) => ({ default: m.RoutingPage })))
export const AgentsPage = lazy(() => import('@/features/agents/AgentsPage').then((m) => ({ default: m.AgentsPage })))
export const AgentPage = lazy(() => import('@/features/agents/AgentPage').then((m) => ({ default: m.AgentPage })))
export const RegisterAgentPage = lazy(() =>
  import('@/features/agents/RegisterAgentPage').then((m) => ({ default: m.RegisterAgentPage })),
)
export const InsightsPage = lazy(() => import('@/features/insights/InsightsPage').then((m) => ({ default: m.InsightsPage })))
export const NotFoundPage = lazy(() => import('@/app/NotFoundPage').then((m) => ({ default: m.NotFoundPage })))
