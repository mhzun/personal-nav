/* ==========================================================================
   FolioUI · 前端基库（可选）
   --------------------------------------------------------------------------
   提供 RPC、Toast、模态、主题、格式化、通用增量列表（含 FLIP 动画）。
   非必需——你可以只引入 folio.css 自己写交互。

   用法：  <script src="folio.js"></script>  → window.Folio
   ========================================================================== */
(() => {
  'use strict';

  const doc = document;

  /* ---------- 宿主通信 ---------- */
  const webview2 = window.chrome && window.chrome.webview;

  const pending = new Map();
  let seq = 0;

  if (webview2) {
    webview2.addEventListener('message', (e) => {
      const msg = e.data;
      if (!msg) return;

      // 服务端主动推送：{ type: "state" | "event", data, name }
      if (msg.type && typeof msg.id !== 'number') {
        if (msg.type === 'state') Folio._stateListeners.forEach((fn) => fn(msg.data));
        if (msg.type === 'event') Folio._eventListeners.forEach((fn) => fn(msg.name, msg.data));
        return;
      }

      if (typeof msg.id !== 'number') return;
      const task = pending.get(msg.id);
      if (!task) return;
      pending.delete(msg.id);
      msg.ok ? task.resolve(msg.data) : task.reject(new Error(msg.error || '未知错误'));
    });
  }

  /**
   * 调用宿主。默认支持 WebView2；其它宿主（Electron / Tauri / HTTP）
   * 通过 Folio.transport = async (type, data) => result 覆盖。
   */
  async function rpc(type, data = null, timeout = 30000) {
    if (Folio.transport) return Folio.transport(type, data);
    if (!webview2) throw new Error('当前环境没有宿主桥，请设置 Folio.transport');

    const id = ++seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error('调用超时：' + type));
      }, timeout);

      pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (err) => { clearTimeout(timer); reject(err); }
      });

      webview2.postMessage({ id, type, data });
    });
  }

  /* ---------- 主题 ---------- */
  const THEME_KEY = 'folio.theme';

  const theme = {
    get() {
      return doc.documentElement.getAttribute('data-folio-theme') || 'light';
    },
    set(name) {
      const value = name === 'dark' ? 'dark' : 'light';
      doc.documentElement.setAttribute('data-folio-theme', value);
      try { localStorage.setItem(THEME_KEY, value); } catch { /* 忽略 */ }
      return value;
    },
    toggle() {
      return theme.set(theme.get() === 'dark' ? 'light' : 'dark');
    },
    /**
     * 启动时调用：优先读 localStorage，没有则用浅色（默认）。
     * 想要"跟随系统"就传 true。
     */
    init(followSystem = false) {
      let saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch { /* 忽略 */ }
      if (saved) return theme.set(saved);
      if (!followSystem) return theme.set('light');
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      return theme.set(prefersDark ? 'dark' : 'light');
    }
  };

  /* ---------- Toast ---------- */
  let toastWrap = null;

  function ensureToastWrap() {
    if (toastWrap && toastWrap.isConnected) return toastWrap;
    toastWrap = doc.querySelector('.f-toast-wrap');
    if (!toastWrap) {
      toastWrap = doc.createElement('div');
      toastWrap.className = 'f-toast-wrap';
      doc.body.appendChild(toastWrap);
    }
    return toastWrap;
  }

  function toast(message, kind = 'ok', ms = 2200) {
    const wrap = ensureToastWrap();
    const el = doc.createElement('div');
    el.className = 'f-toast' + (kind === 'ok' ? '' : ' f-toast--' + kind);

    const dot = doc.createElement('span');
    dot.className = 'f-toast__dot';
    const text = doc.createElement('span');
    text.textContent = message;

    el.append(dot, text);
    wrap.appendChild(el);

    setTimeout(() => {
      el.classList.add('is-out');
      setTimeout(() => el.remove(), 220);
    }, ms);
  }

  /* ---------- 模态 ---------- */
  /**
   * Folio.modal({
   *   title, body: 'HTML 字符串' | Node,
   *   confirmText, cancelText,
   *   onConfirm: () => boolean | void   // 返回 false 不关闭
   *   onCancel
   * })
   */
  function modal(options = {}) {
    const mask = doc.createElement('div');
    mask.className = 'f-modal-mask';

    const box = doc.createElement('div');
    box.className = 'f-modal';

    const head = doc.createElement('div');
    head.className = 'f-modal__head';
    const title = doc.createElement('h3');
    title.className = 'f-modal__title';
    title.textContent = options.title || '';
    const close = doc.createElement('button');
    close.className = 'f-btn f-btn--icon f-btn--ghost f-btn--sm';
    close.textContent = '✕';
    head.append(title, close);

    const body = doc.createElement('div');
    body.className = 'f-modal__body';
    if (typeof options.body === 'string') body.innerHTML = options.body;
    else if (options.body instanceof Node) body.appendChild(options.body);

    const foot = doc.createElement('div');
    foot.className = 'f-modal__foot';
    const cancel = doc.createElement('button');
    cancel.className = 'f-btn';
    cancel.textContent = options.cancelText || '取消';
    const confirm = doc.createElement('button');
    confirm.className = 'f-btn f-btn--primary';
    confirm.textContent = options.confirmText || '确定';
    foot.append(cancel, confirm);

    box.append(head, body, foot);
    mask.appendChild(box);
    doc.body.appendChild(mask);

    const closeModal = () => mask.remove();

    close.addEventListener('click', closeModal);
    cancel.addEventListener('click', () => {
      if (options.onCancel) options.onCancel();
      closeModal();
    });
    mask.addEventListener('click', (e) => { if (e.target === mask) closeModal(); });

    confirm.addEventListener('click', async () => {
      if (!options.onConfirm) return closeModal();
      confirm.disabled = true;
      try {
        const keep = await options.onConfirm();
        if (keep !== false) closeModal();
      } finally {
        confirm.disabled = false;
      }
    });

    doc.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') {
        closeModal();
        doc.removeEventListener('keydown', esc);
      }
    });

    return { close: closeModal, body, box };
  }

  /* ---------- 格式化 ---------- */
  const format = {
    /** 12.3 → "12.3"；12.0 → "12"；最多 3 位小数 */
    price(v) {
      const n = Number(v);
      if (!Number.isFinite(n)) return '—';
      if (n >= 100) return n.toFixed(2).replace(/\.?0+$/, '');
      return n.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
    },
    /** 千分位金额 */
    money(v, digits = 2) {
      const n = Number(v) || 0;
      return n.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
    },
    /** 1000000 → "1M"；128000 → "128K" */
    ctx(n) {
      n = Number(n) || 0;
      if (n >= 1e6) return (n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 2).replace(/\.?0+$/, '') + 'M';
      if (n >= 1e3) return (n / 1e3).toFixed(n % 1e3 === 0 ? 0 : 1).replace(/\.?0+$/, '') + 'K';
      return String(n);
    }
  };

  /* ---------- 通用增量列表 ---------- */
  /**
   * 只更新变化的部分，顺序变化时做 FLIP 动画，并保持滚动位置。
   *
   * const ins = Folio.list(el, {
   *   gap: 10,                                  // 卡片间距（与 CSS 的 gap 一致）
   *   key: item => item.id,
   *   fingerprint: item => `${item.price}`,
   *   render: (item, el) => { ... }             // el 已存在则复用，你只需更新内容
   * });
   * ins.update(items);
   */
  function list(container, options) {
    const keyOf = options.key || ((item, i) => String(i));
    const fingerprintOf = options.fingerprint || ((item) => JSON.stringify(item));
    const render = options.render || (() => {});
    const create = options.create || ((item) => {
      const el = doc.createElement('div');
      el.className = 'f-card';
      return el;
    });
    const gap = options.gap;
    if (gap != null) container.style.gap = gap + 'px';

    const nodes = new Map();   // key -> element
    let orderKey = '';
    let contentKey = '';

    function buildFirst(items) {
      container.replaceChildren();
      nodes.clear();
      const frag = doc.createDocumentFragment();
      items.forEach((item, i) => {
        const el = create(item, i);
        el.dataset.fkey = String(keyOf(item, i));
        el.style.setProperty('--i', String(Math.min(i, 12)));
        el.classList.add('f-card--enter');
        render(item, el, i);
        nodes.set(el.dataset.fkey, el);
        frag.appendChild(el);
      });
      container.appendChild(frag);
    }

    function patch(items) {
      items.forEach((item, i) => {
        const el = nodes.get(String(keyOf(item, i)));
        if (el) render(item, el, i);
      });
    }

    function reorder(items) {
      const scrollTop = container.scrollTop;
      const firstRects = new Map();
      for (const [k, el] of nodes) {
        if (el.isConnected) firstRects.set(k, el.getBoundingClientRect());
      }

      const next = new Map();
      const frag = doc.createDocumentFragment();

      items.forEach((item, i) => {
        const k = String(keyOf(item, i));
        let el = nodes.get(k);
        if (!el) {
          el = create(item, i);
          el.dataset.fkey = k;
          el.classList.remove('f-card--enter');
        } else {
          render(item, el, i);
        }
        next.set(k, el);
        frag.appendChild(el);
      });

      nodes.clear();
      next.forEach((v, k) => nodes.set(k, v));

      container.replaceChildren(frag);
      container.scrollTop = scrollTop;

      // FLIP：只动位置发生变化的元素
      for (const [k, first] of firstRects) {
        const el = nodes.get(k);
        if (!el || !el.animate) continue;
        const last = el.getBoundingClientRect();
        const dx = first.left - last.left;
        const dy = first.top - last.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;

        el.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' }
        );
      }
    }

    function update(items) {
      items = items || [];

      const nextOrder = items.map((item, i) => String(keyOf(item, i))).join('\u0001');
      const nextContent = nextOrder + '\u0002' +
        items.map((item) => String(fingerprintOf(item))).join('\u0001');

      // 内容完全没变：不动 DOM
      if (nextContent === contentKey && nodes.size === items.length) return;

      if (nodes.size === 0) {
        buildFirst(items);
      } else if (nextOrder === orderKey) {
        patch(items);
      } else {
        reorder(items);
      }

      orderKey = nextOrder;
      contentKey = nextContent;
    }

    return {
      update,
      get size() { return nodes.size; },
      reset() { nodes.clear(); orderKey = ''; contentKey = ''; container.replaceChildren(); }
    };
  }

  /* ---------- 进度条 ---------- */
  const progress = {
    /**
     * 设置单条进度。value 相对 max 换算成百分比，返回实际百分比。
     * 传入 fill 元素或任意带 --f-progress-value 的容器都行。
     */
    set(el, value, max = 100) {
      if (!el) return 0;
      const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
      el.style.setProperty('--f-progress-value', pct.toFixed(2) + '%');
      return pct;
    },

    /** 设置某一段的起点与宽度（都是百分比） */
    segment(el, from, width) {
      if (!el) return;
      const f = Math.max(0, Number(from) || 0);
      const w = Math.max(0, Number(width) || 0);
      el.style.setProperty('--f-seg-from', f.toFixed(3) + '%');
      el.style.setProperty('--f-seg-w', w.toFixed(3) + '%');
    },

    /**
     * 一次性设置多段，自动首尾相接。
     * list 形如 [{ value: 0.011 }, { value: 0.62 }]，也可带 from 覆盖起点。
     */
    segments(container, list) {
      if (!container) return;
      const segs = container.querySelectorAll('.f-progress__seg');
      let cursor = 0;
      Array.prototype.forEach.call(segs, (el, i) => {
        const item = (list && list[i]) || {};
        const w = Number(item.value) || 0;
        progress.segment(el, item.from == null ? cursor : item.from, w);
        cursor += w;
      });
    },

    /** 切换"不确定进度"（来回滑动） */
    indeterminate(el, on = true) {
      if (el) el.classList.toggle('f-progress--indeterminate', !!on);
    }
  };

  /* ---------- 拖动条（无边框窗口） ---------- */
  function bindDrag(el, sender) {
    if (!el) return;
    el.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      (sender || ((msg) => webview2 && webview2.postMessage(msg)))({ type: 'window.drag' });
    });
  }

  /* ---------- 导出 ---------- */
  const Folio = {
    rpc,
    toast,
    modal,
    format,
    list,
    progress,
    bindDrag,
    theme,
    /** 自定义传输层：async (type, data) => result */
    transport: null,
    _stateListeners: [],
    _eventListeners: [],
    /** 订阅宿主推送的 state */
    onState(fn) { Folio._stateListeners.push(fn); },
    /** 订阅宿主推送的自定义事件 */
    onEvent(fn) { Folio._eventListeners.push(fn); },
    get host() { return webview2 ? 'webview2' : 'browser'; }
  };

  window.Folio = Folio;
})();