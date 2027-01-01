import type { MarketPrice, Offer, OverseasMarket, Product, ProductVariant, Promotion } from './types'
import { getAvailableOffers, offerAmountLabel, type PriceInfo } from './pricing'

import { round2, formatMoney, type Market } from './money'

export { MARKETS, round2, formatMoney, formatMoneyCode, type Market } from './money'

// --- Markets -----------------------------------------------------------------

export const MARKET_CODES: readonly Market[] = ['in', 'us', 'eu', 'za', 'ae'] as const
export const OVERSEAS_MARKETS: readonly OverseasMarket[] = ['us', 'eu', 'za', 'ae'] as const

/** Shown whenever the visitor's country is unknown: dollars, never India's ₹. */
export const DEFAULT_MARKET: Market = 'us'

export const MARKET_COOKIE = 'ir_market'
/** The country detected from the connection, never the one the shopper picked. */
export const COUNTRY_COOKIE = 'ir_cc'
export const MARKET_CHOICE_COOKIE = 'ir_market_choice'
export const MARKET_COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 days

// What the country selector offers. 'other' is every country without its own prices.
export const MARKET_CHOICES = ['in', 'us', 'eu', 'za', 'ae', 'other'] as const
export type MarketChoice = (typeof MARKET_CHOICES)[number]

export function isMarketChoice(v: unknown): v is MarketChoice {
  return typeof v === 'string' && (MARKET_CHOICES as readonly string[]).includes(v)
}

export function choiceToMarket(choice: MarketChoice): Market {
  return choice === 'other' ? 'us' : choice
}

/** A real ISO country code; XX and ZZ are placeholders for "unknown". */
export function isCountryCode(v: unknown): v is string {
  return typeof v === 'string' && /^[A-Z]{2}$/.test(v) && v !== 'XX' && v !== 'ZZ'
}

// The 21 eurozone members (Bulgaria joined 1 Jan 2026) plus the microstates that use the euro.
const EURO_COUNTRIES = new Set([
  'AT', 'BE', 'BG', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK',
  'AD', 'MC', 'ME', 'SM', 'VA', 'XK',
])

export function isMarket(v: unknown): v is Market {
  return typeof v === 'string' && (MARKET_CODES as readonly string[]).includes(v)
}

export function isOverseasMarket(v: unknown): v is OverseasMarket {
  return typeof v === 'string' && (OVERSEAS_MARKETS as readonly string[]).includes(v)
}

/** Maps an ISO 3166-1 alpha-2 country code to a market. Anything unknown gets USD. */
export function countryToMarket(cc: string): Market {
  const c = cc.trim().toUpperCase()
  if (c === 'IN') return 'in'
  if (c === 'US') return 'us'
  if (c === 'ZA') return 'za'
  if (c === 'AE') return 'ae'
  if (EURO_COUNTRIES.has(c)) return 'eu'
  return 'us'
}

/** The selector option a country belongs to. */
export function countryToChoice(cc: string): MarketChoice {
  const market = countryToMarket(cc)
  return market === 'us' && cc !== 'US' ? 'other' : market
}

/**
 * The country to preselect in the order form. "Europe" and "Other countries" are not one
 * country, so they only keep the detected one if it belongs to them; '' means "ask".
 */
export function preselectCountry(choice: MarketChoice | null, detected: string | null): string {
  if (choice === 'in') return 'IN'
  if (choice === 'us') return 'US'
  if (choice === 'za') return 'ZA'
  if (choice === 'ae') return 'AE'
  if (!detected) return ''
  return !choice || countryToChoice(detected) === choice ? detected : ''
}

// --- Pricing -----------------------------------------------------------------

function isMarketDiscountLive(row: MarketPrice | undefined, now: Date): row is MarketPrice {
  if (!row || row.discount_type == null || row.discount_value == null) return false
  if (row.discount_starts_at && new Date(row.discount_starts_at) > now) return false
  if (row.discount_ends_at && new Date(row.discount_ends_at) <= now) return false
  return true
}

function findRow(rows: MarketPrice[] | undefined, market: OverseasMarket): MarketPrice | undefined {
  return rows?.find((r) => r.market === market)
}

export type MarketPricing = {
  /** The market whose currency the amounts are in (differs from the visitor's only on fallback). */
  priceMarket: Market
  mrp: number
  offers: Offer[]
}

function percentOff(mrp: number, final: number): number {
  return mrp > 0 ? Math.round(((mrp - final) / mrp) * 100) : 0
}

