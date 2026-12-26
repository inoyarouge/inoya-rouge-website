// Serves the ready-made admin pages on their own address. The pages talk to Supabase directly, and
// the database rules decide what each user may do. The worker itself only handles the Publish button.
import { publish, type PublishEnv } from './publish'

// Filled in by scripts/build-cloudflare.mjs.
declare const SECURITY_HEADERS: Record<string, string>
declare const SUPABASE_URL: string
declare const PAGE_SCRIPTS: Record<string, string[]>

type Env = PublishEnv & { ASSETS: { fetch(input: Request | URL): Promise<Response> } }

function reply(res: Response, pathname: string, extra: Record<string, string> = {}): Response {
  const csp = [
    "default-src 'none'",
    // Only this build's own scripts. Each page lists its inline ones by hash.
    `script-src 'self' ${(PAGE_SCRIPTS[pathname] ?? []).join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    `img-src 'self' ${SUPABASE_URL} data: blob:`,
    `connect-src 'self' ${SUPABASE_URL}`,
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
  const headers = new Headers(res.headers)
  const all = {
    ...SECURITY_HEADERS,
    'Content-Security-Policy': csp,
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex',
    ...extra,
  }
  for (const [k, v] of Object.entries(all)) headers.set(k, v)
  return new Response(res.body, { status: res.status, headers })
}

function redirect(to: string): Response {
  return new Response(null, { status: 302, headers: { Location: to } })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const { pathname } = url

    if (pathname === '/api/publish') return reply(await publish(request, url, env), pathname)
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return reply(new Response('Method not allowed', { status: 405 }), pathname)
    }
    if (pathname === '/' || pathname === '/admin' || pathname === '/admin/') return redirect('/admin/testimonials')
    // Bookmarks from the old admin.
    const old = pathname.match(/^\/admin\/(products|promotions)\/([0-9a-f-]{36})$/)
    if (old) return redirect(`/admin/${old[1]}/edit?id=${old[2]}`)

    // In-site clicks ask for the page's data instead of its HTML.
    if (request.headers.get('RSC') === '1') {
      const data = await env.ASSETS.fetch(new URL(`/_rsc${pathname.replace(/\/$/, '')}.rsc`, url))
      if (data.status === 200) {
        return reply(data, pathname, {
          'Content-Type': 'text/x-component',
          Vary: 'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch',
          'x-nextjs-prerender': '1',
          'x-nextjs-stale-time': '300',
        })
      }
    }
    return reply(await env.ASSETS.fetch(request), pathname, { Vary: 'RSC' })
  },
}
