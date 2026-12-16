import { BlurProvider } from '@/components/public/BlurImage'
import { productBlurMap } from '@/lib/blur'
import type { Product } from '@/lib/types'

/** Server component: gives the images inside it previews for these products' photos. */
export default async function ProductBlur({
  products,
  children,
}: {
  products: Product[]
  children: React.ReactNode
}) {
  return <BlurProvider map={await productBlurMap(products)}>{children}</BlurProvider>
}
