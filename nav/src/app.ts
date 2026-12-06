import { Hono } from 'hono'
// 书签和页面文案各自单独放一个 JSON，这里导入并在服务端读进来渲染
// 以后改书签只动 bookmarks.json，改欢迎语/按钮文案只动 site-info.json
import bookmarksData from '../public/bookmarks.json'
import siteInfoData from '../public/site-info.json'
import personalData from '../public/personal.json'

type Site = { name: string; url: string; icon: string; desc: string }
const data = bookmarksData as { sites: Site[]; bookmarks: Site[] }
const info = siteInfoData as { pageTitle: string; welcomeHome: string; welcomeHomeEn: string; welcomeSearch: string; welcomeSearchEn: string; switchToSearch: string; switchToHome: string }
const personal = personalData as { title: string; lines: string[] }

// 没有本地图标的书签，用首字生成 SVG 图标，不依赖外网
function iconOf(s: Site): string {
  if (s.icon) return s.icon
  const ch = (s.name || '?').charAt(0)
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#64748b"/><text x="32" y="43" font-size="30" text-anchor="middle" fill="#ffffff" font-family="sans-serif">' + ch + '</text></svg>'
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}
function host(url: string): string { return url.replace(/^https?:\/\//, '').replace(/\/$/, '') }
function esc(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}
function card(s: Site): string {
  const icon = iconOf(s)
  return `<a class="nav-card" href="${esc(s.url)}" target="_blank" rel="noopener" style="--mark-url: url('${icon}')">
    <div class="nav-card-head">
      <img class="nav-card-icon" src="${icon}" alt="">
      <div class="nav-card-heading">
        <div class="nav-card-title">${esc(s.name)}</div>
        <div class="nav-card-tag">${esc(s.desc)}</div>
      </div>
    </div>
    <div class="nav-card-body"><div class="nav-card-url">${esc(host(s.url))}</div></div>
  </a>`
}

const siteCards = data.sites.map(card).join('')
const bookmarkCards = data.bookmarks.map(card).join('')
const searchData = JSON.stringify([...data.sites, ...data.bookmarks])
// 文案注入给脚本做模式切换用
const uiText = JSON.stringify({
  switchToSearch: info.switchToSearch,
  switchToHome: info.switchToHome,
  welcomeHome: info.welcomeHome,
  welcomeHomeEn: info.welcomeHomeEn,
  welcomeSearch: info.welcomeSearch,
  welcomeSearchEn: info.welcomeSearchEn
})

const app = new Hono()

app.get('/', (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="zh-CN" data-folio-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(info.pageTitle)}</title>
  <link rel="stylesheet" href="/folio.css">
  <style>
    /* 贴合壁纸的冷灰蓝强调色，换背景时由浏览器取色覆盖 */
    :root { --nav-accent: linear-gradient(135deg, #7c8a9c, #475569); --nav-accent-solid: #64748b; --nav-accent-text: #fff; }
    [data-folio-theme="dark"] { --nav-accent: linear-gradient(135deg, #94a3b8, #64748b); --nav-accent-solid: #94a3b8; }

    body.f-body { background: url('/bg.webp') center center / cover no-repeat fixed; }
    #customBg {
      position: fixed; inset: 0; z-index: -1;
      background-size: cover; background-position: center; background-repeat: no-repeat;
      display: none;
    }
    .f-app { background: transparent; }
    .f-app::before {
      content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 0;
      background: rgba(248, 250, 252, .55);
    }
    [data-folio-theme="dark"] .f-app::before { background: rgba(15, 20, 30, .62); }
    .f-main { position: relative; z-index: 1; padding: 56px 0 60px; overflow-y: auto; }

    /* 欢迎语：冷灰蓝，贴合壁纸 */
    .welcome {
      text-align: center; margin: 4px 4px 30px;
      font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
      font-size: clamp(26px, 5vw, 40px); font-weight: 700; letter-spacing: 1px; color: #475569;
    }
    .welcome small {
      display: block; margin-top: 10px; font-size: 14px; font-weight: 400;
      letter-spacing: 3px; color: #7c8a9c;
    }
    [data-folio-theme="dark"] .welcome { color: #cbd5e1; }
    [data-folio-theme="dark"] .welcome small { color: #94a3b8; }

    /* 模式切换按钮 */
    .mode-btn {
      display: block; margin: 0 auto 30px; padding: 9px 20px;
      border: 1px solid var(--f-border); border-radius: 11px;
      background: var(--f-surface); color: var(--f-text-2);
      font-size: 13px; font-family: inherit; cursor: pointer;
      box-shadow: var(--f-shadow-card);
      -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
      transition: transform .25s cubic-bezier(.4,0,.2,1), border-color .25s, color .25s, box-shadow .25s;
    }
    .mode-btn:hover { transform: translateY(-2px); border-color: var(--nav-accent-solid); color: var(--f-text); box-shadow: var(--f-shadow-hover); }
    .mode-btn:active { transform: scale(.96); }

    /* 模式：
       个人页（mode-home）：欢迎语 + 我的网站 + 中间内容 + 我的书签，无搜索框
       首页模式（mode-search）：欢迎语 + 搜索框 + 我的网站 + 我的书签，两个区块都在 */
    body.mode-home .searchbar { display: none; }
    body.mode-search .personal-zone { display: none; }
    body.mode-search .searchbar { margin-bottom: 16px; }
    /* 首页模式的返回按钮移进右下角悬浮组，页面中间不再显示 */
    body.mode-search .mode-btn { display: none; }

    /* 个人页中间内容区 */
    .personal-zone { margin: 6px 14px 30px; }
    .personal-zone .zone-title { font-size: 17px; font-weight: 600; color: var(--f-text); margin-bottom: 12px; }
    .personal-zone .zone-card {
      padding: 20px 22px;
      border: 1.5px solid var(--f-border); border-radius: 14px;
      background: var(--f-surface); box-shadow: var(--f-shadow-card);
      -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
    }
    .personal-zone .zone-card p { margin: 0 0 8px; font-size: 14px; line-height: 1.7; color: var(--f-text-2); }
    .personal-zone .zone-card p:last-child { margin-bottom: 0; }

    /* 搜索框 */
    /* 抬高层级：搜索框整块要盖在下面的网站栏之上，否则展开的下拉会被卡片挡住 */
    .searchbar { position: relative; z-index: 10; max-width: 680px; margin: 0 auto 34px; padding: 0 14px; }
    .search-row {
      display: flex; align-items: center; gap: 8px;
      padding: 8px 8px 8px 16px;
      border: 1.5px solid var(--f-border); border-radius: 16px;
      background: var(--f-surface); box-shadow: var(--f-shadow-card);
      -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
      transition: border-color .3s ease, box-shadow .3s ease, transform .3s cubic-bezier(.4,0,.2,1);
    }
    .search-row:hover { transform: translateY(-2px); box-shadow: var(--f-shadow-hover); }
    .search-row:focus-within {
      border-color: var(--nav-accent-solid);
      box-shadow: 0 0 0 4px var(--f-brand-ring), var(--f-shadow-hover);
      transform: translateY(-2px);
    }
    .search-icon {
      width: 20px; height: 20px; flex: 0 0 auto; color: var(--f-text-3);
      transition: color .3s ease, transform .3s ease;
    }
    .search-row:focus-within .search-icon { color: var(--nav-accent-solid); transform: scale(1.12); }
    .search-input {
      flex: 1 1 auto; min-width: 0; border: 0; outline: 0; background: transparent;
      color: var(--f-text); font-size: 14px; font-family: inherit;
    }
    .search-input::placeholder { color: var(--f-text-3); transition: color .3s; }
    .search-input:focus::placeholder { color: var(--f-text-2); }

    /* 自定义搜索引擎下拉 */
    .engine-picker { position: relative; flex: 0 0 auto; }
    .engine-trigger {
      display: flex; align-items: center; gap: 6px;
      min-width: 74px; justify-content: space-between;
      border: 1px solid var(--f-border); border-radius: 9px;
      background: var(--f-bg); color: var(--f-text-2);
      font-size: 13px; font-family: inherit; padding: 7px 9px;
      cursor: pointer; outline: 0;
      transition: transform .25s cubic-bezier(.4,0,.2,1), border-color .25s, color .25s, box-shadow .25s;
    }
    .engine-trigger:hover { transform: translateY(-2px); border-color: var(--nav-accent-solid); color: var(--f-text); box-shadow: 0 6px 14px -8px var(--nav-accent-solid); }
    .engine-arrow { width: 12px; height: 12px; transition: transform .28s cubic-bezier(.4,0,.2,1); }
    .engine-picker.open .engine-arrow { transform: rotate(180deg); }
    .engine-menu {
      position: absolute; right: 0; top: calc(100% + 10px);
      min-width: 122px; padding: 6px;
      border: 1px solid var(--f-border); border-radius: 13px;
      background: var(--f-surface-solid); box-shadow: var(--f-shadow-hover);
      opacity: 0; transform: translateY(-10px) scale(.95); transform-origin: top right; pointer-events: none;
      transition: opacity .22s ease, transform .28s cubic-bezier(.16,1,.3,1); z-index: 25;
    }
    .engine-picker.open .engine-menu { opacity: 1; transform: none; pointer-events: auto; }
    .engine-option {
      display: flex; align-items: center; gap: 9px;
      padding: 9px 10px; border-radius: 9px;
      font-size: 13px; color: var(--f-text); cursor: pointer;
      transition: background .2s, transform .2s;
      animation: engineIn .3s ease backwards;
    }
    .engine-option::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--f-text-3); flex: 0 0 auto; transition: background .2s, box-shadow .2s; }
    .engine-option:hover { background: var(--f-brand-tint); transform: translateX(3px); }
    .engine-option.selected { color: var(--nav-accent-solid); font-weight: 600; }
    .engine-option.selected::before { background: var(--nav-accent-solid); box-shadow: 0 0 0 3px var(--f-brand-ring); }
    @keyframes engineIn { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: none; } }

    .search-btn {
      flex: 0 0 auto; border: 0; border-radius: 11px; padding: 9px 18px;
      background: var(--nav-accent); color: var(--nav-accent-text);
      font-size: 13px; font-weight: 500; font-family: inherit; cursor: pointer;
      background-size: 200% 100%;
      transition: background-position .4s ease, transform .2s ease, box-shadow .3s ease, filter .3s ease;
    }
    .search-btn:hover { background-position: 100% 0; transform: translateY(-1px); filter: brightness(1.08); box-shadow: 0 6px 16px -6px var(--nav-accent-solid); }
    .search-btn:active { transform: scale(.96); }

    .suggest {
      display: none; position: absolute; left: 14px; right: 14px;
      top: calc(100% + 8px); z-index: 20;
      overflow: hidden; padding: 6px;
      border: 1px solid var(--f-border); border-radius: 14px;
      background: var(--f-surface-solid); box-shadow: var(--f-shadow-hover);
      opacity: 0; transform: translateY(-8px);
      transition: opacity .22s ease, transform .22s ease;
    }
    .suggest.show { opacity: 1; transform: translateY(0); }
    .sug-item {
      display: flex; align-items: center; gap: 10px;
      padding: 7px 10px; border-radius: 9px;
      color: var(--f-text); cursor: pointer;
      animation: sugIn .3s ease backwards; transition: background .2s;
    }
    @keyframes sugIn { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: none; } }
    .sug-item:hover, .sug-item.active { background: var(--f-brand-tint); }
    .sug-icon { width: 22px; height: 22px; object-fit: contain; flex: 0 0 auto; border-radius: 6px; }
    .sug-name { font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sug-desc { margin-left: auto; font-size: 12px; color: var(--f-text-3); flex: 0 0 auto; }
    .sug-badge { margin-left: auto; font-size: 11px; padding: 2px 7px; border-radius: 6px; background: var(--f-brand-tint); color: var(--nav-accent-solid); flex: 0 0 auto; }

    .section-title { font-size: 17px; font-weight: 600; margin: 4px 14px 12px; color: var(--f-text); }
    .f-list {
      display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
      align-content: start; height: auto; overflow: visible; gap: 16px; padding: 12px 14px 28px;
    }
    /* 书签：左右各留 40px，首尾卡片不贴边裁切，也不像整列占位那么空 */
    .bookmark-strip {
      display: grid; grid-auto-flow: column; grid-template-rows: repeat(2, auto);
      grid-auto-columns: clamp(180px, calc((100vw - 120px) / 4.6), 250px);
      gap: 14px; overflow-x: auto; overscroll-behavior-x: contain;
      padding: 12px 40px 14px; scrollbar-width: none; cursor: grab; user-select: none;
    }
    .bookmark-strip:active { cursor: grabbing; }
    .bookmark-strip::-webkit-scrollbar { display: none; }
    .bookmark-strip .nav-card { min-height: 92px; padding: 13px; }

    .nav-card {
      --mark-url: none; position: relative; overflow: hidden;
      display: flex; flex-direction: column; justify-content: center; gap: 12px;
      padding: 16px; min-height: 112px; text-decoration: none;
      border: 1.5px solid var(--f-border); border-radius: 14px; background: var(--f-surface);
      box-shadow: var(--f-shadow-card);
      -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
      transition: transform .3s cubic-bezier(.4,0,.2,1), box-shadow .3s cubic-bezier(.4,0,.2,1);
    }
    .nav-card:hover { transform: translateY(-4px) scale(1.02); box-shadow: var(--f-shadow-hover); }
    .nav-card::after {
      content: ""; position: absolute; bottom: -14px; right: -6px; width: 96px; height: 76px;
      background-image: var(--mark-url);
      background-repeat: no-repeat; background-position: center; background-size: contain;
      filter: blur(4px) saturate(1.2); opacity: .22; transform: rotate(10deg); border-radius: 12px;
      pointer-events: none; z-index: 1;
    }
    .nav-card-head, .nav-card-body { position: relative; z-index: 2; }
    .nav-card-head { display: flex; align-items: center; gap: 12px; }
    .nav-card-icon { width: 40px; height: 40px; object-fit: contain; flex: 0 0 auto; }
    .nav-card-title { font-size: 16px; font-weight: 600; color: var(--f-text); }
    .nav-card-tag { font-size: 12px; color: var(--f-text-3); margin-top: 2px; }
    .nav-card-url { font-size: 13px; color: var(--f-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    /* 右下角悬浮按钮：主题按钮固定在右下角，编辑按钮浮在它正上方 */
    .fab-group { position: fixed; right: 22px; bottom: 22px; z-index: 30; }
    .fab {
      display: flex; align-items: center; justify-content: center;
      width: 46px; height: 46px;
      border: 1px solid var(--f-border); border-radius: 14px;
      background: var(--f-surface); color: var(--f-text); font-size: 19px;
      box-shadow: var(--f-shadow-card);
      -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
      cursor: pointer;
      transition: transform .25s cubic-bezier(.4,0,.2,1), box-shadow .25s, background .25s;
    }
    .fab:hover { transform: translateY(-3px) scale(1.06) rotate(-6deg); box-shadow: var(--f-shadow-hover); }
    .fab:active { transform: scale(.94); }
    .fab-edit {
      position: absolute; right: 0; bottom: 56px;
      opacity: 0; transform: translateY(10px) scale(.9); pointer-events: none;
      transition: opacity .25s ease, transform .25s cubic-bezier(.4,0,.2,1), box-shadow .25s, background .25s;
    }
    .fab-edit.show { opacity: 1; transform: none; pointer-events: auto; }
    .fab-edit.show:hover { transform: translateY(-3px) scale(1.06) rotate(-6deg); box-shadow: var(--f-shadow-hover); }
    /* 返回个人主页按钮：只在首页模式生效，藏在主题按钮上方第二格 */
    .fab-home {
      position: absolute; right: 0; bottom: 110px;
      opacity: 0; transform: translateY(10px) scale(.9); pointer-events: none;
      transition: opacity .25s ease, transform .25s cubic-bezier(.4,0,.2,1), box-shadow .25s, background .25s;
    }
    body.mode-home .fab-home { display: none; }
    .fab-home.show { opacity: 1; transform: none; pointer-events: auto; }
    .fab-home.show:hover { transform: translateY(-3px) scale(1.06) rotate(-6deg); box-shadow: var(--f-shadow-hover); }

    /* 背景编辑弹窗 */
    .bg-modal {
      display: none; position: fixed; inset: 0; z-index: 50;
      align-items: center; justify-content: center;
      background: rgba(0,0,0,.35); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
    }
    .bg-modal.show { display: flex; animation: fadeIn .2s ease; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .bg-panel {
      width: min(420px, 90vw); padding: 24px; border-radius: 18px;
      background: var(--f-surface-solid); box-shadow: 0 24px 60px rgba(0,0,0,.25);
      animation: panelIn .3s cubic-bezier(.16,1,.3,1);
    }
    @keyframes panelIn { from { opacity: 0; transform: translateY(16px) scale(.97); } to { opacity: 1; transform: none; } }
    .bg-panel h3 { margin: 0 0 6px; font-size: 17px; color: var(--f-text); }
    .bg-panel p { margin: 0 0 18px; font-size: 12px; color: var(--f-text-3); line-height: 1.6; }
    .bg-actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .bg-btn {
      border: 0; border-radius: 10px; padding: 10px 16px;
      font-size: 13px; font-family: inherit; cursor: pointer; transition: transform .2s, filter .2s;
    }
    .bg-btn:hover { transform: translateY(-1px); filter: brightness(1.05); }
    .bg-btn.primary { background: var(--nav-accent); color: var(--nav-accent-text); }
    .bg-btn.ghost { background: var(--f-bg); color: var(--f-text-2); border: 1px solid var(--f-border); }
    .bg-close { float: right; border: 0; background: none; color: var(--f-text-3); font-size: 20px; cursor: pointer; line-height: 1; }
    .bg-close:hover { color: var(--f-text); }

    @media (max-width: 1200px) {
      .f-list { grid-template-columns: repeat(2, 1fr); }
      .bookmark-strip { grid-auto-columns: clamp(180px, 34vw, 260px); }
    }
    @media (max-width: 768px) {
      .f-list { grid-template-columns: repeat(2, 1fr); }
      .bookmark-strip { grid-auto-columns: clamp(170px, 44vw, 240px); }
    }
    @media (max-width: 600px) {
      .f-main { padding: 36px 0 48px; }
      .f-list { gap: 12px; padding: 12px 10px 24px; }
      .bookmark-strip { gap: 10px; padding: 12px 20px 14px; grid-template-rows: repeat(2, auto); grid-auto-columns: 68vw; }
      .nav-card { min-height: 88px; padding: 13px; }
      .searchbar { padding: 0 10px; }
      .search-btn { padding: 9px 13px; }
      .fab-group { right: 14px; bottom: 14px; }
    }
  </style>
</head>
<body class="f-body mode-home">
  <div id="customBg"></div>
  <div class="f-app">
    <main class="f-main">
      <div class="welcome" id="welcome"><span id="welcomeText">${esc(info.welcomeHome)}</span><small id="welcomeEn">${esc(info.welcomeHomeEn)}</small></div>

      <div class="searchbar">
        <div class="search-row">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>
          <input class="search-input" id="searchInput" type="text" placeholder="搜索些什么…" autocomplete="off">
          <div class="engine-picker" id="enginePicker">
            <button type="button" class="engine-trigger" id="engineTrigger">
              <span id="engineLabel">百度</span>
              <svg class="engine-arrow" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4.5 6 8.5 10 4.5"/></svg>
            </button>
            <div class="engine-menu" id="engineMenu">
              <div class="engine-option" data-val="baidu" style="animation-delay:30ms">百度</div>
              <div class="engine-option" data-val="google" style="animation-delay:60ms">Google</div>
              <div class="engine-option" data-val="bing" style="animation-delay:90ms">Bing</div>
              <div class="engine-option" data-val="sogou" style="animation-delay:120ms">搜狗</div>
            </div>
          </div>
          <button class="search-btn" id="searchBtn">搜索</button>
        </div>
        <div class="suggest" id="suggest"></div>
      </div>

      <button class="mode-btn" id="modeBtn">${esc(info.switchToSearch)}</button>

      <div class="section-title">🌐 我的网站</div>
      <div class="f-list">${siteCards}</div>

      <div class="personal-zone">
        <div class="zone-title">${esc(personal.title)}</div>
        <div class="zone-card">${personal.lines.map((line) => `<p>${esc(line)}</p>`).join('')}</div>
      </div>

      <div class="section-title">🔖 我的书签</div>
      <div class="bookmark-strip" id="bookmarkStrip">${bookmarkCards}</div>
    </main>
  </div>

  <div class="fab-group">
    <button class="fab fab-home" id="homeBtn" title="返回个人主页">🏠</button>
    <button class="fab fab-edit" id="editBgBtn" title="自定义背景">🎨</button>
    <button class="fab" id="themeBtn" title="切换主题">🌙</button>
  </div>

  <div class="bg-modal" id="bgModal">
    <div class="bg-panel">
      <button class="bg-close" id="bgClose" title="关闭">×</button>
      <h3>自定义背景</h3>
      <p>图片只保存在当前浏览器本地，不会上传到服务器。清除浏览器数据会一并删除。</p>
      <div class="bg-actions">
        <button class="bg-btn primary" id="pickBgBtn">选择图片</button>
        <button class="bg-btn ghost" id="resetBgBtn">恢复默认</button>
      </div>
      <input type="file" id="bgFile" accept="image/*" hidden>
    </div>
  </div>

  <script src="/folio.js"></script>
  <script>
    Folio.theme.init();
    var themeBtn = document.getElementById('themeBtn');
    function syncTheme() {
      var dark = Folio.theme.get() === 'dark';
      themeBtn.textContent = dark ? '☀️' : '🌙';
      themeBtn.title = dark ? '切换到浅色' : '切换到深色';
    }
    themeBtn.addEventListener('click', function () {
      Folio.theme.set(Folio.theme.get() === 'dark' ? 'light' : 'dark');
      syncTheme();
    });
    syncTheme();

    /* 右下角：鼠标在主题按钮或编辑按钮上就露出编辑按钮，两个都离开才收起 */
    var editBtn = document.getElementById('editBgBtn');
    var homeBtn = document.getElementById('homeBtn');
    var fabTimer = null;
    function showEdit() {
      clearTimeout(fabTimer);
      editBtn.classList.add('show');
      homeBtn.classList.add('show');
    }
    function hideEditLater() {
      clearTimeout(fabTimer);
      fabTimer = setTimeout(function () {
        if (!editBtn.matches(':hover') && !homeBtn.matches(':hover') && !themeBtn.matches(':hover')) {
          editBtn.classList.remove('show');
          homeBtn.classList.remove('show');
        }
      }, 180);
    }
    themeBtn.addEventListener('mouseenter', showEdit);
    themeBtn.addEventListener('mouseleave', hideEditLater);
    editBtn.addEventListener('mouseenter', showEdit);
    editBtn.addEventListener('mouseleave', hideEditLater);
    homeBtn.addEventListener('mouseenter', showEdit);
    homeBtn.addEventListener('mouseleave', hideEditLater);

    /* ===== 背景：本地缓存 + 从图片取主题色给搜索按钮用 ===== */
    var BG_KEY = 'mhzun_nav_bg';
    var customBg = document.getElementById('customBg');
    var rootStyle = document.documentElement.style;
    var DEFAULT_BG = '/bg.webp';

    function accentFromImage(src) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas');
          c.width = 12; c.height = 12;
          var ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, 12, 12);
          var d = ctx.getImageData(0, 0, 12, 12).data;
          var r = 0, g = 0, b = 0, n = 0;
          for (var i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
          r = r / n; g = g / n; b = b / n;
          var lum = 0.299 * r + 0.587 * g + 0.114 * b;
          function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }
          if (lum > 128) { var k = 128 / Math.max(lum, 1); r *= k; g *= k; b *= k; }
          var solid = 'rgb(' + clamp(r) + ',' + clamp(g) + ',' + clamp(b) + ')';
          var light = 'rgb(' + clamp(r + 34) + ',' + clamp(g + 34) + ',' + clamp(b + 34) + ')';
          rootStyle.setProperty('--nav-accent', 'linear-gradient(135deg,' + light + ',' + solid + ')');
          rootStyle.setProperty('--nav-accent-solid', solid);
          rootStyle.setProperty('--nav-accent-text', '#fff');
        } catch (e) {}
      };
      img.src = src;
    }
    function resetAccent() {
      rootStyle.removeProperty('--nav-accent');
      rootStyle.removeProperty('--nav-accent-solid');
      rootStyle.removeProperty('--nav-accent-text');
      accentFromImage(DEFAULT_BG);
    }
    resetAccent();

    function applyBg(dataUrl) {
      if (dataUrl) {
        customBg.style.backgroundImage = 'url("' + dataUrl + '")';
        customBg.style.display = 'block';
      } else {
        customBg.style.backgroundImage = '';
        customBg.style.display = 'none';
      }
    }
    try {
      var savedBg = localStorage.getItem(BG_KEY);
      if (savedBg) { applyBg(savedBg); accentFromImage(savedBg); }
    } catch (e) {}

    var bgModal = document.getElementById('bgModal');
    editBtn.addEventListener('click', function () { bgModal.classList.add('show'); });
    document.getElementById('bgClose').addEventListener('click', function () { bgModal.classList.remove('show'); });
    bgModal.addEventListener('click', function (e) { if (e.target === bgModal) bgModal.classList.remove('show'); });
    document.getElementById('pickBgBtn').addEventListener('click', function () { document.getElementById('bgFile').click(); });
    document.getElementById('bgFile').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
          var maxW = 1600;
          var scale = Math.min(1, maxW / img.width);
          var canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          var dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          try { localStorage.setItem(BG_KEY, dataUrl); } catch (err) {}
          applyBg(dataUrl);
          accentFromImage(dataUrl);
          bgModal.classList.remove('show');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });
    document.getElementById('resetBgBtn').addEventListener('click', function () {
      try { localStorage.removeItem(BG_KEY); } catch (e) {}
      applyBg(null);
      resetAccent();
      bgModal.classList.remove('show');
    });

    /* ===== 模式切换：个人主页 <-> 搜索首页，记住选择 ===== */
    var UI_TEXT = ${uiText};
    var MODE_KEY = 'mhzun_nav_mode';
    var modeBtn = document.getElementById('modeBtn');
    var welcomeText = document.getElementById('welcomeText');
    var welcomeEn = document.getElementById('welcomeEn');
    function applyMode(mode) {
      var searchMode = mode === 'search';
      document.body.classList.toggle('mode-search', searchMode);
      document.body.classList.toggle('mode-home', !searchMode);
      modeBtn.textContent = searchMode ? UI_TEXT.switchToHome : UI_TEXT.switchToSearch;
      /* 欢迎语跟着模式走：个人页用主页语，首页模式用搜索语 */
      welcomeText.textContent = searchMode ? UI_TEXT.welcomeSearch : UI_TEXT.welcomeHome;
      welcomeEn.textContent = searchMode ? UI_TEXT.welcomeSearchEn : UI_TEXT.welcomeHomeEn;
      /* 浏览器标签标题也跟着模式走 */
      document.title = searchMode ? UI_TEXT.welcomeSearch : UI_TEXT.welcomeHome;
    }
    var savedMode = 'home';
    try { var m = localStorage.getItem(MODE_KEY); if (m === 'search' || m === 'home') savedMode = m; } catch (e) {}
    applyMode(savedMode);
    /* 进首页模式：个人页那个按钮仍可点；返回个人主页：右下角 🏠 */
    function goMode(next) {
      try { localStorage.setItem(MODE_KEY, next); } catch (e) {}
      applyMode(next);
      if (next === 'search') document.getElementById('searchInput').focus();
    }
    modeBtn.addEventListener('click', function () {
      if (!document.body.classList.contains('mode-search')) goMode('search');
    });
    homeBtn.addEventListener('click', function () { goMode('home'); });

    /* ===== 书签数据：服务端从 bookmarks.json 读好后注入，本地直接联想 ===== */
    var DATA = ${searchData};
    var ENGINES = {
      baidu: { name: '百度', url: 'https://www.baidu.com/s?wd=' },
      google: { name: 'Google', url: 'https://www.google.com/search?q=' },
      bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
      sogou: { name: '搜狗', url: 'https://www.sogou.com/web?query=' }
    };

    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function host(url) { return url.replace(/^https?:\\/\\//, '').replace(/\\/$/, ''); }

    var ICON_HISTORY = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>');
    var ICON_SEARCH = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>');
    var ICON_CLEAR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>');

    /* 搜索引擎选择：刷新后保留 */
    var ENGINE_KEY = 'mhzun_nav_engine';
    var currentEngine = 'baidu';
    var enginePicker = document.getElementById('enginePicker');
    var engineTrigger = document.getElementById('engineTrigger');
    var engineMenu = document.getElementById('engineMenu');
    var engineLabel = document.getElementById('engineLabel');
    function selectEngine(val) {
      currentEngine = val;
      engineLabel.textContent = ENGINES[val].name;
      var opts = engineMenu.querySelectorAll('.engine-option');
      for (var i = 0; i < opts.length; i++) opts[i].classList.toggle('selected', opts[i].getAttribute('data-val') === val);
      enginePicker.classList.remove('open');
      try { localStorage.setItem(ENGINE_KEY, val); } catch (e) {}
      if (document.getElementById('searchInput').value.trim()) renderSuggest();
    }
    try {
      var savedEngine = localStorage.getItem(ENGINE_KEY);
      if (savedEngine && ENGINES[savedEngine]) currentEngine = savedEngine;
    } catch (e) {}
    selectEngine(currentEngine);
    engineTrigger.addEventListener('click', function (e) {
      e.stopPropagation();
      enginePicker.classList.toggle('open');
    });
    engineMenu.addEventListener('click', function (e) {
      var opt = e.target.closest('.engine-option');
      if (opt) selectEngine(opt.getAttribute('data-val'));
    });
    document.addEventListener('click', function (e) {
      if (!enginePicker.contains(e.target)) enginePicker.classList.remove('open');
    });

    /* 搜索历史：最多十条，可清空 */
    var HISTORY_KEY = 'mhzun_nav_history';
    function getHistory() {
      try { var h = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); return h && h.length ? h.slice(0, 10) : []; } catch (e) { return []; }
    }
    function addHistory(word) {
      word = (word || '').trim();
      if (!word) return;
      var h = getHistory().filter(function (x) { return x !== word; });
      h.unshift(word);
      if (h.length > 10) h = h.slice(0, 10);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(h)); } catch (e) {}
    }
    function clearHistory() {
      try { localStorage.removeItem(HISTORY_KEY); } catch (e) {}
      showHistoryOrBlank();
    }

    var input = document.getElementById('searchInput');
    var sug = document.getElementById('suggest');
    var searchBtn = document.getElementById('searchBtn');
    var active = -1;
    var sugSeq = 0;

    function doSearch(word) {
      var q = (word || input.value).trim();
      if (!q) return;
      addHistory(q);
      window.open(ENGINES[currentEngine].url + encodeURIComponent(q), '_blank');
      hideSuggest();
    }
    function hideSuggest() {
      sug.classList.remove('show');
      setTimeout(function () { if (!sug.classList.contains('show')) sug.style.display = 'none'; }, 220);
    }

    /* 联网候选：浏览器直连百度建议接口(JSONP)，不经过自己的服务器 */
    function webSuggest(q, done) {
      var cb = '__navSug' + (++sugSeq);
      var s = document.createElement('script');
      var settled = false;
      var timer = setTimeout(function () { finish([]); }, 1500);
      function finish(list) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (s.parentNode) s.parentNode.removeChild(s);
        done(list || []);
      }
      window[cb] = function (data) { finish(data && data.s ? data.s : []); };
      s.onerror = function () { finish([]); };
      s.src = 'https://suggestion.baidu.com/su?wd=' + encodeURIComponent(q) + '&cb=' + cb;
      document.head.appendChild(s);
    }

    function buildItems(q) {
      var low = q.toLowerCase();
      var bookHits = DATA.filter(function (x) {
        return (x.name + ' ' + x.desc + ' ' + x.url).toLowerCase().indexOf(low) >= 0;
      }).slice(0, 4).map(function (x) {
        return { kind: 'book', name: x.name, desc: host(x.url), icon: x.icon, target: x.url };
      });
      webSuggest(q, function (webHits) {
        webHits = (webHits || []).slice(0, 6).filter(function (w) { return w && w.trim(); });
        var items;
        if (webHits.length) {
          items = bookHits.concat(webHits.map(function (w) {
            return { kind: 'web', name: w, icon: ICON_SEARCH, badge: '搜索', target: w };
          }));
        } else {
          items = DATA.filter(function (x) {
            return (x.name + ' ' + x.desc + ' ' + x.url).toLowerCase().indexOf(low) >= 0;
          }).slice(0, 10).map(function (x) {
            return { kind: 'book', name: x.name, desc: host(x.url), icon: x.icon, target: x.url };
          });
        }
        if (!items.length) {
          items = [{ kind: 'web', name: '使用' + ENGINES[currentEngine].name + '搜索「' + q + '」', icon: ICON_SEARCH, badge: '搜索', target: q }];
        }
        paintSuggest(items);
      });
    }

    function paintSuggest(items) {
      active = -1;
      var html = '';
      items.forEach(function (x, i) {
        var right = x.badge
          ? '<span class="sug-badge">' + x.badge + '</span>'
          : '<span class="sug-desc">' + esc(x.desc || '') + '</span>';
        html += '<div class="sug-item" data-i="' + i + '" style="animation-delay:' + (i * 25) + 'ms" data-kind="' + x.kind + '" data-target="' + esc(x.target) + '">' +
          '<img class="sug-icon" src="' + x.icon + '" alt=""><span class="sug-name">' + esc(x.name) + '</span>' + right + '</div>';
      });
      sug.innerHTML = html;
      sug.style.display = 'block';
      requestAnimationFrame(function () { sug.classList.add('show'); });
      var rows = sug.querySelectorAll('.sug-item');
      for (var i = 0; i < rows.length; i++) {
        rows[i].addEventListener('click', function () {
          var kind = this.getAttribute('data-kind');
          var target = this.getAttribute('data-target');
          if (kind === 'clear') { clearHistory(); return; }
          if (kind === 'book') window.open(target, '_blank');
          else doSearch(target);
          hideSuggest();
        });
      }
    }

    function renderSuggest() {
      var q = input.value.trim();
      if (!q) { showHistoryOrBlank(); return; }
      buildItems(q);
    }

    /* 点输入框先给历史（最多十条 + 清空项），没历史就给常用书签 */
    function showHistoryOrBlank() {
      var h = getHistory();
      var items;
      if (h.length) {
        items = h.map(function (w) {
          return { kind: 'web', name: w, icon: ICON_HISTORY, badge: '历史', target: w };
        });
        items.push({ kind: 'clear', name: '清空搜索历史', icon: ICON_CLEAR, badge: '', target: '' });
      } else {
        items = DATA.slice(0, 10).map(function (x) {
          return { kind: 'book', name: x.name, desc: host(x.url), icon: x.icon, target: x.url };
        });
      }
      paintSuggest(items);
    }

    input.addEventListener('focus', function () { renderSuggest(); });
    input.addEventListener('input', renderSuggest);
    input.addEventListener('keydown', function (e) {
      var items = sug.querySelectorAll('.sug-item');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!items.length) return;
        e.preventDefault();
        active = e.key === 'ArrowDown' ? (active + 1) % items.length : (active - 1 + items.length) % items.length;
        for (var i = 0; i < items.length; i++) items[i].classList.toggle('active', i === active);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (active >= 0 && items[active]) items[active].click();
        else doSearch();
      } else if (e.key === 'Escape') {
        hideSuggest();
      }
    });
    searchBtn.addEventListener('click', function () { doSearch(); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.searchbar')) hideSuggest();
    });

    /* ===== 书签横向：滚轮一次翻一列，松手对齐到列，不来回跳 ===== */
    var strip = document.getElementById('bookmarkStrip');
    function colStep() {
      var card = strip.querySelector('.nav-card');
      if (!card) return 220;
      var gap = parseFloat(getComputedStyle(strip).columnGap) || 14;
      return card.getBoundingClientRect().width + gap;
    }
    function limit(v) { return Math.max(0, Math.min(v, strip.scrollWidth - strip.clientWidth)); }
    var wheelLock = false;
    strip.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      if (wheelLock) return;
      wheelLock = true;
      setTimeout(function () { wheelLock = false; }, 300);
      var step = colStep();
      var dir = e.deltaY > 0 ? 1 : -1;
      var cur = Math.round(strip.scrollLeft / step);
      strip.scrollTo({ left: limit((cur + dir) * step), behavior: 'smooth' });
    }, { passive: false });
    strip.addEventListener('dragstart', function (e) { e.preventDefault(); });
    var dragging = false, moved = false, startX = 0, startScroll = 0;
    strip.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; moved = false;
      startX = e.clientX; startScroll = strip.scrollLeft;
      try { strip.setPointerCapture(e.pointerId); } catch (err) {}
    });
    strip.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      strip.scrollLeft = startScroll - dx;
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      try { strip.releasePointerCapture(e.pointerId); } catch (err) {}
      var step = colStep();
      strip.scrollTo({ left: limit(Math.round(strip.scrollLeft / step) * step), behavior: 'smooth' });
    }
    strip.addEventListener('pointerup', endDrag);
    strip.addEventListener('pointercancel', endDrag);
    strip.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
  </script>
</body>
</html>`)
})

export default app
