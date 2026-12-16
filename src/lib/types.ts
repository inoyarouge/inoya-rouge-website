export type Product = {
  id: string
  slug: string
  name: string
  description: string | null
  base_price: number
  category: 'Lips' | 'Eyes' | 'Face'
  collection: string | null
  is_active: boolean
  sort_order: number
  created_at: string
  about_product: string | null
  what_makes_unique: string | null
  how_to_use: string | null
  ingredients: string | null
  additional_info: string | null
  buy_url: string | null
  variants?: ProductVariant[]
  discount?: Discount | null
  market_prices?: MarketPrice[]
}

// Markets outside India. India's prices live on products/product_variants.
export type OverseasMarket = 'us' | 'eu' | 'za' | 'ae'

// One row per market for a product (MRP required) or a shade (optional MRP override and/or
// its own discount) — the overseas mirror of base_price / price_override + discounts.
export type MarketPrice = {
  id: string
  product_id: string | null
  variant_id: string | null
  market: OverseasMarket
  mrp: number | null
  discount_type: 'percent' | 'flat' | null
  discount_value: number | null
  discount_starts_at: string | null
  discount_ends_at: string | null
  created_at: string
  updated_at: string
}

export type Discount = {
  id: string
  product_id: string | null
  variant_id: string | null
  type: 'percent' | 'flat'
  value: number
  starts_at: string | null
  ends_at: string | null
  is_active: boolean
  created_at: string
}

export type ProductVariant = {
  id: string
  product_id: string
  shade_name: string
  shade_color: string | null
  image_url: string | null
  price_override: number | null
  is_active: boolean
  sort_order: number
  created_at: string
  // Per-shade description overrides. Blank/null = inherit the product-level value.
  description: string | null
  about_product: string | null
  what_makes_unique: string | null
  how_to_use: string | null
  ingredients: string | null
  additional_info: string | null
  discount?: Discount | null
  images?: VariantImage[]
  market_prices?: MarketPrice[]
}

export type VariantImage = {
  id: string
  variant_id: string
  url: string
  storage_path: string
  sort_order: number
  created_at: string
}

export type Testimonial = {
  id: string
  author_name: string
  author_email: string | null
  title: string
  content: string
  status: 'pending' | 'approved' | 'rejected'
  sort_order: number
  created_at: string
}

export type Collection = {
  id: string
  category: 'Lips' | 'Eyes' | 'Face'
  name: string
  sort_order: number
  created_at: string
}

export type Promotion = {
  id: string
  name: string
  description: string | null
  discount_type: 'percent' | 'flat'
  discount_value: number
  scope: 'all' | 'category'
  scope_value: string | null
  starts_at: string | null
  ends_at: string | null
  is_active: boolean
  created_at: string
}

export type Offer = {
  id: string
  source: 'product' | 'variant' | 'promotion'
  label: string
  endsAt: string | null
  discountType: 'percent' | 'flat'
  discountValue: number
}
