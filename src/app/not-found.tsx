"use client"

import Image from '@/components/public/BlurImage'
import Link from 'next/link'
import { Suspense } from 'react'
import Navbar from '@/components/public/Navbar'
import NavigationProgress from '@/components/public/NavigationProgress'
import SkipLink from '@/components/public/SkipLink'

export default function NotFound() {
  // Entrance animation is pure CSS (.not-found-subtext / .not-found-cta in
  // globals.css) so this page does not pull gsap into every route's shell.
  return (
    <>
      <SkipLink />
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
      <Navbar />

      {/* This route renders its own Navbar and is outside the (public) layout, so it
          reserves the fixed navbar's height itself. --h is the picture's height: the desktop
          heading is placed from it, so the text never lands on the drawing. */}
      <main id="main" tabIndex={-1} className="outline-none relative w-full bg-cream flex flex-col justify-center items-center px-6 md:px-16 lg:px-[100px] xl:px-[140px] mt-[50px] md:mt-[60px] [--h:calc(100dvh_-_60px)] md:[--h:max(100dvh_-_60px,600px)] min-h-[var(--h)] md:justify-start">
        {/* Global Noise Overlay */}
        <div className="pointer-events-none fixed inset-0 z-[9999] opacity-[0.03]">
          <svg className="h-full w-full">
            <filter id="noise">
              <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch" />
            </filter>
            <rect width="100%" height="100%" filter="url(#noise)" />
          </svg>
        </div>

        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          {/* Gradient Overlay for blending */}
          <div className="md:hidden absolute inset-0 bg-gradient-to-b from-transparent from-[50%] via-cream/40 via-[60%] to-cream z-10" />
          {/* Desktop Image */}
          <div className="hidden md:block h-full w-full">
            <Image
              src="/images/error/error desktop.jpeg"
              alt=""
              fill
              className="object-cover object-center blur-[0.6px]"
              sizes="100vw"
              priority
            />
          </div>
          {/* Mobile Image */}
          <div className="block md:hidden h-full w-full">
            <Image
              src="/images/mobile images/error mobile.jpeg"
              alt=""
              fill
              className="object-cover object-center blur-[0.6px]"
              sizes="100vw"
              priority
            />
          </div>
        </div>

        {/* Content. The desktop drawing ends 12% of the picture's height below its middle; the
            picture is as tall as the page, or 50% of its width when the window is wide. */}
        <div className="relative z-10 w-full flex flex-col items-center text-center mt-[70%] md:mt-[calc(var(--h)_/_2_+_max(6vw,var(--h)_*_0.12)_+_20px)]">
          {/* Main heading */}
          <div className="mb-3 w-full">
            <h1 className="font-display text-[36px] md:text-[clamp(40px,5.5vw,60px)] leading-tight md:leading-none tracking-tight text-burgundy font-normal">
              Lost in the garden?
            </h1>
          </div>

          {/* Subtext */}
          <p className="not-found-subtext font-sans tracking-tight text-[13px] md:text-[15px] leading-[1.4] mt-2 md:mt-3 max-w-[300px] md:max-w-[420px] text-[#2a2a2a] mb-8">
            The page you&apos;re looking for doesn&apos;t exist, but something lovelier does.
          </p>

          {/* CTA */}
          <div className="not-found-cta w-full flex justify-center">
            <Link
              href="/"
              className="group/btn relative inline-flex items-center justify-center bg-burgundy text-white font-sans text-[11px] md:text-[12px] uppercase tracking-[0.15em] px-10 py-3.5 overflow-hidden rounded-none transition-all w-auto"
            >
              <span className="absolute top-0 -left-[100%] w-[60%] h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-25deg] transition-all duration-[800ms] ease-in-out group-hover/btn:left-[200%]" />
              <span className="relative z-10">
                Return to Inoya Rouge
              </span>
            </Link>
          </div>
        </div>
      </main>
    </>
  )
}
