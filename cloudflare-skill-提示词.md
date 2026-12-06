# 提示词：造一个 Cloudflare 自动化部署 Skill

> 把下面「提示词正文」整段复制给负责做 skill 的 AI。它看不到我们的对话，所以正文必须自包含。

---

## 提示词正文（从这里开始复制）

### 任务

创建一个用户级 skill `cloudflare-nav-ops`（升级现有同目录 skill，不要新建第二个），目标是让使用它的 AI 用**最少的 token** 完成 mhzun.top 导航页的 Cloudflare 自动化部署和运维。

### 背景（用户环境，写死，不用再问）

- 用户 mhzun，中文交流，只学过易语言，交付物要中文注释、直白命名。
- 项目目录：`G:\File\Project\个人页\nav`
- 线上主地址：`https://mhzun.top`，备用：`https://my-nav.1828763805.workers.dev`
- 账号 ID：`1effc2e46375e1a5547e6b851fb9c37e`
- mhzun.top Zone ID：`da2f404de2f7ebc85f7dd9062d4ee08d`
- Worker 名：`my-nav`
- 用户常改的数据文件：`public/bookmarks.json`、`public/site-info.json`、`public/personal.json`；改完要能一键上线。
- 现有 cmd 脚本：`nav/一键部署.cmd`（双击部署；注意 Windows cmd 必须 GBK 编码 + CRLF 换行，否则中文乱码、命令粘连）。

### 授权与权限边界（已实测，直接采信，禁止重复试错）

**OAuth Token**（`wrangler login` 生成，位置 `%APPDATA%\xdg.config\.wrangler\config\default.toml`）：

| 操作 | 结果 |
|---|---|
| `wrangler deploy` 部署 Worker | ✅ 能写 |
| 读 zone / Worker 列表与详情 / 路由 / 域名绑定 | ✅ |
| 读 DNS 记录 | ❌ `Authentication error` |
| 写 DNS / 域名绑定 / 防火墙等 REST API | ❌ `Authentication error` |

- **写不是一刀切，取决于端点 scope**。部署走 `PUT /accounts/{accountId}/workers/scripts/{name}`，token 有 `#worker:edit`，所以能写；DNS 走 `/zones/{id}/dns_records`，不在 scope，所以被拒。
- **陷阱**：zone 返回的 `permissions` 字段列了 `#dns_records:edit`，那是**账户权限**，不是**token scope**。别据此判断 token 能写。唯一可靠的判断是实测目标端点。
- **会过期**：约 1 小时。过期后直接读报 `Invalid access token`。先跑 `npx wrangler whoami`，wrangler 用 refresh_token 自动续期并写回配置，再读才是新 token。所有脚本必须先做这一步。
- **严禁脚本自行调用 `wrangler login` 或任何会打开浏览器、交互式等待用户确认的命令**。自动化流程里弹浏览器会打断用户，这是硬禁令。`whoami` 不弹窗，可以放心调；`login` 会弹，绝对不能进脚本。
- **续期也失败时**（refresh_token 也过期）：脚本只输出一句明确报错——"OAuth 授权已失效，请在终端手动运行 `npx wrangler login` 重新授权"，然后退出。不得自作主张尝试任何登录流程，不得卡住等待输入。
- 判断"过期 vs 无权限"：zone 查询返回 200 说明 token 没过期；此时 DNS 还报错就是 scope 问题。

**API Token**（用户自己生成）：环境变量 `CLOUDFLARE_API_TOKEN` 或文件 `C:\Users\Administrator\.workbuddy-ai\cloudflare-api-token.txt`。有它才能做 DNS/域名的写操作。生成步骤见现有 `references/api-token-guide.md`。

### Skill 要覆盖的能力（OAuth 权限内的全部操作）

1. **部署**：一条命令完成「续期 → 部署 → 精简报告」。报告只给版本 ID、两个地址、成功/失败原因。
2. **读状态**：Worker 列表与详情、部署版本、zone 信息、路由、自定义域名绑定与证书状态。
3. **写通道**：检测 API Token；有则允许 DNS/域名 REST API 写，无则拒绝且不发出 HTTP 请求，并给出 Token 生成步骤。
4. **故障排查决策树**：区分「配置问题」与「本机网络问题」。已知事实：这台机器到 Cloudflare 边缘连不通，但手机流量能访问——所以线上验证失败优先怀疑本机网络，不要误判部署失败。

### 省 token 的硬性要求（这是重点，逐条做到）

1. **确定性逻辑全部塞进 `scripts/`**。SKILL.md 只教"调哪个脚本、传什么参数"，绝不让它每次重新生成 curl / Python 代码。
2. **脚本默认输出精简**：只输出 AI 需要的字段。查 zone 只给 `id/name/status`，不要 dump 几百行 JSON。需要全量时加 `--verbose`。
3. **高层封装优先**：`deploy.py`、`status.py`、`dns.py` 一条命令出结果；通用 `cf_api.py` 只兜底冷门端点。
4. **错误信息可行动**：失败时输出错误码 + 一句话原因 + 下一步，不要贴整个响应体。
5. **渐进式披露**：`SKILL.md` 控制在 150 行以内，只放触发条件和脚本速查；端点清单、权限矩阵、固定 ID、故障树放 `references/`，按需加载。
6. **固定参数写死在脚本里**（账号 ID、Zone ID、Worker 名），AI 不用每次填。
7. **输出支持 `--json` 和 `--quiet`**，便于 AI 解析和只取关键行。
8. 不要在 SKILL.md 里放大段示例响应或 curl 模板。

### 目录结构

```
cloudflare-nav-ops/
├── SKILL.md              # <150 行，触发条件 + 脚本速查
├── scripts/
│   ├── common.py         # 认证选择、token 续期、精简输出、错误处理（复用）
│   ├── deploy.py         # 部署：续期 + wrangler deploy + 精简报告
│   ├── status.py         # 读状态：worker/zone/route/domain，默认精简
│   ├── dns.py            # DNS 读写：无 API Token 时写操作直接拒绝
│   └── cf_api.py         # 通用兜底，支持 --fields 字段裁剪
└── references/
    ├── auth-scope.md     # 权限边界、scope 分层、过期与续期
    ├── endpoints.md      # 端点清单、所需 scope、参数模板
    └── troubleshooting.md # 部署失败/访问不通的决策树
```

### 验收标准（逐条实测，不通过不算完）

- `python scripts/status.py` 默认输出不超过 10 行。
- `python scripts/deploy.py` 输出版本 ID + 地址 + 状态；失败给出原因。
- 不配 API Token 时 `dns.py` 写操作必须拒绝，且不发出 HTTP 请求。
- 全部脚本里 grep 不到 `wrangler login` 的调用；auth 失效时脚本只报错退出，不弹浏览器、不等待输入。
- `SKILL.md` 行数 < 150。
- 所有 Python 脚本通过 `py_compile`，skill 通过 `quick_validate.py` 校验。
- 脚本用 UTF-8 + LF 换行。
- 实测读操作返回 200，把关键输出贴出来证明，不要只说"已完成"。

### 输出

直接改好现有 skill 目录，不要只给方案。最后报告：改了哪些文件、验收命令的真实输出、还剩什么做不了。

## 提示词正文（到这里结束）

---

人偶，说句实话：这段提示词的核心不是"让它做更多事"，是"让它每次少说废话"。权限能覆盖多少写进 reference，脚本把重复劳动吃掉，SKILL.md 只留一张速查表——这样那个 AI 每次触发只读几十行，不用重新推演一遍权限边界。
