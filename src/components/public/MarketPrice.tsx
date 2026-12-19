'use client'

import { Tag } from 'lucide-react'
import type { Product, ProductVariant } from '@/lib/types'
import { MARKET_CODES, formatMoney, getMarketPricing } from '@/lib/markets'
import { bestOfferAmount } from '@/lib/pricing'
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
 * "Grab 15% off" coupon tag, shown when the visitor's market has a live offer; with several,
 * it names the one that saves the most. It renders only after hydration (market and the real
 * current time known), so offer start/end dates are judged in the browser, not at the cached
 * page's render time. Sits beside the price in a row that reserves its height;
 * on narrow two-column phone cards it wraps below the price.
 */
export function OfferTag({
  product,
  variant,
}: {
  product: Product
  variant: ProductVariant | null | undefined
}) {
  const market = useMarket()
  if (!market) return null
  const { offers, mrp, priceMarket } = getMarketPricing(product, variant, market)
  const amount = bestOfferAmount(offers, mrp, (n) => formatMoney(n, priceMarket))
  if (!amount) return null
  return (
    <span className="offer-coupon font-sans">
      <Tag size={12} aria-hidden="true" className="shrink-0" />
      Grab {amount} off
    </span>
  )
}
