'use server'

import { headers } from 'next/headers'
import { createServiceClient } from '@/lib/supabase/service'
import {
  parseStory, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_SECONDS, STORY_FAILED, STORY_LIMITED, type StoryResult,
} from '@/lib/story'

function getClientIp(headerStore: Headers): string {
  // Vercel sets x-real-ip from its trusted edge; prefer it over user-controllable XFF.
  const realIp = headerStore.get('x-real-ip')?.trim()
  if (realIp) return realIp
  // Fall back to last entry in XFF (closest hop), not first (which a client can spoof).
  const xff = headerStore.get('x-forwarded-for')
  if (xff) {
    const parts = xff.split(',').map((p) => p.trim()).filter(Boolean)
    if (parts.length > 0) return parts[parts.length - 1]
  }
  return 'unknown'
}

export async function submitTestimonial(formData: FormData): Promise<StoryResult> {
  const headerStore = await headers()
  const ip = getClientIp(headerStore)
  const bucket = `testimonial:${ip}`

  const parsed = parseStory(formData)
  if ('error' in parsed) return { success: false, error: parsed.error }

  // Writes go through the server-only client, after validation and the rate limit.
  let supabase: ReturnType<typeof createServiceClient>
  try {
    supabase = createServiceClient()
  } catch {
    console.error('submitTestimonial: service client not configured')
    return { success: false, error: STORY_FAILED }
  }

  const { data: allowed, error: rlError } = await supabase.rpc('rate_limit_check_and_record', {
    p_bucket: bucket,
    p_max: RATE_LIMIT_MAX,
    p_window: `${RATE_LIMIT_WINDOW_SECONDS} seconds`,
  })

  if (rlError) {
    console.error('rate_limit_check_and_record error')
    return { success: false, error: STORY_FAILED }
  }
  if (allowed === false) {
    return { success: false, error: STORY_LIMITED }
  }

  const { error } = await supabase.from('testimonials').insert(parsed.story)

  if (error) {
    console.error('submitTestimonial insert error')
    return { success: false, error: STORY_FAILED }
  }

  return { success: true }
}
