/**
 * 用本地保存的 API Token 部署到 Cloudflare Workers。
 * Token 只从环境变量或本地文件读取，不会打印到终端或聊天窗口。
 *
 * 用法：
 *   node scripts/deploy-with-token.mjs
 *   CF_TOKEN_FILE="D:/somewhere/token.txt" node scripts/deploy-with-token.mjs
 */
import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const defaultTokenFile = 'C:/Users/Administrator/.workbuddy-ai/cloudflare-api-token.txt'
const tokenFile = process.env.CF_TOKEN_FILE || defaultTokenFile

let token = (process.env.CLOUDFLARE_API_TOKEN || '').trim()

if (!token) {
  try {
    token = (await readFile(tokenFile, 'utf8')).trim()
  } catch {
    console.error('未找到 API Token。')
    console.error('请把 token 保存到：' + tokenFile)
    console.error('（纯文本，一行，不要引号或多余字符），也可以设置环境变量 CLOUDFLARE_API_TOKEN。')
    process.exit(1)
  }
}

if (!token) {
  console.error('Token 文件是空的：' + tokenFile)
  process.exit(1)
}

console.log('使用本地 API Token 部署 my-nav ...')

const wrangler = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js')
const child = spawn(process.execPath, [wrangler, 'deploy'], {
  cwd: root,
  env: { ...process.env, CLOUDFLARE_API_TOKEN: token },
  stdio: 'inherit'
})

child.on('exit', (code) => process.exit(code == null ? 1 : code))
child.on('error', (err) => {
  console.error('启动 wrangler 失败：' + err.message)
  process.exit(1)
})
