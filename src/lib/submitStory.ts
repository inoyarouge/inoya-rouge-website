import { submitTestimonial } from '@/app/(public)/community/actions'
import { STORY_FAILED, type StoryResult } from '@/lib/story'

/** Sends a review: to the Cloudflare worker on the static site, else through the Server Action. */
export async function submitStory(formData: FormData): Promise<StoryResult> {
  if (process.env.NEXT_PUBLIC_STATIC_SITE !== '1') return submitTestimonial(formData)
  try {
    const res = await fetch('/api/story', { method: 'POST', body: formData })
    return (await res.json()) as StoryResult
  } catch {
    return { success: false, error: STORY_FAILED }
  }
}
