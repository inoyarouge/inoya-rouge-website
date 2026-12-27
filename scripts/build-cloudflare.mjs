// Builds the site as plain files for Cloudflare Pages: npm run build:cloudflare
// Output: dist-cloudflare/ (pages, in-site navigation data, every image size, and the worker)
// and dist-admin/ (the admin pages and their own worker, for a separate address).
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { build } from 'esbuild'
import sharp from 'sharp'

const require = createRequire(import.meta.url)
const root = path.resolve(import.meta.dirname, '..')
const out = path.join(root, 'dist-cloudflare')
const adminOut = path.join(root, 'dist-admin')
const app = path.join(root, '.next/server/app')
// Some internet connections block inoya-admin.pages.dev. Change this to https://admin.inoya.in once that works.
const ADMIN_ORIGIN = process.env.ADMIN_ORIGIN ?? 'https://inoya-rouge.netlify.app'

process.env.NODE_ENV = 'production' // next.config.js loosens the security headers otherwise.
process.env.NEXT_PUBLIC_STATIC_SITE = '1'
require('@next/env').loadEnvConfig(root)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '')
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
if (!supabaseUrl || !anonKey) throw new Error('NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required')
// Database errors during the build are written here (src/lib/supabase/public.ts).
const errorsFile = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'inoya-build-')), 'errors.txt')
process.env.BUILD_ERRORS_FILE = errorsFile

// Google Fonts sometimes sends one bad reply, which fails the whole build, so try again.
for (let attempt = 1; ; attempt++) {
  await fs.writeFile(errorsFile, '')
  await fs.rm(path.join(root, '.next/cache/fetch-cache'), { recursive: true, force: true }) // Always read fresh data.
  const { status } = spawnSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build'], { cwd: root, stdio: 'inherit' })
  const errors = await fs.readFile(errorsFile, 'utf8')
  if (errors) console.error(`Could not read the database, so this build can't be used:\n${errors}`)
  if (status === 0 && !errors) break
  if (attempt === 3) process.exit(status || 1)
  console.log(`Build failed, trying again (${attempt + 1} of 3)`)
}

await fs.rm(out, { recursive: true, force: true })
await fs.cp(path.join(root, 'public'), out, { recursive: true })
await fs.cp(path.join(root, '.next/static'), path.join(out, '_next/static'), { recursive: true })
await fs.rm(adminOut, { recursive: true, force: true })
await fs.cp(path.join(root, '.next/static'), path.join(adminOut, '_next/static'), { recursive: true })

