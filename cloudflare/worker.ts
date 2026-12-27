// Serves the ready-made pages on Cloudflare Pages. Keep it tiny: the free plan allows 10 ms of
// processing per request. Images, scripts and styles skip it (see _routes.json in the build script).
import {
  parseStory, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_SECONDS, STORY_FAILED, STORY_LIMITED, type StoryResult,
} from '../src/lib/story'
import { MARKET_COOKIE_MAX_AGE } from '../src/lib/markets'
import { marketCookieChanges } from '../src/lib/marketCookies'

// Filled in by scripts/build-cloudflare.mjs.
declare const SECURITY_HEADERS: Record<string, string>
declare const SUPABASE_URL: string
declare const ADMIN_ORIGIN: string

type Env = { ASSETS: { fetch(input: Request | URL): Promise<Response> }; SUPABASE_SERVICE_ROLE_KEY?: string }

const MAX_BODY = 20_000

function reply(res: Response, host: string, extra: Record<string, string> = {}): Response {
  const headers = new Headers(res.headers)
  for (const [k, v] of Object.entries({ ...SECURITY_HEADERS, ...extra })) headers.set(k, v)
  // The test address must not compete with the real site in search results.
  if (host.endsWith('.pages.dev')) headers.set('X-Robots-Tag', 'noindex')
  return new Response(res.body, { status: res.status, headers })
}

function redirect(to: string, status: 302 | 308 = 302): Response {
  return new Response(null, { status, headers: { Location: to } })
}

// Country cookies, so the page shows the right currency from its first paint.
function addMarketCookies(res: Response, request: Request, url: URL): void {
  if (request.method !== 'GET' || url.pathname.includes('.') || res.headers.has('Location')) return
  // Test sites only: ?country=DE pretends to be in Germany, ?market=eu picks Europe in the menu.
  const test = url.hostname.endsWith('.pages.dev') || url.hostname === 'localhost' || url.hostname === '127.0.0.1'
  const cookies = request.headers.get('Cookie') ?? ''
  const changes = marketCookieChanges({
    cookie: (name) => cookies.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1],
    // Cloudflare works this out from the connection; a visitor can't fake it.
    detected: (test && url.searchParams.get('country')) || (request as { cf?: { country?: string } }).cf?.country,
    // Older Safari never sends this header, so only this part may depend on it.
    resendChoice: request.headers.get('Sec-Fetch-Dest') === 'document',
    testChoice: test ? url.searchParams.get('market') : null,
  })
  const secure = url.protocol === 'https:' ? '; Secure' : ''
  for (const { name, value } of changes) {
    const age = value === null ? 0 : MARKET_COOKIE_MAX_AGE
    res.headers.append('Set-Cookie', `${name}=${value ?? ''}; Path=/; Max-Age=${age}; SameSite=Lax${secure}`)
  }
}

async function receiveStory(request: Request, url: URL, env: Env): Promise<Response> {
  const json = (body: StoryResult, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
  const fail = (status: number) => json({ success: false, error: STORY_FAILED }, status)

  if (request.method !== 'POST') return fail(405)
  // Browsers always send Origin with a POST, so another site can't submit on a visitor's behalf.
  if (request.headers.get('Origin') !== url.origin) return fail(403)
  if (!(Number(request.headers.get('Content-Length')) <= MAX_BODY)) return fail(413)
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) {
    console.error('receiveStory: database key not configured')
    return fail(500)
  }

  try {
    const parsed = parseStory(await request.formData())
    if ('error' in parsed) return json({ success: false, error: parsed.error })

    const db = (path: string, body: unknown) =>
      fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
        method: 'POST',
        headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify(body),
      })

    // Cloudflare sets this header itself; a visitor can't fake it.
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const limit = await db('rpc/rate_limit_check_and_record', {
      p_bucket: `testimonial:${ip}`,
      p_max: RATE_LIMIT_MAX,
      p_window: `${RATE_LIMIT_WINDOW_SECONDS} seconds`,
    })
    if (!limit.ok) throw new Error(`rate limit ${limit.status}`)
    if ((await limit.json()) === false) return json({ success: false, error: STORY_LIMITED })

    const saved = await db('testimonials', parsed.story)
    if (!saved.ok) throw new Error(`insert ${saved.status}`)
    return json({ success: true })
  } catch (e) {
    console.error('receiveStory failed:', e instanceof Error ? e.message : 'unknown')
    return fail(500)
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const { pathname, hostname } = url

    if (hostname === 'inoya.in') return redirect(`https://www.inoya.in${pathname}${url.search}`, 308)
    if (pathname === '/api/story') return reply(await receiveStory(request, url, env), hostname)
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return reply(new Response('Method not allowed', { status: 405 }), hostname)
    }
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return redirect(ADMIN_ORIGIN + pathname)
    if (pathname === '/shop') {
      const category = url.searchParams.get('category')
      if (category === 'Lips' || category === 'Eyes' || category === 'Face') return redirect(`/shop/${category.toLowerCase()}`)
    }

    // In-site clicks ask for the page's data instead of its HTML.
    if (request.headers.get('RSC') === '1') {
      const name = pathname === '/' ? '/index' : pathname.replace(/\/$/, '')
      const data = await env.ASSETS.fetch(new URL(`/_rsc${name}.rsc`, url))
      if (data.status === 200) {
        return reply(data, hostname, {
          'Content-Type': 'text/x-component',
          'Cache-Control': 'public, max-age=0, must-revalidate',
          Vary: 'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch',
          'x-nextjs-prerender': '1',
          'x-nextjs-stale-time': '300',
        })
      }
    }
    const page = reply(await env.ASSETS.fetch(request), hostname, { Vary: 'RSC' })
    if (request.headers.get('RSC') !== '1') addMarketCookies(page, request, url)
    return page
  },
}
