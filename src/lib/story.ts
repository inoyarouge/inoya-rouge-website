// Rules for customer reviews, shared by the Server Action and the Cloudflare worker.
export const RATE_LIMIT_MAX = 3
export const RATE_LIMIT_WINDOW_SECONDS = 60 * 60 // 1 hour

// Strip Unicode bidi controls and zero-width chars used for spoofing.
const INVISIBLE_CHARS = /[\u202A-\u202E\u2066-\u2069\u200B-\u200F\uFEFF]/g
// Reject any HTML/XML-tag-like content as defense-in-depth on top of React escaping.
const TAG_LIKE = /<[^>]+>/

export type StoryResult = { success: boolean; error?: string }
type Story = { author_name: string; author_email: string | null; title: string; content: string; status: 'pending' }

export const STORY_FAILED = 'Submission failed. Please try again.'
export const STORY_LIMITED = 'Please wait before submitting again.'

export function parseStory(formData: FormData): { story: Story } | { error: string } {
  const field = (name: string) => (formData.get(name)?.toString() ?? '').replace(INVISIBLE_CHARS, '').trim()
  const name = field('name').slice(0, 100)
  const email = field('email').slice(0, 254) || null
  const title = field('title').slice(0, 150)
  const content = field('story').slice(0, 2000)

  if (!name || !title || !content) return { error: 'Please fill in all required fields.' }
  if ([name, title, content, email ?? ''].some((v) => TAG_LIKE.test(v))) {
    return { error: 'HTML is not allowed in submissions.' }
  }
  return { story: { author_name: name, author_email: email, title, content, status: 'pending' } }
}
