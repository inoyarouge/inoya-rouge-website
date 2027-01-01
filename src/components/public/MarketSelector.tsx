'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import {
  MARKET_CHOICES,
  MARKET_CODES,
  countryToChoice,
  type Market,
  type MarketChoice,
} from '@/lib/markets'
import { countryName } from '@/lib/countries'
import { setMarketChoice, useDetectedCountry, useMarket, useMarketChoice } from '@/lib/useMarket'

const OPTIONS: Record<MarketChoice, { name: string; note?: string; symbol: string }> = {
  in: { name: 'India', symbol: '₹' },
  us: { name: 'USA', symbol: '$' },
  eu: { name: 'Europe', note: 'euro countries', symbol: '€' },
  za: { name: 'South Africa', symbol: 'R' },
  ae: { name: 'UAE', symbol: 'AED' },
  other: { name: 'Other countries', symbol: '$' },
}

// Short label for the menus, one per market. "US $" names the currency, so it is also right
// for visitors outside the US and for those we can't locate.
const MENU_LABELS: Record<Market, string> = {
  in: 'India ₹',
  us: 'US $',
  eu: 'Europe €',
  za: 'SA R',
  ae: 'UAE AED',
}

/** Where prices are for, or null when that isn't one known place. */
function destination(choice: MarketChoice | null, detected: string | null): string | null {
  if (choice) return choice === 'other' ? null : OPTIONS[choice].name
  if (!detected) return null
  if (detected === 'US' || detected === 'AE') return OPTIONS[countryToChoice(detected)].name
  return countryName(detected)
}

/**
 * Lets shoppers correct the country the site guessed. `menu` is the compact version in the
 * top bar; `line` is the sentence under the product price.
 */
export default function MarketSelector({ variant }: { variant: 'menu' | 'line' }) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const market = useMarket()
  const choice = useMarketChoice()
  const detected = useDetectedCountry()

  useEffect(() => {
    if (!isOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setIsOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setIsOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  const place = destination(choice, detected)
  const current = choice ?? (detected ? countryToChoice(detected) : null)
  const summary = place ? `Shipping to: ${place}` : 'Prices in US dollars'

  const pick = (next: MarketChoice) => {
    setMarketChoice(next)
    setIsOpen(false)
    buttonRef.current?.focus()
  }

  const trigger = {
    ref: buttonRef,
    type: 'button' as const,
    onClick: () => setIsOpen((o) => !o),
    'aria-expanded': isOpen,
    'aria-controls': panelId,
  }

  return (
    <div
      ref={rootRef}
      className={variant === 'menu' ? 'relative shrink-0' : 'relative mb-4 -mt-4 min-h-[44px] flex items-center'}
      onBlur={(e) => {
        // Tabbing out of the list closes it. A null target (tapping blank space) is left to
        // the pointer handler above.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setIsOpen(false)
      }}
    >
      {variant === 'menu' ? (
        <button
          {...trigger}
          className="min-h-[44px] px-1 flex items-center gap-1 font-sans text-[13px] md:text-[14px] text-[#211a17] hover:text-burgundy transition-colors whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
        >
          {/* One label per market; CSS shows the right one on first paint, like prices. */}
          {MARKET_CODES.map((m) => (
            <span key={m} data-mp={m}>
              {MENU_LABELS[m]}
            </span>
          ))}
          <span className="sr-only">{market ? `. ${summary}. Change country` : '. Change country'}</span>
          <ChevronDown size={14} aria-hidden="true" className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      ) : (
        // Unknown until hydration: the row keeps its height, so nothing moves when it fills in.
        market && (
          <p className="font-sans text-[14px] text-gray-600 flex items-center flex-wrap">
            <span aria-live="polite">{summary}</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <button
              {...trigger}
              aria-label="Change country"
              className="min-h-[44px] text-burgundy underline underline-offset-2 hover:opacity-70 transition-opacity outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
            >
              Change
            </button>
          </p>
        )
      )}

      <div
        id={panelId}
        hidden={!isOpen}
        className={`absolute top-full z-50 w-[240px] bg-[#fff8f6] border border-black/10 shadow-xl py-2 ${variant === 'menu' ? 'right-0' : 'left-0'}`}
      >
        <p className="px-4 pt-1 pb-2 font-sans text-[12px] text-gray-600">Where should we deliver?</p>
        <ul>
          {MARKET_CHOICES.map((c) => (
            <li key={c}>
              <button
                type="button"
                onClick={() => pick(c)}
                aria-current={c === current ? 'true' : undefined}
                className={`w-full min-h-[44px] px-4 flex items-center gap-2 text-left font-sans text-[14px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-burgundy ${c === current ? 'text-burgundy font-semibold bg-burgundy/5' : 'text-[#211a17] hover:bg-burgundy/5'}`}
              >
                <span className="flex-1">
                  {OPTIONS[c].name}
                  {OPTIONS[c].note && <span className="text-[12px] font-normal text-gray-600"> ({OPTIONS[c].note})</span>}
                </span>
                {c === current && <Check size={14} aria-hidden="true" />}
                <span>{OPTIONS[c].symbol}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
