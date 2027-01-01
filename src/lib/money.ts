import type { OverseasMarket } from './types'

export type Market = 'in' | OverseasMarket

type MarketConfig = {
  currency: string
  label: string
  prefix: string
  suffix: string
  indianGrouping: boolean
}

// Only admin shows the labels. Dollars are also for every country without its own price.
// Symbols are fixed strings (not Intl) so server and browser render identical text.
export const MARKETS: Record<Market, MarketConfig> = {
  in: { currency: 'INR', label: 'India', prefix: '₹', suffix: '', indianGrouping: true },
  us: { currency: 'USD', label: 'USA and all other countries', prefix: '$', suffix: '', indianGrouping: false },
  eu: { currency: 'EUR', label: 'Europe', prefix: '€', suffix: '', indianGrouping: false },
  za: { currency: 'ZAR', label: 'South Africa', prefix: 'R', suffix: '', indianGrouping: false },
  ae: { currency: 'AED', label: 'UAE', prefix: '', suffix: ' AED', indianGrouping: false },
}

/** Rounds to 2 dp to remove float noise (27.95 * 3 = 83.85000000000001). */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function groupDigits(int: string, indian: boolean): string {
  if (int.length <= 3) return int
  if (!indian) return int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const last3 = int.slice(-3)
  const rest = int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')
  return `${rest},${last3}`
}

function amount(n: number, market: Market): string {
  const [int, frac] = round2(Math.abs(n)).toFixed(2).split('.')
  return groupDigits(int, MARKETS[market].indianGrouping) + (frac === '00' ? '' : `.${frac}`)
}

/**
 * Formats an amount exactly as stored: whole numbers without decimals, anything else
 * with exactly 2 (27.9 → 27.90). Never rounds a typed price; only strips float noise.
 */
export function formatMoney(n: number, market: Market): string {
  const cfg = MARKETS[market]
  return `${n < 0 ? '-' : ''}${cfg.prefix}${amount(n, market)}${cfg.suffix}`
}

/** Plain-text price for messages, with the ISO code: "USD 23.76". */
export function formatMoneyCode(n: number, market: Market): string {
  return `${n < 0 ? '-' : ''}${MARKETS[market].currency} ${amount(n, market)}`
}
