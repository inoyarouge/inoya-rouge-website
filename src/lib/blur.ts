import 'server-only'
import { unstable_cache } from 'next/cache'
import sharp from 'sharp'
import type { Product } from '@/lib/types'

const MAX_BYTES = 8 * 1024 * 1024

// Only this project's public product photos are fetched, whatever the database holds.
function allowedPrefix(): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  return base ? `${base.replace(/\/+$/, '')}/storage/v1/object/public/product-images/` : null
}

// Upload paths are timestamped, so a URL keeps meaning the same picture. Failures are cached
// too (as ''), so a missing file or a storage outage can't slow every page down; each entry
// is refreshed in the background after 6 hours.
const blurFor = unstable_cache(
  async (url: string): Promise<string> => {
    try {
      const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(3000) })
      const declared = Number(res.headers.get('content-length') ?? 0)
      if (!res.ok || declared > MAX_BYTES) return ''
      const body = Buffer.from(await res.arrayBuffer())
      if (body.length > MAX_BYTES) return ''
      const data = await sharp(body, { limitInputPixels: 40_000_000 })
        .resize(10)
        .webp({ quality: 40 })
        .toBuffer()
      return `data:image/webp;base64,${data.toString('base64')}`
    } catch {
      return ''
    }
  },
  ['image-blur-v2'],
  { revalidate: 6 * 60 * 60 },
)

/** Previews for every photo of these products, keyed by image URL. Best effort. */
export async function productBlurMap(products: Product[]): Promise<Record<string, string>> {
  const urls = new Set<string>()
  for (const product of products) {
    for (const variant of product.variants ?? []) {
      if (variant.image_url) urls.add(variant.image_url)
      for (const image of variant.images ?? []) urls.add(image.url)
    }
  }

  const prefix = allowedPrefix()
  const map: Record<string, string> = {}
  if (!prefix) return map
  await Promise.all(
    [...urls]
      .filter((url) => url.startsWith(prefix))
      .map(async (url) => {
        try {
          const blur = await blurFor(url)
          if (blur) map[url] = blur
        } catch {
          // No preview: the image just loads as before.
        }
      }),
  )
  return map
}
