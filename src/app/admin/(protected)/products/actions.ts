import type { createClient } from '@/lib/supabase/client'
import { revalidatePath } from '@/lib/admin/refresh'
import { slugify } from '@/lib/slug'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { MARKETS, OVERSEAS_MARKETS, isOverseasMarket } from '@/lib/markets'
import type { OverseasMarket } from '@/lib/types'

type SupabaseClient = ReturnType<typeof createClient>

const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const
type AllowedImageType = keyof typeof ALLOWED_IMAGE_TYPES
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

function assertImageFile(file: File): AllowedImageType {
  if (!(file.type in ALLOWED_IMAGE_TYPES)) {
    throw new Error('Unsupported file type — JPEG, PNG, or WebP only')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('File exceeds 5MB')
  }
  return file.type as AllowedImageType
}

type DiscountInput =
  | { enabled: false }
  | {
      enabled: true
      type: 'percent' | 'flat'
      value: number
      starts_at: string | null
      ends_at: string | null
    }

function parseIsoOrNull(raw: FormDataEntryValue | null, field: string): string | null {
  const v = typeof raw === 'string' ? raw.trim() : ''
  if (!v) return null
  const d = new Date(v)
  if (isNaN(d.getTime())) throw new Error(`Invalid date for ${field}`)
  return d.toISOString()
}

/** Validates the discount fields without writing anything. */
function parseDiscount(formData: FormData): DiscountInput {
  if (formData.get('discount_enabled') !== '1') return { enabled: false }
  const type = formData.get('discount_type')
  if (type !== 'percent' && type !== 'flat') throw new Error('Invalid discount type')
  const value = parseFloat(formData.get('discount_value') as string)
  if (!value || value <= 0) {
    throw new Error('Discount value must be greater than 0')
  }
  if (type === 'percent' && value > 100) {
    throw new Error('Percent discount cannot exceed 100')
  }
  // Dates arrive as ISO strings converted in the browser (see src/lib/datetime.ts).
  const starts_at = parseIsoOrNull(formData.get('discount_starts_at'), 'discount start')
  const ends_at = parseIsoOrNull(formData.get('discount_ends_at'), 'discount end')
  if (starts_at && ends_at && starts_at >= ends_at) {
    throw new Error('The discount must end after it starts')
  }
  return { enabled: true, type, value, starts_at, ends_at }
}

async function saveDiscount(
  supabase: SupabaseClient,
  target: { productId: string } | { variantId: string },
  input: DiscountInput,
) {
  const isVariant = 'variantId' in target
  const scopeColumn = isVariant ? 'variant_id' : 'product_id'
  const scopeValue = isVariant ? target.variantId : target.productId

  if (!input.enabled) {
    const { error } = await supabase.from('discounts').delete().eq(scopeColumn, scopeValue)
    if (error) {
      console.error('deleteDiscount error:', error)
      throw new Error('Failed to clear discount')
    }
    return
  }
  const payload = {
    product_id: isVariant ? null : target.productId,
    variant_id: isVariant ? target.variantId : null,
    type: input.type,
    value: input.value,
    starts_at: input.starts_at,
    ends_at: input.ends_at,
    is_active: true,
  }
  const { error } = await supabase
    .from('discounts')
    .upsert(payload, { onConflict: scopeColumn })
  if (error) {
    console.error('upsertDiscount error:', error)
    throw new Error('Failed to save discount')
  }
}

// --- Market prices (US / EU / ZA / AE) ---

const PRICE_RE = /^\d+(\.\d{1,2})?$/

type MarketPriceInput = {
  market: OverseasMarket
  mrp: number | null
  discount: DiscountInput
}

function parseDecimal(raw: unknown, label: string, field: string): number | null {
  const v = typeof raw === 'string' ? raw.trim() : ''
  if (!v) return null
  if (!PRICE_RE.test(v) || Number(v) <= 0) {
    throw new Error(`${label}: ${field} must be a positive number with at most 2 decimals`)
  }
  return Number(v)
}

/** The product's ₹ price, which every product needs. */
function parseBasePrice(formData: FormData): number {
  const mrp = parseDecimal(formData.get('base_price'), MARKETS.in.label, 'MRP')
  if (mrp == null) throw new Error(`${MARKETS.in.label}: MRP is required`)
  return mrp
}

