import type { Product, ProductVariant, Discount, Promotion, Offer, MarketPrice, VariantImage } from './types'
import { formatMoney } from './money'

export type PriceInfo = {
  original: number
  final: number
  discountPercent: number | null
  hasDiscount: boolean
}

export function normalizeDiscount(
  raw: Discount | Discount[] | null | undefined,
): Discount | null {
  if (!raw) return null
  if (Array.isArray(raw)) return raw[0] ?? null
  return raw
}

export function isDiscountLive(d: Discount | null | undefined, now = new Date()): boolean {
  if (!d || !d.is_active) return false
  if (d.starts_at && new Date(d.starts_at) > now) return false
  if (d.ends_at && new Date(d.ends_at) <= now) return false
  return true
}

export function computePrice(product: Product, variant?: ProductVariant | null): PriceInfo {
  const original = variant?.price_override ?? product.base_price
  // Variant discount takes precedence when live; otherwise inherit the product discount.
  const d = isDiscountLive(variant?.discount) ? variant!.discount! : product.discount
  if (!isDiscountLive(d)) {
    return { original, final: original, discountPercent: null, hasDiscount: false }
  }
  const raw =
    d!.type === 'percent'
      ? original * (1 - d!.value / 100)
      : Math.max(0, original - d!.value)
  const final = Math.round(raw * 100) / 100
  const discountPercent =
    d!.type === 'percent'
      ? Math.round(d!.value)
      : original > 0
      ? Math.round(((original - final) / original) * 100)
      : 0
  return { original, final, discountPercent, hasDiscount: true }
}

export function computePriceStandalone(
  basePrice: number,
  discountEnabled: boolean,
  discountType: 'percent' | 'flat',
  discountValue: number,
): PriceInfo {
  if (!discountEnabled || !discountValue || discountValue <= 0) {
    return { original: basePrice, final: basePrice, discountPercent: null, hasDiscount: false }
  }
  const raw =
    discountType === 'percent'
      ? basePrice * (1 - discountValue / 100)
      : Math.max(0, basePrice - discountValue)
  const final = Math.round(raw * 100) / 100
  const discountPercent =
    discountType === 'percent'
      ? Math.round(discountValue)
      : basePrice > 0
      ? Math.round(((basePrice - final) / basePrice) * 100)
      : 0
  return { original: basePrice, final, discountPercent, hasDiscount: true }
}

export function formatINR(n: number): string {
  // Whole rupees show no decimals; anything else shows exactly 2 (₹849.50). Never rounds a
  // typed price — only strips float noise from arithmetic.
  return formatMoney(n, 'in')
}

export function isPromotionLive(p: Promotion | null | undefined, now = new Date()): boolean {
  if (!p || !p.is_active) return false
  if (p.starts_at && new Date(p.starts_at) > now) return false
  if (p.ends_at && new Date(p.ends_at) <= now) return false
  return true
}

export function promotionAppliesTo(p: Promotion, product: Product): boolean {
  if (p.scope === 'all') return true
  if (p.scope === 'category') return p.scope_value === product.category
  return false
}

export function computePriceFromOffers(basePrice: number, offers: Offer[]): PriceInfo {
  if (offers.length === 0) {
    return { original: basePrice, final: basePrice, discountPercent: null, hasDiscount: false }
  }

  // Sort deterministically: percent offers first (highest % first), then flat (largest ₹ first).
  // This keeps the order independent of the click order and prevents flat discounts from being
  // wasted on a zero price.
  const sorted = [...offers].sort((a, b) => {
    if (a.discountType !== b.discountType) return a.discountType === 'percent' ? -1 : 1
    return b.discountValue - a.discountValue
  })

  let running = basePrice
  for (const o of sorted) {
    running =
      o.discountType === 'percent'
        ? running * (1 - o.discountValue / 100)
        : Math.max(0, running - o.discountValue)
  }
  const final = Math.round(Math.max(0, running) * 100) / 100
  const discountPercent =
    basePrice > 0 ? Math.round(((basePrice - final) / basePrice) * 100) : 0
  return { original: basePrice, final, discountPercent, hasDiscount: final < basePrice }
}

/**
 * How an offer reads: a percentage typed in admin shows as typed; a flat amount shows as its
 * rounded share of the price it comes off ("$4.19 off" on $27.95 → "15% off"). The price
 * maths always uses the exact amount, so final prices match what admin entered.
 */
export function offerAmountLabel(
  type: 'percent' | 'flat',
  value: number,
  base: number,
  formatFlat: (n: number) => string,
): string {
  if (type === 'percent') return `${value}%`
  const pct = base > 0 ? Math.round((value / base) * 100) : 0
  return pct >= 1 ? `${pct}%` : formatFlat(value)
}

