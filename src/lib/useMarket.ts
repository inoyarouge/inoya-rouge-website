'use client'

import { useSyncExternalStore } from 'react'
import { COUNTRY_COOKIE, isMarket, type Market } from './markets'

const noopSubscribe = () => () => {}

function readMarket(): Market {
  const v = document.documentElement.dataset.market
  return isMarket(v) ? v : 'in'
}

/**
 * The visitor's market for client-side logic (offers, Buy Now). Returns null during SSR and
 * hydration, so markup that depends on it must render only once it is known. First-paint
 * prices never depend on this: they use the per-market [data-mp] spans instead.
 */
export function useMarket(): Market | null {
  return useSyncExternalStore(noopSubscribe, readMarket, () => null)
}

/** The visitor's ISO country code from the geo cookie, e.g. "JP". Browser only. */
export function readCountryCookie(): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${COUNTRY_COOKIE}=([A-Z]{2})(?:;|$)`))
  return m ? m[1] : null
}