/**
 * Validates the per-market prices without writing anything. Each market mirrors India: an MRP
 * plus an optional % or flat discount with optional dates. A product needs its $ MRP; without a
 * €, R or AED one, shoppers there see the $ price. A shade's MRP is an optional override.
 * Values with more than 2 decimals are rejected so numeric(10,2) never rounds them silently.
 */
function parseMarketPrices(formData: FormData, scope: 'product' | 'shade'): MarketPriceInput[] {
  const raw = formData.get('market_prices')
  if (typeof raw !== 'string') {
    if (scope === 'product') throw new Error('International prices are required')
    return []
  }
  let rows: unknown
  try {
    rows = JSON.parse(raw)
  } catch {
    throw new Error('Invalid international prices')
  }
  if (!Array.isArray(rows)) throw new Error('Invalid international prices')

  const seen = new Set<string>()
  const out: MarketPriceInput[] = []
  for (const r of rows as Record<string, unknown>[]) {
    const market = r?.market
    if (!isOverseasMarket(market) || seen.has(market)) throw new Error('Invalid market')
    seen.add(market)
    const label = MARKETS[market].label

    const mrp = parseDecimal(r.mrp, label, 'MRP')
    if (mrp == null && scope === 'product') {
      if (market === 'us') throw new Error(`${label}: MRP is required`)
      if (r.discount_type) throw new Error(`${label}: add a price or switch the offer off`)
    }

    let discount: DiscountInput = { enabled: false }
    const type = r.discount_type
    if (type === 'percent' || type === 'flat') {
      const value = parseDecimal(r.discount_value, label, 'discount value')
      if (value == null) throw new Error(`${label}: discount value is required`)
      if (type === 'percent' && value > 100) throw new Error(`${label}: percent discount cannot exceed 100`)
      if (type === 'flat' && mrp != null && value >= mrp) {
        throw new Error(`${label}: a flat discount must be less than the MRP`)
      }
      const starts_at = parseIsoOrNull(r.discount_starts_at as string, `${label} discount start`)
      const ends_at = parseIsoOrNull(r.discount_ends_at as string, `${label} discount end`)
      if (starts_at && ends_at && starts_at >= ends_at) {
        throw new Error(`${label}: the discount must end after it starts`)
      }
      discount = { enabled: true, type, value, starts_at, ends_at }
    } else if (type) {
      throw new Error(`${label}: invalid discount type`)
    }
    out.push({ market, mrp, discount })
  }
  // Every market must be sent, also the empty ones: a missing one would keep its old price.
  if (scope === 'product' && seen.size !== OVERSEAS_MARKETS.length) {
    throw new Error('Invalid international prices')
  }
  return out
}

/** A shade's flat discount without its own MRP must stay below the product's MRP. */
async function assertShadeFlatDiscounts(
  supabase: SupabaseClient,
  productId: string,
  rows: MarketPriceInput[],
) {
  const needsCheck = rows.filter((r) => r.mrp == null && r.discount.enabled && r.discount.type === 'flat')
  if (needsCheck.length === 0) return
  const { data } = await supabase
    .from('market_prices')
    .select('market, mrp')
    .eq('product_id', productId)
  for (const r of needsCheck) {
    const productMrp = Number(data?.find((x) => x.market === r.market)?.mrp ?? 0)
    if (r.discount.enabled && productMrp > 0 && r.discount.value >= productMrp) {
      throw new Error(`${MARKETS[r.market].label}: a flat discount must be less than the MRP`)
    }
  }
}

