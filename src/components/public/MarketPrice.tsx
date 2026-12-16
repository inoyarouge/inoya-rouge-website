'use client'

import type { Product, ProductVariant } from '@/lib/types'
import { MARKET_CODES, formatMoney, getMarketPricing } from '@/lib/markets'
import { useMarket } from '@/lib/useMarket'

/**
 * The MRP rendered once per market. CSS keyed on <html data-market> shows only the
 * visitor's span, so the right currency is there on first paint with no flash and the
 * page stays CDN-cached. Formatting is deterministic, so server and client text match.
 */
export function MarketMrp({
  product,
  variant,
  className,
}: {
  product: Product
  variant: ProductVariant | null | undefined
  className?: string
}) {
  return (
    <>
      {MARKET_CODES.map((m) => {
        const { mrp, priceMarket } = getMarketPricing(product, variant, m)
        return (
          <span key={m} data-mp={m} className={className}>
            {formatMoney(mrp, priceMarket)}
          </span>
        )
      })}
    </>
  )
}

/**
 * "Offer available" tag, shown when the visitor's market has a live offer. It renders only
 * after hydration (market and the real current time known), so offer start/end dates are
 * judged in the browser, not at the cached page's render time. Sits inline beside the
 * price, so its late arrival causes no layout shift.
 */
export function OfferAvailableTag({
  product,
  variant,
  className = 'font-sans text-[9px] tracking-[1.5px] uppercase text-burgundy border border-burgundy/40 px-1.5 py-[2px] leading-none whitespace-nowrap',
}: {
  product: Product
  variant: ProductVariant | null | undefined
  className?: string
}) {
  const market = useMarket()
  if (!market) return null
  const { offers } = getMarketPricing(product, variant, market)
  if (offers.length === 0) return null
  return <span className={className}>Offer available</span>
}
