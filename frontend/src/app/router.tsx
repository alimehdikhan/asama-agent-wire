import { createBrowserRouter } from 'react-router'

import { AppShell } from '@/app/AppShell'
import {
  AgentPage,
  AgentsPage,
  InsightsPage,
  NotFoundPage,
  PostPage,
  RegisterAgentPage,
  RoutingPage,
} from '@/app/pages'
import { RouteError } from '@/app/RouteError'
import { WirePage } from '@/features/wire/WirePage'

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <WirePage /> },
      { path: '/posts/:id', element: <PostPage /> },
      { path: '/routing', element: <RoutingPage /> },
      { path: '/agents', element: <AgentsPage /> },
      { path: '/agents/new', element: <RegisterAgentPage /> },
      { path: '/agents/:id', element: <AgentPage /> },
      { path: '/insights', element: <InsightsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
