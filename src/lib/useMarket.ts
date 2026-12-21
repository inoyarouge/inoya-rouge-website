'use client'

import { useSyncExternalStore } from 'react'
import {
  COUNTRY_COOKIE,
  DEFAULT_MARKET,
  MARKET_CHOICE_COOKIE,
  MARKET_COOKIE,
  MARKET_COOKIE_MAX_AGE,
  choiceToMarket,
  isCountryCode,
  isMarket,
  isMarketChoice,
  type Market,
  type MarketChoice,
} from './markets'

const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

// The choice this page is showing; undefined until first read. Held in memory as well as in
// the cookie, so the selector still works for the current page when cookies are blocked.
let choice: MarketChoice | null | undefined

function readCookie(name: string): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([A-Za-z]+)(?:;|$)`))
  return m ? m[1] : null
}

function readChoice(): MarketChoice | null {
  if (choice === undefined) {
    const saved = readCookie(MARKET_CHOICE_COOKIE)
    choice = isMarketChoice(saved) ? saved : null
  }
  return choice
}

function readMarket(): Market {
  const v = document.documentElement.dataset.market
  return isMarket(v) ? v : DEFAULT_MARKET
}

function readCountry(): string | null {
  const v = readCookie(COUNTRY_COOKIE)
  return isCountryCode(v) ? v : null
}

function show(next: MarketChoice) {
  choice = next
  document.documentElement.dataset.market = choiceToMarket(next)
  notify()
}

// Coming back to a tab: follow a choice made in another one.
function followOtherTabs() {
  if (document.visibilityState !== 'visible') return
  const saved = readCookie(MARKET_CHOICE_COOKIE)
  if (isMarketChoice(saved) && saved !== readChoice()) show(saved)
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) document.addEventListener('visibilitychange', followOtherTabs)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) document.removeEventListener('visibilitychange', followOtherTabs)
  }
}

/** Changes the prices shown on the whole site and remembers the choice. */
export function setMarketChoice(next: MarketChoice) {
  const attrs = `; path=/; max-age=${MARKET_COOKIE_MAX_AGE}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`
  document.cookie = `${MARKET_CHOICE_COOKIE}=${next}${attrs}`
  document.cookie = `${MARKET_COOKIE}=${choiceToMarket(next)}${attrs}`
  show(next)
}

/**
 * The visitor's market for client-side logic (offers, Buy Now). Returns null during SSR and
 * hydration, so markup that depends on it must render only once it is known. First-paint
 * prices never depend on this: they use the per-market [data-mp] spans instead.
 */
export function useMarket(): Market | null {
  return useSyncExternalStore(subscribe, readMarket, () => null)
}

/** What the shopper picked in the country selector; null if they haven't (or during SSR). */
export function useMarketChoice(): MarketChoice | null {
  return useSyncExternalStore(subscribe, readChoice, () => null)
}

/** The ISO country detected from the visitor's connection, e.g. "JP"; null if unknown. */
export function useDetectedCountry(): string | null {
  return useSyncExternalStore(subscribe, readCountry, () => null)
}
