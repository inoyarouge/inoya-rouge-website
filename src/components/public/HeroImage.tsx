import hero from '@/lib/hero-images.json'

// Must match Tailwind's md breakpoint: the text layout switches there too.
const DESKTOP = '(min-width: 768px)'

type Variant = { url: string; w: number }[]
const srcSet = (files: Variant) => files.map((f) => `${f.url} ${f.w}w`).join(', ')

/**
 * The homepage hero (the LCP element). Files are made ahead of time by
 * scripts/build-hero.mjs and served as they are, so there is no wait for the image
 * optimizer. One <picture> picks the desktop or the phone photo, so each device downloads
 * one file. It sits near the top of the HTML, so the browser finds it at once and fetches
 * it first (fetchPriority high). No <link rel=preload>: a preload's screen-size rule is not
 * honoured everywhere, and phones would download the desktop photo too.
 *
 * Not next/image: it cannot switch between two photos by screen size without loading
 * both, which is what made phones slow. This plays the same role as its `priority`.
 */
export default function HeroImage() {
  return (
    <picture>
      <source media={DESKTOP} type="image/avif" srcSet={srcSet(hero.desktop.avif)} sizes="100vw" />
      <source media={DESKTOP} type="image/webp" srcSet={srcSet(hero.desktop.webp)} sizes="100vw" />
      <source type="image/avif" srcSet={srcSet(hero.mobile.avif)} sizes="100vw" />
      <source type="image/webp" srcSet={srcSet(hero.mobile.webp)} sizes="100vw" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={hero.mobile.webp.at(-1)!.url}
        alt="Inoya Rouge hero"
        width={hero.mobile.width}
        height={hero.mobile.height}
        fetchPriority="high"
        decoding="async"
        className="hero-image-zoom absolute inset-0 w-full h-full object-cover object-top md:object-[85%_80%] lg:object-[90%_80%] saturate-[.95] md:saturate-[.85]"
      />
    </picture>
  )
}

/** The photo's main colour, shown for the moment before it arrives. */
export const heroColors = { desktop: hero.desktop.color, mobile: hero.mobile.color }
