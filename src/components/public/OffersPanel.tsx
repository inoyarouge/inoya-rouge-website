'use client'

import type { Offer } from '@/lib/types'
import { Check } from 'lucide-react'
import { formatMoney, priceWithOffers, type Market } from '@/lib/markets'
import { bestOfferAmount } from '@/lib/pricing'

function formatEndDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function OffersPanel({
  offers,
  appliedOfferIds,
  onToggle,
  mrp,
  savings,
  market,
  priceMarket,
}: {
  offers: Offer[]
  appliedOfferIds: string[]
  onToggle: (offerId: string) => void
  /** Price the offers come off. */
  mrp: number
  savings: number
  /** null until hydrated. */
  market: Market | null
  /** Currency the amounts are in. */
  priceMarket: Market
}) {
  if (!market) {
    return <div className="border border-gray-200 p-4 min-h-[56px]" aria-busy="true" />
  }

  if (offers.length === 0) {
    return (
      <div className="border border-gray-200 p-4 text-sm text-gray-500 text-center">
        No active offers at this time.
      </div>
    )
  }

  const appliedCount = appliedOfferIds.length

  return (
    <div className="flex flex-col gap-2">
      {/* Combined total, only when it adds something to the tickets below. */}
      {appliedCount > 1 && (
        <div className="flex items-center justify-between px-4 py-2 bg-burgundy/5 text-[12px] text-burgundy">
          <span className="uppercase tracking-[0.1em]">{appliedCount} offers applied</span>
          <span className="font-medium">Save {formatMoney(savings, priceMarket)}</span>
        </div>
      )}
      {offers.map((offer) => {
        const isApplied = appliedOfferIds.includes(offer.id)
        const saving = mrp - priceWithOffers(mrp, [offer]).final
        return (
          <div key={offer.id} className="offer-ticket bg-peach">
            <div className="flex flex-col items-center justify-center bg-burgundy text-cream py-4 px-1 text-center">
              <span className="font-display text-[26px] leading-none">
                {bestOfferAmount([offer], mrp, (n) => formatMoney(n, priceMarket))}
              </span>
              <span className="mt-1 text-[10px] uppercase tracking-[0.2em] leading-none">Off</span>
            </div>

            <div className="flex items-center justify-between gap-3 py-4 pl-5 pr-4 min-w-0">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-burgundy">
                  You save {formatMoney(saving, priceMarket)}
                </div>
                <div className="text-xs text-gray-600 mt-0.5 break-words">
                  {offer.source === 'promotion'
                    ? offer.label
                    : `On this ${offer.source === 'variant' ? 'shade' : 'product'}`}
                </div>
                {offer.endsAt && (
                  <div className="text-xs text-gray-600 mt-0.5">
                    Valid until {formatEndDate(offer.endsAt)}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onToggle(offer.id)}
                aria-pressed={isApplied}
                title={isApplied ? 'Tap to remove this offer' : 'Apply this offer'}
                className={`shrink-0 min-h-[44px] min-w-[92px] inline-flex items-center justify-center gap-1 rounded-sm border border-burgundy text-[11px] font-medium uppercase tracking-[0.15em] px-4 transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 ${
                  isApplied
                    ? 'bg-transparent text-burgundy hover:bg-burgundy/5'
                    : 'bg-burgundy text-white hover:bg-burgundy-red'
                }`}
              >
                {isApplied ? (
                  <>
                    <Check size={12} aria-hidden="true" /> Applied
                  </>
                ) : (
                  'Apply'
                )}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
