// Makes the homepage hero files ahead of time, so they are served straight from the CDN
// instead of waiting for the image optimizer. Run after changing a hero photo:
//   node scripts/build-hero.mjs
// Writes public/images/hero/opt/* (content-hashed names, safe to cache for a year) and
// src/lib/hero-images.json, which HeroImage.tsx reads.
import sharp from 'sharp'
import { createHash } from 'crypto'
import { mkdir, readdir, rm, writeFile } from 'fs/promises'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(ROOT, 'public', 'images', 'hero', 'opt')
const MANIFEST = join(ROOT, 'src', 'lib', 'hero-images.json')

const HEROES = {
  desktop: { src: 'public/images/hero/hero-bg.jpeg', widths: [1080, 1440, 1920] },
  mobile: { src: 'public/images/mobile images/mobile hero.jpeg', widths: [480, 640, 835] },
}
const FORMATS = {
  avif: (img) => img.avif({ quality: 55, effort: 6 }),
  webp: (img) => img.webp({ quality: 78, effort: 6 }),
}

await rm(OUT_DIR, { recursive: true, force: true })
await mkdir(OUT_DIR, { recursive: true })

const manifest = {}
for (const [name, { src, widths }] of Object.entries(HEROES)) {
  const input = join(ROOT, src)
  const meta = await sharp(input).metadata()
  // Never upscale: the largest size is the photo's own width.
  const sizes = [...new Set(widths.map((w) => Math.min(w, meta.width)))]
  const { dominant } = await sharp(input).stats()
  const entry = { width: meta.width, height: meta.height, color: `rgb(${dominant.r}, ${dominant.g}, ${dominant.b})` }
  for (const [format, encode] of Object.entries(FORMATS)) {
    const files = []
    for (const w of sizes) {
      const buf = await encode(sharp(input).resize({ width: w })).toBuffer()
      const hash = createHash('sha1').update(buf).digest('hex').slice(0, 8)
      const file = `${name}-${w}.${hash}.${format}`
      await writeFile(join(OUT_DIR, file), buf)
      files.push({ w, url: `/images/hero/opt/${file}`, kb: Math.round(buf.length / 1024) })
    }
    entry[format] = files
  }
  manifest[name] = entry
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
for (const [name, e] of Object.entries(manifest)) {
  for (const f of ['avif', 'webp']) {
    console.log(name, f, e[f].map((x) => `${x.w}w ${x.kb}KB`).join(', '))
  }
}
console.log('files:', (await readdir(OUT_DIR)).length)
