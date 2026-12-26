import { Hono } from 'hono'
// 书签、文案、个人介绍各自放一个 JSON：改内容不用碰代码
import bookmarksData from '../public/bookmarks.json'
import siteInfoData from '../public/site-info.json'
import personalData from '../public/personal.json'

type Site = { name: string; url: string; icon: string; desc: string }
type SiteInfo = {
  pageTitle: string
  welcomeHome: string
  welcomeHomeEn: string
  welcomeSearch: string
  welcomeSearchEn: string
  switchToSearch: string
  switchToHome: string
  heroName?: string
  eyebrow?: string
  tagline?: string
  navLabel?: string
  searchLabel?: string
}
type Personal = { title: string; lines: string[]; badge?: string }

const data = bookmarksData as { sites: Site[]; bookmarks: Site[] }
const info = siteInfoData as SiteInfo
const personal = personalData as Personal

const heroName = info.heroName || 'Mohuanzun'
const eyebrow = info.eyebrow || 'PERSONAL SPACE'
const tagline = info.tagline || '常用站点、书签与搜索入口，都放在这一个页面里。'
const navLabel = info.navLabel || '个人主页'
const searchLabel = info.searchLabel || '搜索首页'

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
// 注入 <script type="application/json"> 前必须转义，避免内容里的 </script> 提前闭合标签
function jsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

const ARROW = '<svg class="nav-card-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>'
const ICON_HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/></svg>'
const ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>'
const ICON_PALETTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h6a3 3 0 0 0 3-3A6 6 0 0 0 12 3z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="15" cy="7.5" r="1"/></svg>'
const ICON_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m6-7-7 7 7 7"/></svg>'
const ICON_CHEVRON_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>'
const ICON_CHEVRON_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>'
const FAVICON = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#9fb0c4"/><stop offset="1" stop-color="#4c5f78"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><path d="M18 20h28v6H18zm0 12h20v6H18zm0 12h24v6H18z" fill="#fff" opacity=".92"/></svg>'
)

function card(s: Site): string {
  const icon = iconOf(s)
  return `<a class="nav-card" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" style="--mark-url: url('${icon}')">
    <div class="nav-card-head">
      <img class="nav-card-icon" src="${icon}" alt="" loading="lazy">
      <div>
        <div class="nav-card-title">${esc(s.name)}</div>
        <div class="nav-card-desc">${esc(s.desc)}</div>
      </div>
    </div>
    <div class="nav-card-foot">
      <span class="nav-card-url">${esc(host(s.url))}</span>
      ${ARROW}
    </div>
  </a>`
}

const siteCards = data.sites.map(card).join('')
const bookmarkCards = data.bookmarks.map(card).join('')
const personalLines = personal.lines.map((line) => `<p class="profile-line">${esc(line)}</p>`).join('')

// 交给前端脚本的数据：书签搜索、模式文案、个人介绍
const clientData = jsonForScript({
  ui: {
    pageTitle: info.pageTitle,
    welcomeHome: info.welcomeHome,
    welcomeHomeEn: info.welcomeHomeEn,
    welcomeSearch: info.welcomeSearch,
    welcomeSearchEn: info.welcomeSearchEn,
    switchToSearch: info.switchToSearch,
    switchToHome: info.switchToHome,
    heroName, eyebrow, tagline, navLabel, searchLabel
  },
  personal: { title: personal.title, lines: personal.lines, badge: personal.badge || '' },
  sites: data.sites,
  bookmarks: data.bookmarks
})

const app = new Hono()

