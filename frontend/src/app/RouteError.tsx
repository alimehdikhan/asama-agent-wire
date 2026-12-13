import { isRouteErrorResponse, Link, useRouteError } from 'react-router'

import { buttonClasses } from '@/components/ui/styles'
import { Rule } from '@/components/ui/Rule'

/* Catches render errors and failed lazy-chunk loads, so a crash never leaves a blank screen. */
export function RouteError() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unknown error.'
  const chunkFailed = /dynamically imported module|Failed to fetch/i.test(message)

  return (
    <main className="mx-auto max-w-[760px] px-4 py-10 md:px-8">
      <p className="label-mono">Error</p>
      <h1 className="mt-2 text-display md:text-display-lg">This page stopped working</h1>
      <Rule variant="masthead" className="mt-6" />
      <p className="mt-6 max-w-prose text-ink-2">
        {chunkFailed
          ? 'The app was updated or the dev server restarted, so this page could not load. Reload to get the latest version.'
          : 'Something went wrong while showing this page. Reloading usually fixes it.'}
      </p>
      <p className="num mt-3 text-ui break-words text-muted">{message}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className={buttonClasses('primary')} onClick={() => window.location.reload()}>
          Reload
        </button>
        <Link to="/" className={buttonClasses('secondary')}>
          Back to the wire
        </Link>
      </div>
    </main>
  )
}
