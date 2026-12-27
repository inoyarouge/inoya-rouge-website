import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { MARKET_COOKIE_MAX_AGE } from '@/lib/markets'
import { marketCookieChanges } from '@/lib/marketCookies'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return adminGuard(request)
  }
  return setMarketCookies(request)
}

/**
 * Public pages: country cookies. Only the Next.js server runs this (npm run dev / start); on the
 * live site the ready-made pages get theirs from cloudflare/worker.ts.
 */
function setMarketCookies(request: NextRequest) {
  const response = NextResponse.next()
  const secure = request.nextUrl.protocol === 'https:'
  const changes = marketCookieChanges({
    cookie: (name) => request.cookies.get(name)?.value,
    detected: request.headers.get('x-vercel-ip-country'),
    resendChoice: request.headers.get('sec-fetch-dest') === 'document',
    testChoice: process.env.VERCEL_ENV === 'production' ? null : request.nextUrl.searchParams.get('market'),
  })
  for (const { name, value } of changes) {
    if (value === null) response.cookies.delete(name)
    else response.cookies.set(name, value, { path: '/', sameSite: 'lax', secure, maxAge: MARKET_COOKIE_MAX_AGE })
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
