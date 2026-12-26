/**
 * 产物冒烟测试：把 dist-worker/worker.js 当 ESM 载入，直接调 fetch。
 */
import { copyFile, writeFile, mkdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tmp = path.join(root, '.build', 'test')
await rm(tmp, { recursive: true, force: true })
await mkdir(tmp, { recursive: true })
const target = process.argv[2] || 'worker.js'
await copyFile(path.join(root, 'dist-worker', target), path.join(tmp, 'worker.mjs'))
console.log('测试产物：dist-worker/' + target)

const mod = await import('file://' + path.join(tmp, 'worker.mjs').split(path.sep).join('/'))
const worker = mod.default

const env = {}
const ctx = { waitUntil() {}, passThroughOnException() {} }

async function hit(p, init) {
  const res = await worker.fetch(new Request('https://nav.test' + p, init), env, ctx)
  const ct = res.headers.get('content-type') || ''
  let extra = ''
  if (ct.includes('text/html')) {
    const html = await res.text()
    extra = ' len=' + html.length + (html.includes('我的网站') ? ' has-site-title' : ' !no-site-title')
  } else if (ct.includes('json')) {
    extra = ' ' + (await res.text()).slice(0, 40)
  } else {
    const buf = await res.arrayBuffer()
    extra = ' bytes=' + buf.byteLength
  }
  console.log(
    String(res.status).padEnd(4) + p.padEnd(22) + ct.padEnd(34) + (res.headers.get('etag') || '-') + extra
  )
  return res
}

console.log('--- 静态资源 ---')
await hit('/')
await hit('/folio.css')
await hit('/folio.js')
await hit('/bg.webp')
await hit('/sites/home.jpg')
await hit('/icons/github.png')
await hit('/bookmarks.json')

console.log('--- 304 / HEAD ---')
const css = await hit('/folio.css')
await hit('/folio.css', { headers: { 'if-none-match': css.headers.get('etag') } })
await hit('/bg.webp', { method: 'HEAD' })

console.log('--- 404 交给 Hono ---')
await hit('/not-exist-xyz')
