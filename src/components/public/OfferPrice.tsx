'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { Product, ProductVariant } from '@/lib/types'
import type { PriceInfo } from '@/lib/pricing'
import { formatMoney, type Market } from '@/lib/markets'
import { MarketMrp } from './MarketPrice'

const BURGUNDY = '#7a0000'
const GREY = '#9ca3af'
const EASE = [0.22, 1, 0.36, 1] as const

/**
 * Product-page price. Shows the MRP until the shopper applies an offer; then a line is
 * drawn across the MRP, the MRP shrinks to grey and the offer price slides in as the main
 * price. Removing the offer plays it back. The row has a fixed minimum height so the
 * buttons below never jump.
 */
export default function OfferPrice({
  product,
  variant,
  market,
  priceMarket,
  priceInfo,
}: {
  product: Product
  variant: ProductVariant | null | undefined
  /** null until hydrated; the per-market MRP spans cover first paint. */
  market: Market | null
  priceMarket: Market
  priceInfo: PriceInfo
}) {
  const reduce = useReducedMotion()
  const applied = market !== null && priceInfo.hasDiscount
  const t = (duration: number, delay = 0) =>
    reduce ? { duration: 0 } : { duration, delay, ease: EASE }

  return (
    <div className="mb-6 min-h-[48px] flex flex-wrap items-center gap-x-3 gap-y-1" aria-live="polite">
      <AnimatePresence initial={false} mode="popLayout">
        {applied && (
          <motion.span
            key="final"
            layout={!reduce}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: t(0.4, 0.35) }}
            exit={{ opacity: 0, y: -6, transition: t(0.2) }}
            className="font-sans text-[28px] text-burgundy font-medium tracking-tight leading-none"
          >
            {formatMoney(priceInfo.final, priceMarket)}
          </motion.span>
        )}
      </AnimatePresence>

      <motion.span
        layout={!reduce}
        initial={false}
        animate={{ fontSize: applied ? '18px' : '28px', color: applied ? GREY : BURGUNDY }}
        transition={applied ? t(0.4, 0.35) : t(0.35)}
        className="relative inline-block font-sans font-medium tracking-tight leading-none"
        style={{ fontSize: '28px', color: BURGUNDY }}
      >
        {applied && <span className="sr-only">Was </span>}
        {market ? formatMoney(priceInfo.original, priceMarket) : <MarketMrp product={product} variant={variant} />}
        <motion.span
          aria-hidden
          initial={false}
          animate={{ scaleX: applied ? 1 : 0 }}
          transition={applied ? t(0.45) : t(0.3)}
          className="pointer-events-none absolute left-[-2px] right-[-2px] top-[52%] h-[1.5px] bg-current origin-left"
          style={{ scaleX: 0 }}
        />
      </motion.span>

      <AnimatePresence initial={false}>
        {applied && priceInfo.discountPercent ? (
          <motion.span
            key="save"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1, transition: t(0.3, 0.6) }}
            exit={{ opacity: 0, transition: t(0.15) }}
            className="font-sans text-[11px] text-burgundy border border-burgundy px-2 py-[3px] tracking-wide uppercase leading-none"
          >
            Save {priceInfo.discountPercent}%
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
