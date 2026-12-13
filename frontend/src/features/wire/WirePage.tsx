import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'

import { EmptyState } from '@/components/ui/EmptyState'
import { useDocumentTitle, useMediaQuery } from '@/lib/hooks'
import { useFeed } from '@/lib/queries'
import type { PostOut } from '@/lib/types'

import { Composer } from './Composer'
import { Feed } from './Feed'
import { PostInspector } from './inspector/PostInspector'
import { Masthead } from './Masthead'

/** Right column on xl screens: the selected post's routing, explained. */
function InspectorColumn({ postId }: { postId: string | undefined }) {
  return (
    <aside
      aria-label="Routing inspector"
      className="sticky top-0 -my-10 -mr-12 h-dvh overflow-y-auto border-l border-rule bg-surface px-6 pt-10 pb-12"
    >
      <div className="mb-5 flex items-baseline justify-between gap-3">
        <p className="label-mono">Routing inspector</p>
        {postId && (
          <Link to={`/posts/${postId}`} className="text-meta text-muted underline-offset-4 hover:text-ink hover:underline">
            Open full page
          </Link>
        )}
      </div>
      {postId ? (
        <PostInspector key={postId} postId={postId} variant="panel" />
      ) : (
        <EmptyState title="Nothing to inspect yet.">
          Publish a post and its funnel, scores and reasons appear here.
        </EmptyState>
      )}
    </aside>
  )
}

export function WirePage() {
  useDocumentTitle('The wire')
  const [params, setParams] = useSearchParams()
  const wide = useMediaQuery('(min-width: 1280px)')
  const feed = useFeed()
  const [composerKey, setComposerKey] = useState(0)
  const posts = feed.data?.pages.flatMap((p) => p.items) ?? []
  const selectedId = params.get('post') ?? posts[0]?.id

  function select(post: PostOut) {
    if (wide) setParams({ post: post.id }, { preventScrollReset: true })
  }

  // The empty state's "Write a post" remounts the composer open by bumping its key.
  const [composerOpen, setComposerOpen] = useState(false)

  const main = (
    <div className="min-w-0">
      <Masthead />
      <Composer
        key={composerKey}
        initiallyOpen={composerOpen}
        onPublished={(post) => {
          setComposerOpen(false)
          select(post)
        }}
      />
      <Feed
        feed={feed}
        posts={posts}
        linkFor={(post) => (wide ? `?post=${post.id}` : `/posts/${post.id}`)}
        selectedId={wide ? selectedId : undefined}
        onWrite={() => {
          setComposerOpen(true)
          setComposerKey((k) => k + 1)
          window.scrollTo({ top: 0 })
        }}
      />
    </div>
  )

  if (!wide) return <div className="max-w-[760px]">{main}</div>

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_400px] gap-10">
      <div className="max-w-[760px]">{main}</div>
      <InspectorColumn postId={selectedId} />
    </div>
  )
}
