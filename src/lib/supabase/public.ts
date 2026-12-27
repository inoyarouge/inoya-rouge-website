import { appendFile } from 'node:fs/promises'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

// Pages show "no products" when a query fails. That must never be built into the static site, so
// its build script sets BUILD_ERRORS_FILE and stops if anything is written there.
const strictFetch: typeof fetch = async (input, init) => {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(input, init).catch((e: Error) => e)
    if (res instanceof Response && res.ok) return res
    if (attempt === 3) {
      const { pathname } = new URL(input instanceof Request ? input.url : input)
      await appendFile(process.env.BUILD_ERRORS_FILE!, `${pathname}: ${res instanceof Response ? res.status : res.message}\n`)
      if (res instanceof Response) return res
      throw res
    }
    await new Promise((r) => setTimeout(r, attempt * 1000))
  }
}

/**
 * Cookieless Supabase client for PUBLIC, read-only data (products, variants,
 * promotions, approved testimonials, collections).
 *
 * Unlike `server.ts`'s `createClient()`, this never calls `cookies()`, so pages
 * that use it stay statically renderable / ISR-cacheable instead of being forced
 * into per-request dynamic rendering. It reads as the anon role, so RLS still
 * applies exactly as it does for any unauthenticated visitor.
 *
 * Do NOT use this for anything that needs the signed-in user (admin pages,
 * Server Actions, mutations) — use `createClient()` from `server.ts` for those.
 */
export function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      ...(process.env.BUILD_ERRORS_FILE ? { global: { fetch: strictFetch } } : {}),
    },
  )
}