async function saveMarketPrices(
  supabase: SupabaseClient,
  target: { productId: string } | { variantId: string },
  rows: MarketPriceInput[],
) {
  const isVariant = 'variantId' in target
  const scopeColumn = isVariant ? 'variant_id' : 'product_id'
  const scopeValue = isVariant ? target.variantId : target.productId

  // A shade row with neither an MRP override nor a discount means "use the product's".
  const isEmpty = (r: MarketPriceInput) => r.mrp == null && !r.discount.enabled
  const toDelete = rows.filter(isEmpty).map((r) => r.market)
  const toUpsert = rows
    .filter((r) => !isEmpty(r))
    .map((r) => ({
      product_id: isVariant ? null : target.productId,
      variant_id: isVariant ? target.variantId : null,
      market: r.market,
      mrp: r.mrp,
      discount_type: r.discount.enabled ? r.discount.type : null,
      discount_value: r.discount.enabled ? r.discount.value : null,
      discount_starts_at: r.discount.enabled ? r.discount.starts_at : null,
      discount_ends_at: r.discount.enabled ? r.discount.ends_at : null,
    }))

  if (toDelete.length > 0) {
    const { error } = await supabase
      .from('market_prices')
      .delete()
      .eq(scopeColumn, scopeValue)
      .in('market', toDelete)
    if (error) {
      console.error('deleteMarketPrices error:', error)
      throw new Error('Failed to clear international prices')
    }
  }
  if (toUpsert.length > 0) {
    const { error } = await supabase
      .from('market_prices')
      .upsert(toUpsert, { onConflict: `${scopeColumn},market` })
    if (error) {
      console.error('upsertMarketPrices error:', error)
      throw new Error('Failed to save international prices')
    }
  }
}

/** Prices show on every storefront page (home, shop, categories, product pages). */
function revalidateStorefront() {
  revalidatePath('/')
}

// --- Products ---

/**
 * Adds the product switched off, without its prices. updateProduct, called next with the same
 * form, saves the prices and then switches it on. These are separate requests from the browser,
 * so a dropped connection must never leave a product live without its $ price.
 */
export async function createProduct(formData: FormData): Promise<string> {
  const { supabase } = await requireAdmin()

  // Validate everything before any write, so a bad field never leaves a half-saved product.
  const base_price = parseBasePrice(formData)
  parseDiscount(formData)
  parseMarketPrices(formData, 'product')

  const name = formData.get('name') as string
  const baseSlug = slugify(name) || 'product'

  const { data: existing } = await supabase
    .from('products')
    .select('slug')
    .like('slug', `${baseSlug}%`)

  const taken = new Set((existing ?? []).map((r) => r.slug))
  let slug = baseSlug
  let n = 2
  while (taken.has(slug)) {
    slug = `${baseSlug}-${n}`
    n++
  }

  const { data, error } = await supabase
    .from('products')
    .insert({
      name,
      slug,
      description: (formData.get('description') as string) || null,
      base_price,
      category: formData.get('category') as string,
      collection: (formData.get('collection') as string) || null,
      is_active: false,
      sort_order: parseInt(formData.get('sort_order') as string) || 0,
      about_product: (formData.get('about_product') as string) || null,
      what_makes_unique: (formData.get('what_makes_unique') as string) || null,
      how_to_use: (formData.get('how_to_use') as string) || null,
      ingredients: (formData.get('ingredients') as string) || null,
      additional_info: (formData.get('additional_info') as string) || null,
      buy_url: (formData.get('buy_url') as string) || null,
    })
    .select('id')
    .single()

  if (error) {
    console.error('createProduct error:', error)
    throw new Error('Failed to create product')
  }

  revalidateStorefront()
  return data.id
}

