// Writes a tiny blurred preview of every opaque image in public/images to
// src/lib/blur-static.json. Rerun after adding or replacing a file: node scripts/generate-blur.mjs
import { readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const out = {}

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) await walk(file)
    else if (/\.(jpe?g|png|webp)$/i.test(entry.name)) {
      const image = sharp(file)
      const { width = 0 } = await image.metadata()
      // Logos, icons and cut-outs look wrong with a box of blur behind them.
      if (width < 100 || !(await image.stats()).isOpaque) continue
      const data = await image.resize(10).webp({ quality: 40 }).toBuffer()
      const src = '/' + path.relative('public', file).split(path.sep).join('/')
      out[src] = 'data:image/webp;base64,' + data.toString('base64')
    }
  }
}

await walk('public/images')
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))
await writeFile('src/lib/blur-static.json', JSON.stringify(sorted, null, 2) + '\n')
console.log(Object.keys(sorted).length, 'previews written')
