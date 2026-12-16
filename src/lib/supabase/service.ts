import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

/**
 * Server-only Supabase client with the secret (service-role) key. It bypasses RLS.
 *
 * Use it ONLY in Server Actions / route handlers that have already validated their
 * input (the public testimonial form and its rate limit). Never import it from a
 * client component: `server-only` makes that a build error. The key must never get a
 * NEXT_PUBLIC_ prefix.
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Supabase service client is not configured')
  }
  return createSupabaseClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}