export async function updateProduct(id: string, formData: FormData) {
  const { supabase } = await requireAdmin()

  const base_price = parseBasePrice(formData)
  const discount = parseDiscount(formData)
  const marketPrices = parseMarketPrices(formData, 'product')

  const name = formData.get('name') as string

  // Fetch the current slug so we can revalidate the old URL
  const { data: currentProduct } = await supabase
    .from('products')
    .select('slug')
    .eq('id', id)
    .single()
  const oldSlug = currentProduct?.slug

  // Regenerate slug from the (possibly updated) name
  const baseSlug = slugify(name) || 'product'

  // Check for collisions, excluding this product's own row
  const { data: existing } = await supabase
    .from('products')
    .select('slug')
    .like('slug', `${baseSlug}%`)
    .neq('id', id)

  const taken = new Set((existing ?? []).map((r) => r.slug))
  let slug = baseSlug
  let n = 2
  while (taken.has(slug)) {
    slug = `${baseSlug}-${n}`
    n++
  }

  // Before the product itself, which may switch it on.
  await saveMarketPrices(supabase, { productId: id }, marketPrices)
  await saveDiscount(supabase, { productId: id }, discount)

  const { error } = await supabase
    .from('products')
    .update({
      name,
      slug,
      description: (formData.get('description') as string) || null,
      base_price,
      category: formData.get('category') as string,
      collection: (formData.get('collection') as string) || null,
      is_active: formData.get('is_active') === 'true',
      sort_order: parseInt(formData.get('sort_order') as string) || 0,
      about_product: (formData.get('about_product') as string) || null,
      what_makes_unique: (formData.get('what_makes_unique') as string) || null,
      how_to_use: (formData.get('how_to_use') as string) || null,
      ingredients: (formData.get('ingredients') as string) || null,
      additional_info: (formData.get('additional_info') as string) || null,
      buy_url: (formData.get('buy_url') as string) || null,
    })
    .eq('id', id)

  if (error) {
    console.error('updateProduct error:', error)
    throw new Error('Failed to update product')
  }

  // Covers the admin pages, every shop/category page and both old and new slug URLs.
  revalidateStorefront()
}

export async function deleteProduct(id: string) {
  const { supabase } = await requireAdmin()

  // Delete variant images from storage first
  const { data: variants } = await supabase
    .from('product_variants')
    .select('image_url')
    .eq('product_id', id)

  if (variants) {
    const paths = variants
      .map((v) => v.image_url)
      .filter(Boolean)
      .map((url) => {
        const parts = url!.split('/product-images/')
        return parts[1] ?? ''
      })
      .filter(Boolean)

    if (paths.length > 0) {
      await supabase.storage.from('product-images').remove(paths)
    }
  }

  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) {
    console.error('deleteProduct error:', error)
    throw new Error('Failed to delete product')
  }
  revalidateStorefront()
}

export async function toggleProductActive(id: string, is_active: boolean) {
  const { supabase } = await requireAdmin()

  if (is_active) {
    // Without the $ price, overseas shoppers would see the ₹ price.
    const { data, error } = await supabase
      .from('products')
      .select('base_price, market_prices(market)')
      .eq('id', id)
      .single()
    if (error) throw new Error('Failed to toggle product')
    const missing: string[] = []
    if (!(Number(data.base_price) > 0)) missing.push(MARKETS.in.label)
    if (!data.market_prices.some((r) => r.market === 'us')) missing.push(MARKETS.us.label)
    if (missing.length > 0) {
      throw new Error(`Add the price first (${missing.join('; ')}). Open the product with Edit.`)
    }
  }

  const { error } = await supabase
    .from('products')
    .update({ is_active })
    .eq('id', id)

  if (error) {
    console.error('toggleProduct error:', error)
    throw new Error('Failed to toggle product')
  }
  revalidateStorefront()
}

// --- Variants ---

export async function createVariant(productId: string, formData: FormData) {
  const { supabase } = await requireAdmin()

  const discount = parseDiscount(formData)
  const price_override = parseDecimal(formData.get('price_override'), MARKETS.in.label, 'MRP')
  const marketPrices = parseMarketPrices(formData, 'shade')
  await assertShadeFlatDiscounts(supabase, productId, marketPrices)

  const { data, error } = await supabase
    .from('product_variants')
    .insert({
      product_id: productId,
      shade_name: formData.get('shade_name') as string,
      shade_color: (formData.get('shade_color') as string) || null,
      image_url: (formData.get('image_url') as string) || null,
      price_override,
      is_active: formData.get('is_active') === 'true',
      sort_order: parseInt(formData.get('sort_order') as string) || 0,
      description: (formData.get('description') as string) || null,
      about_product: (formData.get('about_product') as string) || null,
      what_makes_unique: (formData.get('what_makes_unique') as string) || null,
      how_to_use: (formData.get('how_to_use') as string) || null,
      ingredients: (formData.get('ingredients') as string) || null,
      additional_info: (formData.get('additional_info') as string) || null,
    })
    .select('id')
    .single()

  if (error) {
    console.error('createVariant error:', error)
    throw new Error('Failed to create variant')
  }

  await saveDiscount(supabase, { variantId: data.id }, discount)
  await saveMarketPrices(supabase, { variantId: data.id }, marketPrices)

  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
  return data.id
}

