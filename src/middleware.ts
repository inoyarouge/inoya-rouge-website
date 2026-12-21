import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import {
  COUNTRY_COOKIE,
  MARKET_CHOICE_COOKIE,
  MARKET_COOKIE,
  MARKET_COOKIE_MAX_AGE,
  choiceToMarket,
  countryToMarket,
  isCountryCode,
  isMarketChoice,
} from '@/lib/markets'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return adminGuard(request)
  }
  return setMarketCookies(request)
}

/**
 * Public pages: work out the visitor's market (their own choice, then the country Vercel
 * detects) and store it in a cookie that the inline head script reads before first paint
 * (src/app/layout.tsx). No DB call and no per-country rendering, so pages stay CDN-cached.
 * Country unknown: no market cookie, and the page shows US dollars.
 */
function setMarketCookies(request: NextRequest) {
  const response = NextResponse.next()
  const secure = request.nextUrl.protocol === 'https:'
  const cookieOpts = { path: '/', sameSite: 'lax' as const, secure, maxAge: MARKET_COOKIE_MAX_AGE }
  const cookie = (name: string) => request.cookies.get(name)?.value

  const saved = cookie(MARKET_CHOICE_COOKIE)
  let choice = isMarketChoice(saved) ? saved : null
  // Safari drops cookies written by page scripts after 7 days, so send the choice again from
  // here. Full page loads only: a late reply to an in-site navigation could undo a choice
  // made while it was loading.
  let sendChoice = choice !== null && request.headers.get('sec-fetch-dest') === 'document'

  // QA only: ?market=xx makes the choice on dev/preview builds (?market=clear forgets it).
  if (process.env.VERCEL_ENV !== 'production') {
    const q = request.nextUrl.searchParams.get('market')
    if (q === 'clear') {
      choice = null
      sendChoice = false
      response.cookies.delete(MARKET_CHOICE_COOKIE)
    } else if (isMarketChoice(q)) {
      choice = q
      sendChoice = true
    }
  }
  if (choice && sendChoice) response.cookies.set(MARKET_CHOICE_COOKIE, choice, cookieOpts)

  // A visit that can't be located keeps the last country detected.
  const detected = request.headers.get('x-vercel-ip-country')?.toUpperCase()
  const last = cookie(COUNTRY_COOKIE)
  const country = isCountryCode(detected) ? detected : isCountryCode(last) ? last : null
  if (country && country !== last) response.cookies.set(COUNTRY_COOKIE, country, cookieOpts)

  const market = choice ? choiceToMarket(choice) : country ? countryToMarket(country) : null
  const current = cookie(MARKET_COOKIE)
  if (market && market !== current) response.cookies.set(MARKET_COOKIE, market, cookieOpts)
  else if (!market && current) response.cookies.delete(MARKET_COOKIE)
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
