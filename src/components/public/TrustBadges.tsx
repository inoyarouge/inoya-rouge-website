import Image from 'next/image'
import MotionToggle from './MotionToggle'

const badges = [
  { name: 'Cruelty Free', image: '/images/badges/cruelty-free.svg', width: 80, height: 80 },
  { name: 'FDA Approved', image: '/images/badges/fda-approved.svg', width: 80, height: 80 },
  { name: 'Made in India', image: '/images/badges/made-in-india.svg', width: 110, height: 64 },
  { name: 'Chemical Free', image: '/images/badges/chemical-free.svg', width: 80, height: 80 },
  { name: 'Vitamin E', image: '/images/badges/vitamin-e.svg', width: 80, height: 80 },
  { name: 'Paraben Free', image: '/images/badges/paraben-free.svg', width: 80, height: 80 },
  { name: 'Vegan', image: '/images/badges/vegan.svg', width: 95, height: 80 },
]

const tickerItems = [...badges, ...badges, ...badges]

export default function TrustBadges() {
  return (
    <section className="relative bg-[#FFF3EE] border-t border-burgundy/10 py-16 md:py-24 w-full overflow-hidden">
      <div className="site-container flex flex-col items-center justify-center">
        <h2 className="px-6 text-[#7A0000] font-sans text-[clamp(24px,3vw,32px)] 2xl:text-[38px] text-center max-w-[600px] leading-[1.3] mb-12 md:mb-16 font-medium tracking-wide">
          Beauty should never come <br className="md:hidden" />at the cost of your skin.
        </h2>

        <div className="relative w-full overflow-hidden">
          <div
            className="flex items-center gap-12 md:gap-24 w-max animate-ticker md:[--ticker-duration:35s]"
            style={{ ['--ticker-duration' as string]: '25s' }}
          >
            {tickerItems.map((badge, i) => (
              <div
                key={`${badge.name}-${i}`}
                // The repeats only make the strip endless: screen readers get each badge once.
                {...(i >= badges.length ? { 'aria-hidden': true, 'data-copy': '' } : {})}
                className="relative shrink-0"
                style={{ width: badge.width, height: badge.height }}
              >
                <Image
                  src={badge.image}
                  alt={badge.name}
                  fill
                  className="object-contain"
                  sizes={`${Math.max(badge.width, badge.height)}px`}
                />
              </div>
            ))}
          </div>

          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-16 md:w-32 z-10"
            style={{ background: 'linear-gradient(to right, #FFF3EE 0%, transparent 100%)' }}
          />
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-16 md:w-32 z-10"
            style={{ background: 'linear-gradient(to left, #FFF3EE 0%, transparent 100%)' }}
          />
        </div>
      </div>
      <MotionToggle className="bottom-2 right-2 md:right-4" />
    </section>
  )
}
