# personal-nav

个人导航页（前端 + Cloudflare Workers 部署脚本）。

- `nav/` — 导航页前端（Vite）
- `nav/scripts/build-worker.mjs` — 构建单文件 Worker
- `nav/scripts/deploy-with-token.mjs` — 部署（token 只从环境变量或本地文件读取，不打印）
- `nav/scripts/smoke-test.mjs` — 部署后冒烟测试

MIT License
