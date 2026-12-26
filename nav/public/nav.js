/* ==========================================================================
   my-nav · 页面交互
   --------------------------------------------------------------------------
   数据由 Worker 注入到 #nav-data，静态资源全部走 /public，便于缓存和
   单文件打包。无框架、无外部依赖。
   ========================================================================== */
(() => {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var DATA_NODE = $('nav-data');
  var D = {};
  try { D = JSON.parse(DATA_NODE ? DATA_NODE.textContent : '{}'); } catch (e) { D = {}; }

  var UI = D.ui || {};
  var SITES = D.sites || [];
  var BOOKMARKS = D.bookmarks || [];
  var ALL = SITES.concat(BOOKMARKS);
  var PERSONAL = D.personal || { title: '关于我', lines: [] };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function host(url) {
    return String(url || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  }
  function toast(msg, kind) {
    if (window.Folio && typeof Folio.toast === 'function') Folio.toast(msg, kind);
  }

  /* ---------------- 主题 ---------------- */
  if (window.Folio && Folio.theme) Folio.theme.init(true);
  var themeBtn = $('themeBtn');
  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.4A8.6 8.6 0 0 1 9.6 3.5 8.6 8.6 0 1 0 20.5 14.4z"/></svg>';
  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.5 1.5M17.3 17.3l1.5 1.5M18.8 5.2l-1.5 1.5M6.7 17.3l-1.5 1.5"/></svg>';

  function syncThemeIcon() {
    var dark = Folio && Folio.theme.get() === 'dark';
    themeBtn.innerHTML = dark ? ICON_SUN : ICON_MOON;
    themeBtn.title = dark ? '切换到浅色' : '切换到深色';
    themeBtn.setAttribute('aria-label', themeBtn.title);
  }
  themeBtn.addEventListener('click', function () {
    Folio.theme.toggle();
    syncThemeIcon();
  });
  syncThemeIcon();

  /* ---------------- 时钟与问候 ---------------- */
  var WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  function greetingOf(hour) {
    if (hour < 5) return '夜深了';
    if (hour < 11) return '早上好';
    if (hour < 14) return '中午好';
    if (hour < 18) return '下午好';
    return '晚上好';
  }
  function tick() {
    var now = new Date();
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    var clock = $('clock');
    var date = $('today');
    var prefix = $('greetingPrefix');
    if (clock) clock.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    if (date) date.textContent = now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 · ' + WEEK[now.getDay()];
    if (prefix) prefix.textContent = greetingOf(now.getHours());
  }
  tick();
  setInterval(tick, 1000);
  var yearNode = $('year');
  if (yearNode) yearNode.textContent = String(new Date().getFullYear());

  /* ---------------- 背景：本地缓存 + 从图片取色 ---------------- */
  var BG_KEY = 'mhzun_nav_bg';
  var customBg = $('customBg');
  var rootStyle = document.documentElement.style;
  var DEFAULT_BG = '/bg.webp';

  function setAccent(r, g, b) {
    function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }
    var lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum > 128) {
      var k = 128 / Math.max(lum, 1);
      r *= k; g *= k; b *= k;
    }
    var rr = clamp(r), gg = clamp(g), bb = clamp(b);
    var solid = 'rgb(' + rr + ',' + gg + ',' + bb + ')';
    var light = 'rgb(' + clamp(r + 34) + ',' + clamp(g + 34) + ',' + clamp(b + 34) + ')';
    rootStyle.setProperty('--nav-accent', 'linear-gradient(135deg,' + light + ',' + solid + ')');
    rootStyle.setProperty('--nav-accent-solid', solid);
    rootStyle.setProperty('--nav-accent-soft', 'rgba(' + rr + ',' + gg + ',' + bb + ',.13)');
    rootStyle.setProperty('--nav-accent-ring', 'rgba(' + rr + ',' + gg + ',' + bb + ',.22)');
    rootStyle.setProperty('--nav-accent-text', '#fff');
  }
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
        setAccent(r / n, g / n, b / n);
      } catch (e) { /* 跨域或 canvas 受限时保留默认色 */ }
    };
    img.src = src;
  }
  function resetAccent() {
    ['--nav-accent', '--nav-accent-solid', '--nav-accent-soft', '--nav-accent-ring', '--nav-accent-text']
      .forEach(function (k) { rootStyle.removeProperty(k); });
    accentFromImage(DEFAULT_BG);
  }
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
    else resetAccent();
  } catch (e) { resetAccent(); }

  var bgModal = $('bgModal');
  $('editBgBtn').addEventListener('click', function () { bgModal.classList.add('show'); });
  $('bgClose').addEventListener('click', function () { bgModal.classList.remove('show'); });
  bgModal.addEventListener('click', function (e) { if (e.target === bgModal) bgModal.classList.remove('show'); });
  $('pickBgBtn').addEventListener('click', function () { $('bgFile').click(); });
  $('bgFile').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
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
        try { localStorage.setItem(BG_KEY, dataUrl); } catch (err) { toast('本地空间不足，背景只在本次打开有效', 'warn'); }
        applyBg(dataUrl);
        accentFromImage(dataUrl);
        bgModal.classList.remove('show');
        toast('背景已更新');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });
  $('resetBgBtn').addEventListener('click', function () {
    try { localStorage.removeItem(BG_KEY); } catch (e) {}
    applyBg(null);
    resetAccent();
    bgModal.classList.remove('show');
    toast('已恢复默认背景');
  });

  /* ---------------- 模式切换 ---------------- */
  var MODE_KEY = 'mhzun_nav_mode';
  var tabHome = $('tabHome');
  var tabSearch = $('tabSearch');
  function applyMode(mode) {
    var searchMode = mode === 'search';
    document.body.classList.toggle('mode-search', searchMode);
    document.body.classList.toggle('mode-home', !searchMode);
    tabHome.setAttribute('aria-selected', String(!searchMode));
    tabSearch.setAttribute('aria-selected', String(searchMode));
    document.title = searchMode ? (UI.welcomeSearch || UI.pageTitle || '搜索') : (UI.pageTitle || UI.welcomeHome || '个人主页');
  }
  var savedMode = 'home';
  try { var m = localStorage.getItem(MODE_KEY); if (m === 'search' || m === 'home') savedMode = m; } catch (e) {}
  applyMode(savedMode);
  function goMode(next) {
    try { localStorage.setItem(MODE_KEY, next); } catch (e) {}
    applyMode(next);
    if (next === 'search') setTimeout(function () { $('searchInput').focus(); }, 60);
  }
  tabHome.addEventListener('click', function () { goMode('home'); });
  tabSearch.addEventListener('click', function () { goMode('search'); });
  $('homeBtn').addEventListener('click', function () { goMode('home'); });

  /* ---------------- 搜索引擎与历史 ---------------- */
  var ENGINES = {
    baidu: { name: '百度', url: 'https://www.baidu.com/s?wd=' },
    google: { name: 'Google', url: 'https://www.google.com/search?q=' },
    bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
    sogou: { name: '搜狗', url: 'https://www.sogou.com/web?query=' }
  };
  var ICON_HISTORY = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>');
  var ICON_SEARCH = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>');
  var ICON_CLEAR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>');

  var ENGINE_KEY = 'mhzun_nav_engine';
  var currentEngine = 'baidu';
  var enginePicker = $('enginePicker');
  var engineMenu = $('engineMenu');
  var engineLabel = $('engineLabel');

  function selectEngine(val, persist) {
    if (!ENGINES[val]) return;
    currentEngine = val;
    engineLabel.textContent = ENGINES[val].name;
    var opts = engineMenu.querySelectorAll('.engine-option');
    for (var i = 0; i < opts.length; i++) {
      opts[i].classList.toggle('selected', opts[i].getAttribute('data-val') === val);
    }
    enginePicker.classList.remove('open');
    if (persist !== false) { try { localStorage.setItem(ENGINE_KEY, val); } catch (e) {} }
    if ($('searchInput').value.trim()) renderSuggest();
  }
  try {
    var savedEngine = localStorage.getItem(ENGINE_KEY);
    if (savedEngine && ENGINES[savedEngine]) currentEngine = savedEngine;
  } catch (e) {}
  selectEngine(currentEngine, false);

  $('engineTrigger').addEventListener('click', function (e) {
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

  var HISTORY_KEY = 'mhzun_nav_history';
  function getHistory() {
    try {
      var h = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return h && h.length ? h.slice(0, 10) : [];
    } catch (e) { return []; }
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

  var input = $('searchInput');
  var sug = $('suggest');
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
  function bookItems(q, limit) {
    var low = q.toLowerCase();
    return ALL.filter(function (x) {
      return (x.name + ' ' + x.desc + ' ' + x.url).toLowerCase().indexOf(low) >= 0;
    }).slice(0, limit).map(function (x) {
      return { kind: 'book', name: x.name, desc: host(x.url), icon: x.icon, target: x.url };
    });
  }
  function buildItems(q) {
    var bookHits = bookItems(q, 4);
    webSuggest(q, function (webHits) {
      webHits = (webHits || []).slice(0, 6).filter(function (w) { return w && w.trim(); });
      var items;
      if (webHits.length) {
        items = bookHits.concat(webHits.map(function (w) {
          return { kind: 'web', name: w, icon: ICON_SEARCH, badge: '搜索', target: w };
        }));
      } else {
        items = bookItems(q, 10);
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
        ? '<span class="sug-badge">' + esc(x.badge) + '</span>'
        : '<span class="sug-desc">' + esc(x.desc || '') + '</span>';
      html += '<div class="sug-item" data-i="' + i + '" style="animation-delay:' + (i * 25) + 'ms" data-kind="' + esc(x.kind) + '" data-target="' + esc(x.target) + '">' +
        '<img class="sug-icon" src="' + esc(x.icon || ICON_SEARCH) + '" alt=""><span class="sug-name">' + esc(x.name) + '</span>' + right + '</div>';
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
  function showHistoryOrBlank() {
    var h = getHistory();
    var items;
    if (h.length) {
      items = h.map(function (w) {
        return { kind: 'web', name: w, icon: ICON_HISTORY, badge: '历史', target: w };
      });
      items.push({ kind: 'clear', name: '清空搜索历史', icon: ICON_CLEAR, badge: '', target: '' });
    } else {
      items = ALL.slice(0, 10).map(function (x) {
        return { kind: 'book', name: x.name, desc: host(x.url), icon: x.icon, target: x.url };
      });
    }
    paintSuggest(items);
  }
  input.addEventListener('focus', renderSuggest);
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
      input.blur();
    }
  });
  $('searchBtn').addEventListener('click', function () { doSearch(); });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.searchbar')) hideSuggest();
  });

  /* 快捷键：/ 或 Ctrl/⌘ + K 直达搜索 */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); goMode('search'); return;
    }
    if (e.key === '/' && !typing && !bgModal.classList.contains('show')) {
      e.preventDefault(); goMode('search');
    }
    if (e.key === 'Escape' && bgModal.classList.contains('show')) bgModal.classList.remove('show');
  });

  /* ---------------- 书签条：滚轮翻列 + 拖拽 + 箭头 ---------------- */
  var strip = $('bookmarkStrip');
  function colStep() {
    var card = strip.querySelector('.nav-card');
    if (!card) return 220;
    var gap = parseFloat(getComputedStyle(strip).columnGap) || 12;
    return card.getBoundingClientRect().width + gap;
  }
  function limit(v) { return Math.max(0, Math.min(v, strip.scrollWidth - strip.clientWidth)); }
  function move(dir) {
    var step = colStep();
    strip.scrollTo({ left: limit(Math.round(strip.scrollLeft / step) * step + dir * step), behavior: 'smooth' });
  }
  $('stripPrev').addEventListener('click', function () { move(-1); });
  $('stripNext').addEventListener('click', function () { move(1); });

  var wheelLock = false;
  strip.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    if (wheelLock) return;
    wheelLock = true;
    setTimeout(function () { wheelLock = false; }, 300);
    move(e.deltaY > 0 ? 1 : -1);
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

  /* ---------------- 关于我（数据注入增强） ---------------- */
  if (PERSONAL.title) $('profileTitle').textContent = PERSONAL.title;
  if (PERSONAL.lines && PERSONAL.lines.length) {
    var box = $('profileLines');
    box.innerHTML = PERSONAL.lines.map(function (line) {
      return '<p class="profile-line">' + esc(line) + '</p>';
    }).join('');
  }
  var monogram = $('profileAvatar');
  if (monogram) monogram.textContent = (UI.heroName || 'M').charAt(0).toUpperCase();
})();
