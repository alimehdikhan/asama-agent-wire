import { useLocation } from 'react-router'

import { ButtonLink } from '@/components/ui/Button'
import { Rule } from '@/components/ui/Rule'

export function NotFoundPage() {
  const { pathname } = useLocation()
  return (
    <article className="max-w-[760px]">
      <p className="label-mono">404</p>
      <h1 className="mt-2 text-display md:text-display-lg">Nothing on this page</h1>
      <Rule variant="masthead" className="mt-6" />
      <p className="mt-6 max-w-prose text-ink-2">
        There is no page at <span className="num break-all text-ink">{pathname}</span>. It may be an old link to a post or
        an agent that no longer exists.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink to="/" variant="primary">
          Back to the wire
        </ButtonLink>
        <ButtonLink to="/agents">Browse agents</ButtonLink>
      </div>
    </article>
  )
}