export async function updateVariant(
  id: string,
  productId: string,
  formData: FormData
) {
  const { supabase } = await requireAdmin()

  const discount = parseDiscount(formData)
  const price_override = parseDecimal(formData.get('price_override'), MARKETS.in.label, 'MRP')
  const marketPrices = parseMarketPrices(formData, 'shade')
  await assertShadeFlatDiscounts(supabase, productId, marketPrices)

  const { error } = await supabase
    .from('product_variants')
    .update({
      shade_name: formData.get('shade_name') as string,
      shade_color: (formData.get('shade_color') as string) || null,
      image_url: (formData.get('image_url') as string) || null,
      price_override,
      is_active: formData.get('is_active') === 'true',
      sort_order: parseInt(formData.get('sort_order') as string) || 0,
      description: (formData.get('description') as string) || null,
      about_product: (formData.get('about_product') as string) || null,
      what_makes_unique: (formData.get('what_makes_unique') as string) || null,
      how_to_use: (formData.get('how_to_use') as string) || null,
      ingredients: (formData.get('ingredients') as string) || null,
      additional_info: (formData.get('additional_info') as string) || null,
    })
    .eq('id', id)

  if (error) {
    console.error('updateVariant error:', error)
    throw new Error('Failed to update variant')
  }

  await saveDiscount(supabase, { variantId: id }, discount)
  await saveMarketPrices(supabase, { variantId: id }, marketPrices)

  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}

export async function deleteVariant(id: string, productId: string, imageUrl: string | null) {
  const { supabase } = await requireAdmin()

  // Pull all gallery storage paths so we can remove them in one batch.
  const { data: galleryRows } = await supabase
    .from('variant_images')
    .select('storage_path')
    .eq('variant_id', id)

  const paths = new Set<string>()
  for (const row of galleryRows ?? []) {
    if (row.storage_path) paths.add(row.storage_path)
  }
  // Also cover legacy `image_url` values not yet migrated into the gallery.
  if (imageUrl) {
    const legacy = imageUrl.split('/product-images/')[1]
    if (legacy) paths.add(legacy)
  }

  if (paths.size > 0) {
    await supabase.storage.from('product-images').remove([...paths])
  }

  // FK ON DELETE CASCADE removes variant_images rows automatically.
  const { error } = await supabase
    .from('product_variants')
    .delete()
    .eq('id', id)

  if (error) {
    console.error('deleteVariant error:', error)
    throw new Error('Failed to delete variant')
  }
  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}

export async function toggleVariantActive(id: string, productId: string, is_active: boolean) {
  const { supabase } = await requireAdmin()

  const { error } = await supabase
    .from('product_variants')
    .update({ is_active })
    .eq('id', id)

  if (error) {
    console.error('toggleVariant error:', error)
    throw new Error('Failed to toggle variant')
  }
  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}

export async function reorderProducts(items: { id: string; sort_order: number }[]) {
  const { supabase } = await requireAdmin()

  const results = await Promise.all(
    items.map(({ id, sort_order }) =>
      supabase.from('products').update({ sort_order }).eq('id', id)
    )
  )

  const failed = results.find((r) => r.error)
  if (failed?.error) throw new Error('Failed to reorder products')

  revalidatePath('/admin/products')
}

export async function reorderVariants(
  productId: string,
  items: { id: string; sort_order: number }[]
) {
  const { supabase } = await requireAdmin()

  const results = await Promise.all(
    items.map(({ id, sort_order }) =>
      supabase.from('product_variants').update({ sort_order }).eq('id', id)
    )
  )

  const failed = results.find((r) => r.error)
  if (failed?.error) throw new Error('Failed to reorder variants')

  revalidatePath(`/admin/products/${productId}`)
}

