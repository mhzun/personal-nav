# my-nav · 单文件 Worker 产物

构建时间：2026-12-13T08:54:53.545Z

| 文件 | 大小 | 用途 |
| --- | --- | --- |
| worker.js | 278.6 KB | 可读版，配 worker.js.map 调试 |
| worker.min.js | 236.0 KB | 压缩版，直接粘贴到 Cloudflare Dashboard |

public/ 下 20 个静态资源已全部内联，**不需要 [assets] 绑定**。

## 部署方式

### A. Dashboard 在线编辑
1. Cloudflare Dashboard → Workers & Pages → 创建 Worker
2. Edit code → 全选删除 → 粘贴 worker.min.js 内容
3. Deploy

### B. wrangler 命令行（单文件模式）
```bash
npx wrangler deploy --config wrangler.standalone.toml
```

### C. 保留原 assets 模式
```bash
npx wrangler deploy
```
