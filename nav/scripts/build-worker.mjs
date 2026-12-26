/**
 * 把 nav 项目打成「单文件 Worker」。
 *
 * 产物：
 *   dist-worker/worker.js       未压缩，带外部 sourcemap，方便排错
 *   dist-worker/worker.js.map
 *   dist-worker/worker.min.js   压缩版，直接粘到 Cloudflare Dashboard 用
 *
 * 关键点：public/ 下所有静态资源（css/js/图片/图标）全部内联进 JS，
 * 由 Worker 自己在 fetch 里按路径返回，所以部署时不需要 [assets] 绑定，
 * 一个 worker.js 就是完整站点。
 */
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile, mkdir, rm, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')
const buildDir = path.join(root, '.build')
const outDir = path.join(root, 'dist-worker')

const TEXT_EXT = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.xml', 'application/xml; charset=utf-8']
])

const BIN_EXT = new Map([
  ['.webp', 'image/webp'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.ico', 'image/x-icon'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.ttf', 'font/ttf'],
  ['.otf', 'font/otf'],
  ['.avif', 'image/avif'],
  ['.mp4', 'video/mp4'],
  ['.pdf', 'application/pdf']
])

/** 递归列出 public 下所有文件 */
async function walk(dir, base = dir) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await walk(full, base)))
    else if (entry.isFile()) out.push(path.relative(base, full))
  }
  return out
}

function shortHash(buf) {
  return createHash('sha1').update(buf).digest('hex').slice(0, 16)
}

async function collectAssets() {
  const files = (await walk(publicDir)).sort()
  const map = {}
  const skipped = []

  for (const rel of files) {
    const relPosix = rel.split(path.sep).join('/')
    const urlPath = '/' + relPosix
    const ext = path.extname(relPosix).toLowerCase()
    const full = path.join(publicDir, rel)
    const buf = await readFile(full)
    const etag = '"' + shortHash(buf) + '"'

    if (TEXT_EXT.has(ext)) {
      map[urlPath] = { t: TEXT_EXT.get(ext), e: etag, b: buf.toString('utf8') }
    } else if (BIN_EXT.has(ext)) {
      map[urlPath] = { t: BIN_EXT.get(ext), e: etag, b64: buf.toString('base64') }
    } else {
      skipped.push(urlPath)
      // 未知类型按二进制兜底，别丢文件
      map[urlPath] = { t: 'application/octet-stream', e: etag, b64: buf.toString('base64') }
    }
  }
  return { map, skipped }
}

const ENTRY_SOURCE = `
import app from ${JSON.stringify(path.join(root, 'src', 'app.ts'))}
import { ASSETS } from './assets.generated.js'

const CACHE_IMMUTABLE = 'public, max-age=86400'
const CACHE_HTML = 'no-cache'

const binCache = new Map()

function toBody(a) {
  if (a.b !== undefined) return a.b
  let body = binCache.get(a)
  if (body) return body
  const raw = atob(a.b64)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  binCache.set(a, bytes)
  return bytes
}

function serveAsset(asset, request, url) {
  const headers = new Headers({
    'content-type': asset.t,
    etag: asset.e,
    'cache-control': asset.t.startsWith('text/html') ? CACHE_HTML : CACHE_IMMUTABLE,
    'x-content-type-options': 'nosniff'
  })

  const inm = request.headers.get('if-none-match')
  if (inm && inm.split(',').some((v) => v.trim() === asset.e)) {
    return new Response(null, { status: 304, headers })
  }

  if (request.method === 'HEAD') {
    headers.set('content-length', String(toBody(asset).byteLength ?? toBody(asset).length))
    return new Response(null, { status: 200, headers })
  }

  return new Response(toBody(asset), { status: 200, headers })
}

function resolveAsset(pathname) {
  if (ASSETS[pathname]) return ASSETS[pathname]
  // 目录式访问：/sites/ -> /sites/index.html，/x -> /x/index.html
  if (pathname.endsWith('/')) {
    const idx = pathname + 'index.html'
    if (ASSETS[idx]) return ASSETS[idx]
  } else {
    const idx = pathname + '/index.html'
    if (ASSETS[idx]) return ASSETS[idx]
  }
  return null
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    if (request.method === 'GET' || request.method === 'HEAD') {
      let pathname = url.pathname
      try { pathname = decodeURIComponent(pathname) } catch (e) {}
      const asset = resolveAsset(pathname)
      if (asset) return serveAsset(asset, request, url)
    }

    return app.fetch(request, env, ctx)
  }
}
`

