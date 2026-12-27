/** @type {import('next').NextConfig} */

if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  throw new Error('NEXT_PUBLIC_SUPABASE_URL is required to build (next/image allow-list)')
}
const supabaseHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "img-src 'self' https://*.supabase.co data: blob:",
      // 'unsafe-inline' stays: nonces would force every page dynamic and lose ISR.
      // 'unsafe-eval' is only needed by the dev server (React Refresh); shipped chunks
      // don't eval.
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'"}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "connect-src 'self' https://*.supabase.co https://nominatim.openstreetmap.org",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; ')
  },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }
]

// Set by scripts/build-cloudflare.mjs: public pages and images become plain files.
const staticSite = process.env.NEXT_PUBLIC_STATIC_SITE === '1'

const nextConfig = {
  experimental: {
    // Tree-shake heavy barrel imports so only the icons/animations actually used
    // are bundled, shrinking the client JS for every page.
    optimizePackageImports: ['lucide-react', 'framer-motion', 'gsap'],
  },
  images: {
    ...(staticSite ? { loader: 'custom', loaderFile: './src/lib/staticImageLoader.ts' } : {}),
    formats: ['image/avif', 'image/webp'],
    // Optimized images are cached for a year. Upload paths are timestamped
    // (see ImageUploader), so every new upload is a new URL — a long TTL is safe.
    // The default is 60s, which meant most visitors hit a cold optimizer and
    // re-paid the full source fetch + AVIF encode.
    minimumCacheTTL: 31536000,
    // Next 15 rejects quality values not listed here. These are the ones in use.
    qualities: [60, 65, 70, 75, 80],
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Only this project's product photos. A wildcard host would let anyone resize images
    // from any Supabase project through this site, on this site's bill.
    remotePatterns: [
      {
        protocol: 'https',
        hostname: supabaseHost,
        pathname: '/storage/v1/object/public/product-images/**',
      },
    ],
    // Off: the SVG optimizer path has had RCE advisories (GHSA-2464-fhr4-w9xw). All SVGs
    // are local icons, and next/image serves .svg sources unoptimized when this is false.
    dangerouslyAllowSVG: false,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  async redirects() {
    return ['Lips', 'Eyes', 'Face'].map((value) => ({
      source: '/shop',
      has: [{ type: 'query', key: 'category', value }],
      destination: `/shop/${value.toLowerCase()}`,
      permanent: false,
    }))
  },
  async headers() {
    return [
      { source: '/(.*)', headers: securityHeaders },
      // Hero files carry a content hash in their name (scripts/build-hero.mjs): a changed
      // photo gets a new URL, so browsers can keep these for a year.
      {
        source: '/images/hero/opt/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ]
  }
}

module.exports = nextConfig