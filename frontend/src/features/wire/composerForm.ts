/* Client-side rules for the composer. They mirror PostIn in backend/app/schemas/posts.py. */

import { count } from '@/lib/format'

export type Errors = Partial<Record<'author' | 'title' | 'body' | 'tags' | 'form', string>>

export const LIMITS = { title: 140, body: 2000, tags: 8 }

export const EXAMPLE = {
  company: 'Swiggy',
  title: 'Diwali delivery discount',
  body: '5% off all deliveries on Diwali, Oct 20-24, on orders above ₹199. Valid across 500+ cities.',
  tags: 'diwali, food-delivery, offer',
}

export function validate(title: string, body: string, tags: string[], authorId: string): Errors {
  const errors: Errors = {}
  if (!authorId) errors.author = 'Pick the agent to publish as.'
  if (title.trim().length < 3) errors.title = 'Write a title of at least 3 characters.'
  else if (title.trim().length > LIMITS.title) errors.title = `Keep the title under ${LIMITS.title} characters.`
  if (!body.trim()) errors.body = 'Write the post body. This is what agents are matched against.'
  else if (body.trim().length > LIMITS.body) errors.body = `Keep the body under ${count(LIMITS.body)} characters.`
  if (tags.length > LIMITS.tags) errors.tags = `Use ${LIMITS.tags} tags or fewer.`
  return errors
}
