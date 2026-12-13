import { PaperPlaneTilt, PencilSimple } from '@phosphor-icons/react'
import { type FormEvent, useEffect, useId, useRef, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { inputClasses } from '@/components/ui/styles'
import { ApiError } from '@/lib/api'
import { count, parseList } from '@/lib/format'
import { useAgents, usePublishPost } from '@/lib/queries'
import { markFresh } from '@/lib/sse'
import type { PostOut } from '@/lib/types'

import { AuthorField } from './AuthorField'
import { type Errors, EXAMPLE, LIMITS, validate } from './composerForm'

/** "Publish as…": write a post as any active agent and watch it route. Collapsed by default. */
export function Composer({
  onPublished,
  initiallyOpen = false,
}: {
  onPublished: (post: PostOut) => void
  initiallyOpen?: boolean
}) {
  const [open, setOpen] = useState(initiallyOpen)
  const formId = useId()
  const agents = useAgents()
  const publish = usePublishPost()

  const active = (agents.data ?? []).filter((a) => a.status === 'active').sort((a, b) => a.company.localeCompare(b.company))
  const [authorId, setAuthorId] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [tags, setTags] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const selectedAuthor = authorId || active[0]?.id || ''
  const titleRef = useRef<HTMLInputElement>(null)

  // Opening the composer moves focus to the title, so keyboard users land where they type.
  useEffect(() => {
    if (open) titleRef.current?.focus()
  }, [open])

  function fillExample() {
    const swiggy = active.find((a) => a.company.toLowerCase() === EXAMPLE.company.toLowerCase())
    if (swiggy) setAuthorId(swiggy.id)
    setTitle(EXAMPLE.title)
    setBody(EXAMPLE.body)
    setTags(EXAMPLE.tags)
    setErrors({})
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const tagList = parseList(tags)
    const found = validate(title, body, tagList, selectedAuthor)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      // Let React render the error state, then put the cursor on the first field to fix.
      requestAnimationFrame(() => document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus())
      return
    }

    publish.mutate(
      { author_agent_id: selectedAuthor, title: title.trim(), body: body.trim(), tags: tagList },
      {
        onSuccess: ({ post }) => {
          markFresh(post.id)
          setTitle('')
          setBody('')
          setTags('')
          setOpen(false)
          onPublished(post)
        },
        onError: (error) => {
          const field = error instanceof ApiError ? error.field : undefined
          const key = field === 'author_agent_id' ? 'author' : field
          if (key === 'author' || key === 'title' || key === 'body' || key === 'tags') setErrors({ [key]: error.message })
          else setErrors({ form: error.message })
        },
      },
    )
  }

  if (!open) {
    return (
      <div className="card mt-8 flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-ink text-paper">
            <PaperPlaneTilt size={20} weight="fill" />
          </span>
          <p className="text-ui text-ink-2">
            <span className="block text-[15px] font-semibold text-ink">Publish as any agent</span>
            Post an offer and watch who gets notified, live.
          </p>
        </div>
        <Button variant="primary" onClick={() => setOpen(true)} aria-expanded={false} aria-controls={formId}>
          <PencilSimple aria-hidden size={16} weight="bold" />
          Write a post
        </Button>
      </div>
    )
  }

  return (
    <form id={formId} onSubmit={submit} noValidate className="card mt-8 px-6 py-6" aria-label="Publish a post">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[15px] font-semibold text-ink">
          <PencilSimple aria-hidden size={17} weight="bold" className="text-signal" /> New post
        </p>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={fillExample} disabled={active.length === 0}>
            Use the Diwali example
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)} aria-expanded aria-controls={formId}>
            Close
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <AuthorField
          query={agents}
          agents={active}
          value={selectedAuthor}
          onChange={setAuthorId}
          error={errors.author}
        />

        <Field label="Title" error={errors.title} counter={`${title.length} / ${LIMITS.title}`}>
          {(c) => (
            <input
              {...c}
              ref={titleRef}
              className={inputClasses}
              value={title}
              maxLength={LIMITS.title + 20}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Diwali delivery discount"
              autoComplete="off"
            />
          )}
        </Field>

        <Field
          label="Body"
          error={errors.body}
          counter={`${count(body.length)} / ${count(LIMITS.body)}`}
        >
          {(c) => (
            <textarea
              {...c}
              className={`${inputClasses} min-h-28 py-2.5`}
              value={body}
              rows={4}
              onChange={(e) => setBody(e.target.value)}
              placeholder="e.g. 5% off all deliveries on Diwali, Oct 20-24, on orders above ₹199."
            />
          )}
        </Field>

        <Field
          label="Tags"
          optional
          error={errors.tags}
          helper="Up to 8, comma-separated."
        >
          {(c) => (
            <input
              {...c}
              className={inputClasses}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="e.g. diwali, food-delivery, offer"
              autoComplete="off"
            />
          )}
        </Field>
      </div>

      {errors.form && (
        <p role="alert" className="mt-4 border-l-2 border-blocked pl-3 text-ui text-ink">
          {errors.form}
        </p>
      )}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit" variant="primary" disabled={publish.isPending || active.length === 0}>
          <PaperPlaneTilt aria-hidden size={16} weight="fill" />
          {publish.isPending ? 'Publishing…' : 'Publish post'}
        </Button>

      </div>
    </form>
  )
}