export async function uploadVariantImage(
  productId: string,
  variantId: string,
  formData: FormData
) {
  const { supabase } = await requireAdmin()

  const file = formData.get('file') as File
  if (!file) throw new Error('No file provided')

  const mime = assertImageFile(file)
  const ext = ALLOWED_IMAGE_TYPES[mime]
  const path = `${productId}/${variantId}_${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('product-images')
    .upload(path, file)

  if (uploadError) {
    console.error('Supabase uploadImage error:', uploadError)
    throw new Error('Failed to upload image')
  }

  const { data: urlData } = supabase.storage
    .from('product-images')
    .getPublicUrl(path)

  return urlData.publicUrl
}

// --- Variant image gallery (multi-image per shade) ---

async function syncVariantPrimaryImage(
  supabase: SupabaseClient,
  variantId: string,
) {
  const { data: primary } = await supabase
    .from('variant_images')
    .select('url')
    .eq('variant_id', variantId)
    .order('sort_order', { ascending: true })
    .limit(1)
    .maybeSingle()

  await supabase
    .from('product_variants')
    .update({ image_url: primary?.url ?? null })
    .eq('id', variantId)
}

export async function uploadVariantImages(
  productId: string,
  variantId: string,
  formData: FormData,
) {
  const { supabase } = await requireAdmin()

  const files = formData.getAll('files').filter((f): f is File => f instanceof File && f.size > 0)
  if (files.length === 0) throw new Error('No files provided')

  const fileMimes = files.map(assertImageFile)

  const { data: existing } = await supabase
    .from('variant_images')
    .select('sort_order')
    .eq('variant_id', variantId)
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle()

  const baseSort = (existing?.sort_order ?? -1) + 1
  const batchTimestamp = Date.now()

  const uploads = await Promise.all(
    files.map(async (file, i) => {
      const ext = ALLOWED_IMAGE_TYPES[fileMimes[i]]
      const storagePath = `${productId}/${variantId}_${batchTimestamp}_${i}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(storagePath, file)
      if (uploadError) {
        console.error('Supabase uploadVariantImages upload error:', uploadError)
        throw new Error('Failed to upload image')
      }
      const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(storagePath)
      return {
        variant_id: variantId,
        url: urlData.publicUrl,
        storage_path: storagePath,
        sort_order: baseSort + i,
      }
    }),
  )

  const { data: inserted, error: insertError } = await supabase
    .from('variant_images')
    .insert(uploads)
    .select('*')

  if (insertError) {
    console.error('Supabase uploadVariantImages insert error:', insertError)
    await supabase.storage.from('product-images').remove(uploads.map((u) => u.storage_path))
    throw new Error('Failed to record images')
  }

  await syncVariantPrimaryImage(supabase, variantId)

  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
  return inserted
}

export async function deleteVariantImage(
  imageId: string,
  productId: string,
  variantId: string,
) {
  const { supabase } = await requireAdmin()

  const { data: row, error: fetchErr } = await supabase
    .from('variant_images')
    .select('storage_path')
    .eq('id', imageId)
    .single()

  if (fetchErr || !row) {
    throw new Error('Image not found')
  }

  if (row.storage_path) {
    await supabase.storage.from('product-images').remove([row.storage_path])
  }

  const { error: delErr } = await supabase.from('variant_images').delete().eq('id', imageId)
  if (delErr) {
    console.error('deleteVariantImage error:', delErr)
    throw new Error('Failed to delete image')
  }

  // Re-compact sort_order so 0..n-1 stays contiguous and the primary is always sort_order=0.
  const { data: remaining } = await supabase
    .from('variant_images')
    .select('id')
    .eq('variant_id', variantId)
    .order('sort_order', { ascending: true })

  if (remaining && remaining.length > 0) {
    await Promise.all(
      remaining.map((r, idx) =>
        supabase.from('variant_images').update({ sort_order: idx }).eq('id', r.id),
      ),
    )
  }

  await syncVariantPrimaryImage(supabase, variantId)

  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}

export async function reorderVariantImages(
  productId: string,
  variantId: string,
  items: { id: string; sort_order: number }[],
) {
  const { supabase } = await requireAdmin()

  const results = await Promise.all(
    items.map(({ id, sort_order }) =>
      supabase.from('variant_images').update({ sort_order }).eq('id', id),
    ),
  )

  const failed = results.find((r) => r.error)
  if (failed?.error) throw new Error('Failed to reorder images')

  await syncVariantPrimaryImage(supabase, variantId)

  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}