// --- Pages ---
const walk = async (dir) =>
  (await fs.readdir(dir, { recursive: true, withFileTypes: true }))
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath, e.name))
const put = async (file, data, dir = out) => {
  await fs.mkdir(path.dirname(path.join(dir, file)), { recursive: true })
  await fs.writeFile(path.join(dir, file), data)
}
const texts = []
const adminScripts = {} // Page address -> hashes of the inline scripts it may run.
let pages = 0
for (const file of await walk(app)) {
  const name = path.relative(app, file).replaceAll('\\', '/')
  if (!/\.(html|rsc|body)$/.test(name)) continue
  const data = await fs.readFile(file, 'utf8')
  if (name.startsWith('admin')) {
    await put(name.endsWith('.rsc') ? `_rsc/${name}` : name, data, adminOut)
    if (name.endsWith('.html')) {
      adminScripts[`/${name.slice(0, -5)}`] = [...data.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
        .map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`)
    }
    continue
  }
  texts.push(data)
  if (name === '_not-found.html') await put('404.html', data)
  else if (name.startsWith('_not-found')) continue
  else if (name.endsWith('.html')) { await put(name, data); pages++ }
  else if (name.endsWith('.rsc')) await put(`_rsc/${name}`, data)
  else await put(name.replace(/\.body$/, ''), data)
}
for (const must of ['index.html', 'shop.html', 'community.html', '404.html', 'sitemap.xml', 'robots.txt']) {
  await fs.access(path.join(out, must)).catch(() => { throw new Error(`${must} was not built ahead`) })
}
for (const must of ['login', 'testimonials', 'products', 'products/new', 'products/edit', 'collections', 'promotions', 'promotions/new', 'promotions/edit']) {
  if (!adminScripts[`/admin/${must}`]) throw new Error(`Admin page ${must} was not built ahead`)
}

// An empty answer from the database is not an error, but a shop without products must never go live.
const products = (await fs.readdir(path.join(out, 'shop'))).filter((f) => f.endsWith('.html') && !/^(lips|eyes|face)\.html$/.test(f))
if (!products.length) throw new Error('No product pages were built')
// Lets the publish job check that the real site serves this build.
await put('build.txt', process.env.GITHUB_RUN_ID ?? 'local')

// --- Images: every size next/image can ask for ---
const loader = await build({
  entryPoints: [path.join(root, 'src/lib/staticImagePath.ts')], bundle: true, format: 'esm', write: false,
})
const { staticImagePath } = await import(`data:text/javascript;base64,${Buffer.from(loader.outputFiles[0].contents).toString('base64')}`)
const { default: config } = await import('../next.config.js')
const widths = [...config.images.imageSizes, ...config.images.deviceSizes].sort((a, b) => a - b)
const all = texts.join('\n')
const bucket = `${supabaseUrl}/storage/v1/object/public/product-images/`
const remote = new Set(all.match(new RegExp(`${bucket.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^"'\\\\<>&\\s]+`, 'g')) ?? [])
const local = (await walk(path.join(root, 'public')))
  .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
  .map((f) => `/${path.relative(path.join(root, 'public'), f).replaceAll('\\', '/')}`)
  .filter((f) => !f.startsWith('/images/hero/opt/')) // Already made in every size by scripts/build-hero.mjs.

await fs.mkdir(path.join(out, '_img'), { recursive: true })
const queue = [...local, ...remote]
const gone = new Set() // Listed in the database but deleted from storage: broken before this build too.
async function download(src) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(src, { signal: AbortSignal.timeout(30_000) }).catch(() => null)
    if (res?.ok) return Buffer.from(await res.arrayBuffer())
    if (res && [400, 404].includes(res.status) && (await res.text()).includes('not_found')) {
      console.warn(`Photo missing from storage, skipped: ${src}`)
      for (const w of widths) gone.add(staticImagePath(src, w))
      return null
    }
    if (attempt === 3) throw new Error(`Photo ${src}: ${res?.status ?? 'no answer'}`)
  }
}
// Making AVIFs is slow, so finished photos are kept and only new or changed ones are made again.
// Change SETTINGS whenever the sizes or quality below change.
const SETTINGS = `avif45e3-webp70-${widths.join()}`
const cache = path.join(root, '.next/cache/cloudflare-images')
await fs.mkdir(cache, { recursive: true })
let made = 0
// Node runs 4 image jobs at a time; let each use its share of the processor.
sharp.concurrency(Math.max(1, Math.floor((os.availableParallelism() - 1) / 4)))
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let src; (src = queue.shift()); ) {
    let input
    if (src.startsWith('/')) input = await fs.readFile(path.join(root, 'public', src))
    else {
      input = await download(src)
      if (!input) continue
    }
    const key = createHash('sha256').update(SETTINGS).update(input).digest('hex').slice(0, 32)
    const files = (w) => ['avif', 'webp'].map((ext) => [
      path.join(cache, `${key}-${w}.${ext}`), path.join(out, staticImagePath(src, w).replace(/avif$/, ext)),
    ])
    // The .done file is written last, so a photo interrupted halfway is made again.
    const done = path.join(cache, `${key}.done`)
    if (await fs.access(done).then(() => true, () => false)) {
      for (const w of widths) for (const [from, to] of files(w)) await fs.copyFile(from, to)
      continue
    }
    const opened = await sharp(input, { failOn: 'error' }).rotate()
      .resize({ width: widths.at(-1), withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true })
      .catch((e) => {
        if (src.startsWith('/')) throw new Error(`Photo ${src}: ${e.message}`)
        // One broken upload must not block every publish.
        console.warn(`Photo can't be opened, skipped: ${src}`)
        for (const w of widths) gone.add(staticImagePath(src, w))
      })
    if (!opened) continue
    made++
    const { data: pixels, info } = opened
    const full = info.width
    const raw = { width: info.width, height: info.height, channels: info.channels }
    let largest // Photos are never enlarged: sizes above the original share one version.
    for (const w of widths) {
      let img = largest
      if (w < full || !largest) {
        const sized = sharp(pixels, { raw }).resize({ width: w, withoutEnlargement: true })
        // AVIF 45 matches the live site's photos in size and closeness to the original.
        img = {
          avif: await sized.clone().avif({ quality: 45, effort: 3 }).toBuffer(),
          webp: await sized.clone().webp({ quality: 70 }).toBuffer(),
        }
      }
      if (w >= full) largest = img
      for (const [i, [kept, to]] of files(w).entries()) {
        const data = i === 0 ? img.avif : img.webp
        await fs.writeFile(kept, data)
        await fs.writeFile(to, data)
      }
    }
    await fs.writeFile(done, '')
  }
}))
const have = new Set(await fs.readdir(path.join(out, '_img')))
const missing = [...new Set(all.match(/\/_img\/[0-9a-f]{16}-\d+\.avif/g) ?? [])].filter((p) => !have.has(p.slice(6)) && !gone.has(p))
if (missing.length) throw new Error(`${missing.length} image files are missing, e.g. ${missing[0]}`)
if (all.includes('/_next/image?')) throw new Error('A page still uses the Next.js image server')