async function main() {
  const t0 = Date.now()
  await rm(buildDir, { recursive: true, force: true })
  await mkdir(buildDir, { recursive: true })
  await mkdir(outDir, { recursive: true })

  const { map, skipped } = await collectAssets()
  const assetCount = Object.keys(map).length

  await writeFile(
    path.join(buildDir, 'assets.generated.js'),
    'export const ASSETS = ' + JSON.stringify(map) + '\n',
    'utf8'
  )
  const entryPath = path.join(buildDir, 'entry.js')
  await writeFile(entryPath, ENTRY_SOURCE, 'utf8')

  const common = {
    entryPoints: [entryPath],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: ['es2022'],
    mainFields: ['module', 'main'],
    conditions: ['worker', 'browser', 'import'],
    legalComments: 'none',
    logLevel: 'warning',
    absWorkingDir: root
  }

  // 1) 可读版 + 外部 sourcemap
  await build({
    ...common,
    outfile: path.join(outDir, 'worker.js'),
    sourcemap: true,
    minify: false,
    banner: {
      js: '/* my-nav · 单文件 Worker · build ' + new Date().toISOString() + ' */'
    }
  })

  // 2) 压缩版，给 Dashboard 直接粘贴
  await build({
    ...common,
    outfile: path.join(outDir, 'worker.min.js'),
    sourcemap: false,
    minify: true,
    banner: {
      js: '/* my-nav single-file worker */'
    }
  })

  // 3) 更新 README
  const size = async (f) => (await stat(path.join(outDir, f))).size
  const kb = (n) => (n / 1024).toFixed(1) + ' KB'
  await writeFile(
    path.join(outDir, 'README.md'),
    [
      '# my-nav · 单文件 Worker 产物',
      '',
      '构建时间：' + new Date().toISOString(),
      '',
      '| 文件 | 大小 | 用途 |',
      '| --- | --- | --- |',
      '| worker.js | ' + kb(await size('worker.js')) + ' | 可读版，配 worker.js.map 调试 |',
      '| worker.min.js | ' + kb(await size('worker.min.js')) + ' | 压缩版，直接粘贴到 Cloudflare Dashboard |',
      '',
      'public/ 下 ' + assetCount + ' 个静态资源已全部内联，**不需要 [assets] 绑定**。',
      '',
      '## 部署方式',
      '',
      '### A. Dashboard 在线编辑',
      '1. Cloudflare Dashboard → Workers & Pages → 创建 Worker',
      '2. Edit code → 全选删除 → 粘贴 worker.min.js 内容',
      '3. Deploy',
      '',
      '### B. wrangler 命令行（单文件模式）',
      '```bash',
      'npx wrangler deploy --config wrangler.standalone.toml',
      '```',
      '',
      '### C. 保留原 assets 模式',
      '```bash',
      'npx wrangler deploy',
      '```',
      ''
    ].join('\n'),
    'utf8'
  )

  if (skipped.length) {
    console.log('⚠ 未识别类型（按二进制内联）:', skipped.join(', '))
  }
  console.log('✓ 内联静态资源 ' + assetCount + ' 个')
  console.log('✓ dist-worker/worker.js      ' + kb(await size('worker.js')))
  console.log('✓ dist-worker/worker.min.js  ' + kb(await size('worker.min.js')))
  console.log('✓ 用时 ' + (Date.now() - t0) + 'ms')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
