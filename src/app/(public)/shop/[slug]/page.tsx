import { Suspense, cache } from 'react'
import ProductBlur from '@/components/public/ProductBlur'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createPublicClient } from '@/lib/supabase/public'
import ShadeSelector from '@/components/public/ShadeSelector'
import ProductCard from '@/components/public/ProductCard'
import PromotionBannerResolver from '@/components/public/PromotionBannerResolver'
import TrustBadges from '@/components/public/TrustBadges'
import type { Product, ProductVariant, Promotion, VariantImage } from '@/lib/types'
import { PRODUCT_SELECT, normalizeProduct, promotionAppliesTo } from '@/lib/pricing'

// ISR: product pages are cached and served from the CDN, then revalidated in the
// background every 5 minutes (so price/promotion edits show up without a redeploy)
// instead of hitting the cross-region DB live on every visit.
export const revalidate = 300

export async function generateStaticParams() {
  try {
    const supabase = createPublicClient()
    const { data } = await supabase
      .from('products')
      .select('slug')
      .eq('is_active', true)
    return (data ?? []).map((p) => ({ slug: p.slug as string }))
  } catch {
    // If the DB/env isn't reachable at build time, fall back to on-demand ISR
    // (pages render + cache on first request) instead of failing the build.
    return []
  }
}

const getProductBySlug = cache(async (slug: string) => {
  const supabase = createPublicClient()
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()
  // A failed query is not a missing product: throwing keeps the last good cached page,
  // where returning null would cache a 404 for a product that exists.
  if (error) throw new Error(`Product query failed: ${error.message}`)
  return data
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlug(slug)

  const title = product ? `${product.name} | Inoya Rouge` : 'Product | Inoya Rouge'
  const description = product?.description ?? 'Shop Inoya Rouge luxury cosmetics'

  const variants = (product?.product_variants ?? []) as (ProductVariant & {
    variant_images?: VariantImage[]
  })[]
  const firstImage = variants
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .flatMap((v) => (v.variant_images ?? []).slice().sort((a, b) => a.sort_order - b.sort_order))[0]?.url

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `/shop/${slug}`,
      images: [firstImage ?? '/images/hero/hero-bg.jpeg'],
    },
  }
}

function SkeletonRelated() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 md:gap-x-6 gap-y-8 md:gap-y-12">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex flex-col">
          <div className="aspect-[4/5] bg-gray-100 rounded-sm animate-pulse" />
          <div className="mt-4 space-y-2 flex-grow">
            <div className="h-3 w-16 bg-gray-100 rounded animate-pulse mb-1" />
            <div className="h-5 w-32 bg-gray-100 rounded animate-pulse" />
            <div className="h-4 w-16 bg-gray-100 rounded animate-pulse mt-2" />
          </div>
          <div className="h-11 w-full bg-gray-100 rounded-sm animate-pulse mt-4" />
        </div>
      ))}
    </div>
  )
}

async function RelatedProducts({
  category,
  excludeId,
}: {
  category: string
  excludeId: string
}) {
  const supabase = createPublicClient()
  const { data } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('category', category)
    .eq('is_active', true)
    .neq('id', excludeId)
    .order('sort_order', { ascending: true })
    .limit(4)

  const products: Product[] = (data ?? []).map((p) => normalizeProduct(p))

  if (!products.length) return null

  return (
    <section className="max-w-6xl 2xl:max-w-[1400px] mx-auto px-4 py-8 md:py-16">
      <h2 className="font-serif text-xl md:text-2xl mb-4 md:mb-6">You May Also Like</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 md:gap-x-6 gap-y-8 md:gap-y-12">
        <ProductBlur products={products}>
          {products.map(p => (
            <ProductCard key={p.id} product={p} variant="shop" />
          ))}
        </ProductBlur>
      </div>
    </section>
  )
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = createPublicClient()

  const [rawProduct, promotionsRes] = await Promise.all([
    getProductBySlug(slug),
    supabase
      .from('promotions')
      .select('*')
      .eq('is_active', true),
  ])

  if (!rawProduct) notFound()

  const product: Product = normalizeProduct(rawProduct)

  // Start and end dates are checked in the browser (getAvailableOffers): this page is built
  // ahead, so an offer can start or end after that.
  const promotions = ((promotionsRes.data ?? []) as Promotion[]).filter((p) => promotionAppliesTo(p, product))

  return (
    <div>
      <PromotionBannerResolver category={product.category} />
      {/* Hero section with gradient background. The PDP description + accordion
          resolve per selected shade (with product-level fallback) inside ShadeSelector. */}
      <ProductBlur products={[product]}>
        <ShadeSelector variants={product.variants ?? []} product={product} promotions={promotions} />
      </ProductBlur>

      {/* Related products */}
      <Suspense fallback={<SkeletonRelated />}>
        <RelatedProducts
          category={product.category}
          excludeId={product.id}
        />
      </Suspense>

      {/* Brand quote & Trust badges */}
      <TrustBadges />
    </div>
  )
}