/** The amount of the single offer that saves the most on this price ("15%"), or null if none. */
export function bestOfferAmount(
  offers: Offer[],
  base: number,
  formatFlat: (n: number) => string,
): string | null {
  const saving = (o: Offer) =>
    o.discountType === 'percent' ? (base * o.discountValue) / 100 : o.discountValue
  const [first, ...rest] = offers
  if (!first) return null
  const best = rest.reduce((a, b) => (saving(b) > saving(a) ? b : a), first)
  return offerAmountLabel(best.discountType, best.discountValue, base, formatFlat)
}

export function getAvailableOffers(
  product: Product,
  variant: ProductVariant | null | undefined,
  promotions: Promotion[],
  now = new Date(),
): Offer[] {
  const offers: Offer[] = []
  const mrp = variant?.price_override ?? product.base_price
  const rupees = (n: number) => `₹${n}`

  if (variant && isDiscountLive(variant.discount, now)) {
    const d = variant.discount!
    offers.push({
      id: `discount:${d.id}`,
      source: 'variant',
      label: `${offerAmountLabel(d.type, d.value, mrp, rupees)} off this shade`,
      endsAt: d.ends_at,
      discountType: d.type,
      discountValue: d.value,
    })
  }

  if (isDiscountLive(product.discount, now)) {
    const d = product.discount!
    offers.push({
      id: `discount:${d.id}`,
      source: 'product',
      label: `${offerAmountLabel(d.type, d.value, mrp, rupees)} off this product`,
      endsAt: d.ends_at,
      discountType: d.type,
      discountValue: d.value,
    })
  }

  for (const p of promotions) {
    if (!isPromotionLive(p, now)) continue
    if (!promotionAppliesTo(p, product)) continue
    const amount =
      p.discount_type === 'percent'
        ? `${p.discount_value}% off`
        : `₹${p.discount_value} off`
    const scopeLabel =
      p.scope === 'category' && p.scope_value ? ` ${p.scope_value}` : ''
    offers.push({
      id: `promotion:${p.id}`,
      source: 'promotion',
      label: `${p.name} — ${amount}${scopeLabel}`,
      endsAt: p.ends_at,
      discountType: p.discount_type,
      discountValue: p.discount_value,
    })
  }

  return offers
}

// --- Loading products ---------------------------------------------------------

/** The one select used everywhere a product is shown with its prices. */
export const PRODUCT_SELECT =
  '*, product_variants(*, discounts(*), variant_images(*), market_prices(*)), discounts(*), market_prices(*)'

type RawVariant = Omit<ProductVariant, 'discount' | 'images' | 'market_prices'> & {
  discounts?: Discount | Discount[] | null
  variant_images?: VariantImage[] | null
  market_prices?: MarketPrice[] | null
}

type RawProduct = Omit<Product, 'variants' | 'discount' | 'market_prices'> & {
  product_variants?: RawVariant[] | null
  discounts?: Discount | Discount[] | null
  market_prices?: MarketPrice[] | null
}

function normalizeMarketPrices(rows: MarketPrice[] | null | undefined): MarketPrice[] {
  // PostgREST serialises numeric as JSON numbers; Number() guards against string drivers.
  return (rows ?? []).map((r) => ({
    ...r,
    mrp: r.mrp == null ? null : Number(r.mrp),
    discount_value: r.discount_value == null ? null : Number(r.discount_value),
  }))
}

/**
 * Turns a row selected with PRODUCT_SELECT into a Product: variants sorted (and, for the
 * storefront, only active ones), discounts flattened, images sorted. The raw embed keys
 * are dropped so they aren't sent to the client twice.
 */
export function normalizeProduct(
  raw: unknown,
  { activeVariantsOnly = true }: { activeVariantsOnly?: boolean } = {},
): Product {
  const { product_variants, discounts, market_prices, ...rest } = raw as RawProduct
  const variants = (product_variants ?? [])
    .filter((v) => !activeVariantsOnly || v.is_active)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(({ discounts: vd, variant_images, market_prices: vmp, ...v }) => ({
      ...v,
      discount: normalizeDiscount(vd),
      images: (variant_images ?? []).slice().sort((a, b) => a.sort_order - b.sort_order),
      market_prices: normalizeMarketPrices(vmp),
    }))
  return {
    ...rest,
    variants,
    discount: normalizeDiscount(discounts),
    market_prices: normalizeMarketPrices(market_prices),
  }
}
