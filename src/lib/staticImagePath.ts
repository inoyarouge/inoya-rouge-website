/**
 * File path of one image size on the static site. scripts/build-cloudflare.mjs writes the same names,
 * each with a .webp twin for browsers that can't show AVIF (see WEBP_FALLBACK).
 */
export function staticImagePath(rawSrc: string, width: number): string {
  // Some code writes spaces as %20; both spellings mean the same file.
  const src = rawSrc.replaceAll('%20', ' ')
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < src.length; i++) {
    const c = src.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0')
  return `/_img/${hex(a)}${hex(b)}-${width}.avif`
}

/** Inline script: when an AVIF fails to load, switch that image to its WebP twin. Runs before React does. */
export const WEBP_FALLBACK = `addEventListener('error',function(e){var i=e.target;if(i&&i.tagName==='IMG'&&/^\\/_img\\/.*\\.avif$/.test(i.getAttribute('src')||'')){i.srcset=i.srcset.replace(/\\.avif/g,'.webp');i.src=i.getAttribute('src').replace(/\\.avif$/,'.webp')}},true)`