app.get('/', (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="zh-CN" data-folio-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${esc(tagline)}">
  <meta name="theme-color" content="#64748b">
  <title>${esc(info.pageTitle)}</title>
  <link rel="icon" type="image/svg+xml" href="${FAVICON}">
  <link rel="preload" as="image" href="/bg.webp">
  <link rel="stylesheet" href="/folio.css">
  <link rel="stylesheet" href="/nav.css">
</head>
<body class="f-body nav-page mode-home">
  <div id="customBg"></div>

  <div class="f-app">
    <main class="f-main">
      <div class="nav-shell">

        <header class="hero">
          <div class="hero-main">
            <span class="eyebrow">${esc(eyebrow)}</span>
            <h1 class="greeting"><span id="greetingPrefix">你好</span>，<span class="accent">欢迎来访</span></h1>
            <p class="tagline">${esc(tagline)}</p>
            <div class="hero-meta">
              <span id="today"></span>
              <span class="dot"></span>
              <span id="clock">--:--:--</span>
            </div>
          </div>
          <div class="glance" aria-label="站点概览">
            <div class="glance-item"><div class="glance-num">${data.sites.length}</div><div class="glance-label">常用站点</div></div>
            <div class="glance-item"><div class="glance-num">${data.bookmarks.length}</div><div class="glance-label">收藏书签</div></div>
          </div>
        </header>

        <nav class="modebar" aria-label="页面模式">
          <div class="segmented" role="tablist">
            <button type="button" id="tabHome" role="tab" aria-selected="true" title="${esc(info.switchToHome)}">${ICON_HOME}<span>${esc(navLabel)}</span></button>
            <button type="button" id="tabSearch" role="tab" aria-selected="false" title="${esc(info.switchToSearch)}">${ICON_SEARCH}<span>${esc(searchLabel)}</span></button>
          </div>
        </nav>

        <section class="searchbar" aria-label="网页搜索">
          <div class="search-row">
            <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>
            <input class="search-input" id="searchInput" type="search" placeholder="${esc(info.welcomeSearch)}" autocomplete="off" aria-label="搜索关键词">
            <span class="search-hint">/</span>
            <div class="engine-picker" id="enginePicker">
              <button type="button" class="engine-trigger" id="engineTrigger" aria-label="选择搜索引擎">
                <span id="engineLabel">百度</span>
                <svg class="engine-arrow" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4.5 6 8.5 10 4.5"/></svg>
              </button>
              <div class="engine-menu" id="engineMenu" role="listbox">
                <div class="engine-option" data-val="baidu" role="option">百度</div>
                <div class="engine-option" data-val="google" role="option">Google</div>
                <div class="engine-option" data-val="bing" role="option">Bing</div>
                <div class="engine-option" data-val="sogou" role="option">搜狗</div>
              </div>
            </div>
            <button class="search-btn" id="searchBtn" type="button">搜索</button>
          </div>
          <div class="suggest" id="suggest" role="listbox"></div>
        </section>

        <section class="section" aria-labelledby="sitesTitle">
          <div class="section-head">
            <div>
              <div class="section-kicker">MY SITES</div>
              <h2 class="section-title" id="sitesTitle">我的网站</h2>
            </div>
            <span class="section-count">${data.sites.length} 个站点</span>
          </div>
          <div class="sites-grid">${siteCards}</div>
        </section>

        <section class="section profile-zone" aria-labelledby="profileHeading">
          <div class="section-head">
            <div>
              <div class="section-kicker">ABOUT ME</div>
              <h2 class="section-title" id="profileHeading">${esc(personal.title)}</h2>
            </div>
          </div>
          <div class="profile-card">
            <div class="profile-avatar" id="profileAvatar">${esc(heroName.charAt(0).toUpperCase())}</div>
            <div class="profile-body">
              <div class="profile-title" id="profileTitle">${esc(personal.title)}</div>
              ${personalLines}
              ${personal.badge ? `<span class="profile-tag">${esc(personal.badge)}</span>` : ''}
            </div>
          </div>
        </section>

        <section class="section" aria-labelledby="bookmarksTitle">
          <div class="section-head">
            <div>
              <div class="section-kicker">BOOKMARKS</div>
              <h2 class="section-title" id="bookmarksTitle">我的书签</h2>
            </div>
            <span class="section-count">${data.bookmarks.length} 个书签 · 滚轮或拖动浏览</span>
            <div class="strip-actions">
              <button type="button" class="strip-btn" id="stripPrev" aria-label="向左浏览书签">${ICON_CHEVRON_L}</button>
              <button type="button" class="strip-btn" id="stripNext" aria-label="向右浏览书签">${ICON_CHEVRON_R}</button>
            </div>
          </div>
          <div class="bookmark-strip" id="bookmarkStrip">${bookmarkCards}</div>
        </section>

        <footer class="nav-footer">
          <span>© <span id="year"></span> ${esc(heroName)} · Built with Cloudflare Workers</span>
          <span>按 <kbd>/</kbd> 或 <kbd>Ctrl</kbd>+<kbd>K</kbd> 快速搜索</span>
        </footer>

      </div>
    </main>
  </div>

  <div class="fab-group">
    <button class="fab fab-home" id="homeBtn" type="button" title="返回个人主页" aria-label="返回个人主页">${ICON_BACK}</button>
    <button class="fab" id="editBgBtn" type="button" title="自定义背景" aria-label="自定义背景">${ICON_PALETTE}</button>
    <button class="fab" id="themeBtn" type="button" title="切换主题" aria-label="切换主题"></button>
  </div>

  <div class="bg-modal" id="bgModal" role="dialog" aria-modal="true" aria-labelledby="bgTitle">
    <div class="bg-panel">
      <button class="bg-close" id="bgClose" type="button" title="关闭" aria-label="关闭">×</button>
      <h3 id="bgTitle">自定义背景</h3>
      <p>图片只保存在当前浏览器本地，不会上传到服务器。清除浏览器数据会一并删除。</p>
      <div class="bg-actions">
        <button class="bg-btn primary" id="pickBgBtn" type="button">选择图片</button>
        <button class="bg-btn ghost" id="resetBgBtn" type="button">恢复默认</button>
      </div>
      <input type="file" id="bgFile" accept="image/*" hidden>
    </div>
  </div>

  <script id="nav-data" type="application/json">${clientData}</script>
  <script src="/folio.js"></script>
  <script src="/nav.js"></script>
</body>
</html>`)
})

export default app
