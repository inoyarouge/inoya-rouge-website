import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import {
  COUNTRY_COOKIE,
  MARKET_COOKIE,
  MARKET_OVERRIDE_COOKIE,
  countryToMarket,
  isMarket,
  type Market,
} from '@/lib/markets'

const COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 days

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return adminGuard(request)
  }
  return setMarketCookies(request)
}

/**
 * Public pages: work out the visitor's market from Vercel's geo header and store it in a
 * cookie that the inline head script reads before first paint (src/app/layout.tsx). No DB
 * call and no per-country rendering, so pages stay CDN-cached.
 */
function setMarketCookies(request: NextRequest) {
  const response = NextResponse.next()
  const secure = request.nextUrl.protocol === 'https:'
  const cookieOpts = { path: '/', sameSite: 'lax' as const, secure, maxAge: COOKIE_MAX_AGE }

  // QA only: ?market=xx pins a market on dev/preview builds (?market=clear removes it).
  // Never honoured in production, where shoppers get no currency switcher.
  let override: Market | null = null
  if (process.env.VERCEL_ENV !== 'production') {
    const q = request.nextUrl.searchParams.get('market')
    if (q === 'clear') {
      response.cookies.delete(MARKET_OVERRIDE_COOKIE)
    } else if (isMarket(q)) {
      override = q
      response.cookies.set(MARKET_OVERRIDE_COOKIE, q, cookieOpts)
    } else {
      const saved = request.cookies.get(MARKET_OVERRIDE_COOKIE)?.value
      if (isMarket(saved)) override = saved
    }
  }

  const country = request.headers.get('x-vercel-ip-country')
  const market = override ?? (country ? countryToMarket(country) : null)
  // No geo header (local dev) and no override: set nothing; the page defaults to India.
  if (!market) return response

  if (request.cookies.get(MARKET_COOKIE)?.value !== market) {
    response.cookies.set(MARKET_COOKIE, market, cookieOpts)
  }
  const cc = country?.toUpperCase()
  if (cc && /^[A-Z]{2}$/.test(cc) && request.cookies.get(COUNTRY_COOKIE)?.value !== cc) {
    response.cookies.set(COUNTRY_COOKIE, cc, cookieOpts)
  }
  return response
}

async function adminGuard(request: NextRequest) {
  // Carve out the public login route.
  if (request.nextUrl.pathname.startsWith('/admin/login')) {
    return NextResponse.next()
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // Fail closed if env is missing — admin must never render unauthenticated.
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.redirect(new URL('/admin/login', request.url))
  }

  let response = NextResponse.next({
    request: { headers: request.headers },
  })

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({
            request: { headers: request.headers },
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }

    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle()

    if (error || !data) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
  } catch {
    return NextResponse.redirect(new URL('/admin/login', request.url))
  }

  return response
}

export const config = {
  matcher: [
    // Admin: every request, prefetches included, goes through the auth guard.
    '/admin/:path*',
    // Every page except Next internals and files with an extension (images, sitemap.xml,
    // robots.txt...). Router prefetches are skipped: the cookie is already set by then.
    {
      source: '/((?!_next/static|_next/image|api|.*\\..*).*)',
      missing: [{ type: 'header', key: 'next-router-prefetch' }],
    },
  ],
}
