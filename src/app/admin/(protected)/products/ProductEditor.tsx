'use client'

import { useAdminData } from '@/lib/admin/refresh'
import Link from 'next/link'
import ProductForm from '@/components/admin/ProductForm'
import VariantManager from '@/components/admin/VariantManager'
import type { Product, ProductVariant, Collection, Discount, VariantImage } from '@/lib/types'
import { normalizeDiscount } from '@/lib/pricing'
import { ArrowLeft } from 'lucide-react'

// No id: the form for a new product.
export default function ProductEditor({ id }: { id: string | null }) {
  const isNew = id === null

  const data = useAdminData(async (supabase) => {
    const [productRes, collectionsRes] = await Promise.all([
      isNew
        ? null
        : supabase
            .from('products')
            .select('*, product_variants(*, discounts(*), variant_images(*)), discounts(*)')
            .eq('id', id)
            .maybeSingle()
            .throwOnError(),
      supabase
        .from('collections')
        .select('*')
        .order('category', { ascending: true })
        .order('sort_order', { ascending: true })
        .throwOnError(),
    ])
    const collections = collectionsRes.data as Collection[]
    if (!productRes?.data) return { product: null, variants: [], collections }

    const { product_variants, discounts, ...rest } = productRes.data
    const product = { ...rest, discount: normalizeDiscount(discounts) } as Product
    const variants: ProductVariant[] = ((product_variants ?? []) as (ProductVariant & {
      discounts?: unknown
      variant_images?: VariantImage[]
    })[])
      .map(({ discounts: vd, variant_images, ...v }) => ({
        ...v,
        discount: normalizeDiscount(vd as Discount | Discount[] | null | undefined),
        images: (variant_images ?? []).slice().sort((a, b) => a.sort_order - b.sort_order),
      }))
    variants.sort((a, b) => a.sort_order - b.sort_order)
    return { product, variants, collections }
  })
  if (!data) return null
  const { product, variants, collections } = data

  return (
    <div className="max-w-4xl mx-auto w-full">
      <Link
        href="/admin/products"
        prefetch={false}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors mb-6"
      >
        <ArrowLeft size={16} />
        Back to Products
      </Link>

      <h1 className="text-3xl font-display text-gray-900 mb-8">
        {isNew ? 'Add Product' : product ? `Edit: ${product.name}` : 'Product not found'}
      </h1>

      {(isNew || product) && <ProductForm product={product} collections={collections} />}

      {product && (
        <div className="mt-12">
          <VariantManager
            productId={product.id}
            productBasePrice={product.base_price}
            variants={variants}
          />
        </div>
      )}
    </div>
  )
}
