import 'server-only'
import { unstable_cache } from 'next/cache'
import sharp from 'sharp'
import type { Product } from '@/lib/types'

// Upload paths are timestamped, so a URL always means the same picture: cache forever.
// A failure throws, so nothing is cached and the next render tries again.
const blurFor = unstable_cache(
  async (url: string) => {
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(4000) })
    if (!res.ok) throw new Error('image fetch failed')
    const data = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(10)
      .webp({ quality: 40 })
      .toBuffer()
    return `data:image/webp;base64,${data.toString('base64')}`
  },
  ['image-blur-v1'],
  { revalidate: false },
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

  const map: Record<string, string> = {}
  await Promise.all(
    [...urls].map(async (url) => {
      try {
        map[url] = await blurFor(url)
      } catch {
        // No preview: the image just loads as before.
      }
    }),
  )
  return map
}
