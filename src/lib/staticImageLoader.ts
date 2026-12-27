import { staticImagePath } from './staticImagePath'

/** next/image loader for the static site: every size is already a file. */
export default function staticImageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  return /\.(svg|gif)$/i.test(src) ? src : staticImagePath(src, width)
}