// --- Worker, headers, and which files skip the worker ---
const security = Object.fromEntries((await config.headers())[0].headers.map((h) => [h.key, h.value]))
await build({
  entryPoints: [path.join(root, 'cloudflare/worker.ts')], outfile: path.join(out, '_worker.js'),
  bundle: true, format: 'esm', target: 'es2022', minify: true,
  define: {
    SECURITY_HEADERS: JSON.stringify(security), SUPABASE_URL: JSON.stringify(supabaseUrl), ADMIN_ORIGIN: JSON.stringify(ADMIN_ORIGIN),
  },
})
await put('_routes.json', JSON.stringify({ version: 1, include: ['/*'], exclude: ['/_next/static/*', '/_img/*', '/images/*'] }))
await put('_headers', [
  '/_next/static/*', '  Cache-Control: public, max-age=31536000, immutable',
  '/_img/*', '  Cache-Control: public, max-age=86400, stale-while-revalidate=604800',
  '/_img/:file.avif', '  Content-Type: image/avif',
  '/images/*', '  Cache-Control: public, max-age=86400, stale-while-revalidate=604800',
  // Their names change with the photo, so they can be kept for a year. Without the "!" line both values would be sent.
  '/images/hero/opt/*', '  ! Cache-Control', '  Cache-Control: public, max-age=31536000, immutable',
  '/images/hero/opt/:file.avif', '  Content-Type: image/avif',
  '/*', ...Object.entries(security).map(([k, v]) => `  ${k}: ${v}`), '',
].join('\n'))

// --- Admin site ---
await build({
  entryPoints: [path.join(root, 'cloudflare/admin-worker.ts')], outfile: path.join(adminOut, '_worker.js'),
  bundle: true, format: 'esm', target: 'es2022', minify: true,
  define: {
    SECURITY_HEADERS: JSON.stringify(security), SUPABASE_URL: JSON.stringify(supabaseUrl),
    SUPABASE_ANON_KEY: JSON.stringify(anonKey), PAGE_SCRIPTS: JSON.stringify(adminScripts),
  },
})
const logo = 'images/logo/inoya-rouge-logo.png'
await put(logo, await fs.readFile(path.join(root, 'public', logo)), adminOut)
await put('404.html', '<!doctype html><title>Page not found</title><p>Page not found. <a href="/">Go to admin</a></p>', adminOut)
await put('_routes.json', JSON.stringify({ version: 1, include: ['/*'], exclude: ['/_next/static/*', '/images/*'] }), adminOut)
await put('_headers', [
  '/_next/static/*', '  Cache-Control: public, max-age=31536000, immutable',
  '/*', ...Object.entries(security).map(([k, v]) => `  ${k}: ${v}`), '  X-Robots-Tag: noindex', '',
].join('\n'), adminOut)

const files = await walk(out)
const adminFiles = await walk(adminOut)
const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
if (secret) for (const f of [...files, ...adminFiles]) if (/\.(js|html|rsc|json|txt|map)$|_headers$/.test(f) && (await fs.readFile(f, 'utf8')).includes(secret)) throw new Error(`Database key found in ${f}`)
console.log(`Done: ${pages} pages, ${local.length + remote.size} photos (${made} new), ${files.length} files in dist-cloudflare/, ${adminFiles.length} in dist-admin/`)
