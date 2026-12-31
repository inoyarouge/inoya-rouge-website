import type { Metadata, Viewport } from 'next'
import { Playfair_Display, Inter } from 'next/font/google'
import '@/styles/globals.css'
import SmoothScrollGate from '@/components/providers/SmoothScrollGate'
import { SITE_URL } from '@/lib/constants'
import { MARKET_BOOT_SCRIPT } from '@/lib/marketBoot'
import { EARLY_TAPS_SCRIPT } from '@/lib/earlyTaps'
import { WEBP_FALLBACK } from '@/lib/staticImagePath'

const playfair = Playfair_Display({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-playfair',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Inoya Rouge',
  description: 'Inspired by Nature, Defined by Color — Indian luxury cosmetics',
  icons: {
    icon: '/images/logo/inoya-rouge-logo.png',
    apple: '/images/logo/inoya-rouge-logo.png',
  },
  openGraph: {
    type: 'website',
    siteName: 'Inoya Rouge',
    title: 'Inoya Rouge',
    description: 'Inspired by Nature, Defined by Color — Indian luxury cosmetics',
    url: SITE_URL,
    images: [
      {
        url: '/images/hero/hero-bg.jpeg',
        width: 1200,
        height: 630,
        alt: 'Inoya Rouge',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Inoya Rouge',
    description: 'Inspired by Nature, Defined by Color — Indian luxury cosmetics',
    images: ['/images/hero/hero-bg.jpeg'],
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } }
    : {}),
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    // suppressHydrationWarning: the boot script sets data-market on <html> before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Static string (no user input): picks the visitor's market from the cookie the
            middleware set, before first paint, so the right price shows with no flash. */}
        <script dangerouslySetInnerHTML={{ __html: MARKET_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: EARLY_TAPS_SCRIPT }} />
      </head>
      <body className={`${playfair.variable} ${inter.variable} font-sans antialiased bg-cream text-gray-900`}>
        {process.env.NEXT_PUBLIC_STATIC_SITE === '1' && <script dangerouslySetInnerHTML={{ __html: WEBP_FALLBACK }} />}
        <SmoothScrollGate>{children}</SmoothScrollGate>
      </body>
    </html>
  )
}
