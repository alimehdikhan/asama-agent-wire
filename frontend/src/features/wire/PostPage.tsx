import { ArrowLeft } from '@phosphor-icons/react'
import { Link, useParams } from 'react-router'

import { useDocumentTitle } from '@/lib/hooks'
import { usePost } from '@/lib/queries'

import { PostInspector } from './inspector/PostInspector'

/** /posts/:id: the full routing explanation for one post. On phones this is the inspector. */
export function PostPage() {
  const { id = '' } = useParams()
  const { data } = usePost(id)
  useDocumentTitle(data?.title ?? 'Post')

  return (
    <div className="max-w-[960px]">
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link to="/" className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-ui text-muted hover:text-ink lg:min-h-0">
          <ArrowLeft size={16} weight="light" aria-hidden />
          Back to the wire
        </Link>
      </nav>
      <PostInspector postId={id} variant="page" />
    </div>
  )
}