function marketOffer(row: MarketPrice, scope: 'variant' | 'product', market: Market, mrp: number): Offer {
  const v = row.discount_value!
  const amount = offerAmountLabel(row.discount_type!, v, mrp, (n) => formatMoney(n, market))
  return {
    id: `market:${row.id}`,
    source: scope,
    label: `${amount} off this ${scope === 'variant' ? 'shade' : 'product'}`,
    endsAt: row.discount_ends_at,
    discountType: row.discount_type!,
    discountValue: v,
  }
}

/**
 * MRP and available offers for a product/shade in a market. Overseas mirrors India exactly:
 * the shade's MRP override wins over the product's MRP, and the shade's and the product's
 * discounts are both offered (each opt-in), like getAvailableOffers does for ₹.
 */
export function getMarketPricing(
  product: Product,
  variant: ProductVariant | null | undefined,
  market: Market,
  promotions: Promotion[] = [],
  now = new Date(),
): MarketPricing {
  if (market !== 'in') {
    // The €, R and AED prices are optional in admin: without one, shoppers there see the exact
    // $ price and its offers. A shade's own price or offer in that market isn't used either.
    let priceMarket: OverseasMarket = market
    let productRow = findRow(product.market_prices, market)
    if (!productRow?.mrp && market !== 'us') {
      priceMarket = 'us'
      productRow = findRow(product.market_prices, 'us')
    }
    if (productRow?.mrp) {
      const shadeRow = findRow(variant?.market_prices, priceMarket)
      const mrp = shadeRow?.mrp ?? productRow.mrp
      const offers: Offer[] = []
      if (isMarketDiscountLive(shadeRow, now)) offers.push(marketOffer(shadeRow, 'variant', priceMarket, mrp))
      if (isMarketDiscountLive(productRow, now)) offers.push(marketOffer(productRow, 'product', priceMarket, mrp))
      return { priceMarket, mrp, offers }
    }
  }
  // India (and last-resort fallback): existing ₹ pricing and discount offers.
  return {
    priceMarket: 'in',
    mrp: variant?.price_override ?? product.base_price,
    offers: getAvailableOffers(product, variant, market === 'in' ? promotions : [], now),
  }
}

/**
 * Identifies "the same" offer in every market. Ids differ per market, but a product has at
 * most one shade offer and one product offer in each, so those match by type.
 */
export function offerKey(offer: Offer): string {
  return offer.source === 'promotion' ? offer.id : offer.source
}

/**
 * Price after the shopper's applied offers — the same stacking as India's
 * computePriceFromOffers (percent first, largest first, then flat). Only float noise is
 * removed; a 15% discount on 27.95 gives 23.76 (money is shown to the cent).
 */
export function priceWithOffers(mrp: number, applied: Offer[]): PriceInfo {
  if (applied.length === 0) {
    return { original: mrp, final: mrp, discountPercent: null, hasDiscount: false }
  }
  const sorted = [...applied].sort((a, b) => {
    if (a.discountType !== b.discountType) return a.discountType === 'percent' ? -1 : 1
    return b.discountValue - a.discountValue
  })
  let running = mrp
  for (const o of sorted) {
    running =
      o.discountType === 'percent'
        ? running * (1 - o.discountValue / 100)
        : Math.max(0, running - o.discountValue)
  }
  const final = round2(Math.max(0, running))
  return { original: mrp, final, discountPercent: percentOff(mrp, final), hasDiscount: final < mrp }
}

// --- "Something Extra" MRP line ----------------------------------------------

export const MRP_NOTE_INDIA = '(Inclusive of all taxes)'
export const MRP_NOTE_OVERSEAS = '(Excludes local taxes & import duties)'

// First line that starts (after an optional bullet) with MRP / M.R.P., up to its colon.
// [^\S\r\n] is "whitespace but not a line break", so non-breaking spaces pasted from
// Word/WhatsApp match. No `s` flag: `.` stops at \r, so \r\n line endings survive.
const MRP_LINE_RE = /^([^\S\r\n]*[•·\-–*]?[^\S\r\n]*)M\.?R\.?P\.?[^:\r\n]{0,30}:.*$/im

/**
 * Replaces the typed MRP line in admin's "Something Extra" text with the MRP the visitor
 * is actually shown (e.g. "• MRP: $25.99 (Excludes local taxes & import duties)"). The
 * tax note follows the displayed currency. Text without an MRP line is returned as is.
 */
export function withMarketMrp(text: string, mrp: number, priceMarket: Market): string {
  const note = priceMarket === 'in' ? MRP_NOTE_INDIA : MRP_NOTE_OVERSEAS
  // A replacer function, not a "$1…" string: "$10.99" would otherwise be read as group $1.
  return text.replace(MRP_LINE_RE, (_m, lead: string) => `${lead}MRP: ${formatMoney(mrp, priceMarket)} ${note}`)
}
