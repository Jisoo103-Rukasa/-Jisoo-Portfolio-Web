/* =========================================================
   JISOO ARCHIVE — interactions
   Vanilla JS · no build step · data lives in data.js
   ========================================================= */
(() => {
  'use strict';

  const DATA = window.JISOO_DATA;
  function mergeBulkGallery() {
    if (window.__jisooBulkMerged) return;
    if (Array.isArray(window.JISOO_GALLERY_BULK) && window.JISOO_GALLERY_BULK.length) {
      DATA.gallery = DATA.gallery.concat(window.JISOO_GALLERY_BULK);
      window.__jisooBulkMerged = true;
    }
  }
  mergeBulkGallery();
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  const pad2 = (n) => String(n).padStart(2, '0');

  const PAGES = [
    { key: 'home', file: 'index.html', label: '首页' },
    { key: 'music', file: 'music.html', label: '音乐' },
    { key: 'magazine', file: 'magazine.html', label: '杂志' },
    { key: 'fashion', file: 'fashion.html', label: '时尚' },
    { key: 'acting', file: 'acting.html', label: '影视' },
    { key: 'gallery', file: 'gallery.html', label: '画报' },
    { key: 'awards', file: 'awards.html', label: '荣誉' },
    { key: 'timeline', file: 'timeline.html', label: '年表' },
    { key: 'letters', file: 'letters.html', label: '留言' },
    { key: 'news', file: 'news.html', label: '动态' }
  ];
  const PAGE_FILE_BY_KEY = Object.fromEntries(PAGES.map((p) => [p.key, p.file]));
  const currentPageKey = () => { const m = $('#main'); return (m && m.dataset.page) || 'home'; };
  const currentPageFile = () => { const f = location.pathname.split('/').pop() || 'index.html'; return /\.html?$/i.test(f) ? f : 'index.html'; };
  const isOpen = (sel) => { const el = $(sel); return !!(el && el.classList.contains('is-open')); };

  const STORAGE_KEY = 'jisoo_archive_notes_v1';
  const STAMPS = ['🌸', '🌹', '🌷', '🪷', '✿', '🎄'];

  const state = {
    galleryFilter: 'all',
    galleryYear: 'all',
    galleryPage: 1,
    galleryPageSize: 0,
    galleryPageItems: [],
    galleryCols: 0,
    magazineFilter: 'all',
    magazineYear: 'all',
    magazineBrandsOpen: false,
    newsFilter: '全部',
    timelineView: 'simple',
    tlCat: 'all',
    tlMs: false,
    lightboxList: [],
    lightboxIndex: 0,
    selectedStamp: STAMPS[0],
    notes: [],
    newNoteId: null,
    searchItems: [],
    searchIndex: 0,
    lastFocus: null
  };

  /* ---------------------------------------------------------
     Toast
     --------------------------------------------------------- */
  let toastTimer = null;
  function toast(message, duration) {
    const el = $('#toast');
    if (!el) return;
    const ms = Number(duration) > 0 ? Number(duration) : 2800;
    el.textContent = message;
    // Replay the entrance each time so repeated messages (e.g. tapping "next" before the image is ready) visibly pulse.
    el.classList.remove('is-show');
    void el.offsetWidth;
    el.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove('is-show'), ms);
  }

  /* ---------------------------------------------------------
     Body scroll lock
     --------------------------------------------------------- */
  function syncBodyLock() {
    const letterEl = $('#letterOverlay');
    const letterOpen = !!(letterEl && !letterEl.classList.contains('is-hidden'));
    const anyOpen = letterOpen || isOpen('#modal') || isOpen('#mzModal') || isOpen('#lwModal') || isOpen('#lightbox') || isOpen('#search') || isOpen('#mobileNav') || isGalleryYearMenuOpen();
    document.body.classList.toggle('is-locked', anyOpen);
    if (typeof window.JISOO_REFRESH_GALLERY_FLOAT === 'function') window.JISOO_REFRESH_GALLERY_FLOAT();
  }
  // Shared lock recomputation API for page modules (little-world archive, magazine detail, etc.).
  window.JISOO_SYNC_BODY_LOCK = syncBodyLock;

  /* ---------------------------------------------------------
     Opening letter
     每次打开网站首页都会展示这封信，由访客选择「伴随音乐进入 / 安静进入 / 跳过」，
     不再读取或写入任何“已看过”本地标记。
     --------------------------------------------------------- */
  const letterOverlay = $('#letterOverlay');
  // choice: 'music' 伴随音乐进入 · 'quiet' 安静进入 · 其它（跳过 / Esc）：沿用上次记住的音乐偏好
  function closeLetter(choice) {
    if (!letterOverlay) return;
    if (letterOverlay.contains(document.activeElement)) document.activeElement.blur();
    letterOverlay.classList.add('is-hidden');
    // Never leave the page locked if a media operation fails on mobile.
    syncBodyLock();
    window.setTimeout(() => {
      if (letterOverlay.classList.contains('is-hidden')) letterOverlay.setAttribute('aria-hidden', 'true');
    }, 850);
    if (choice === 'music') bgmChooseMusic();
    else if (choice === 'quiet') bgmChooseQuiet();
    else bgmMaybeStart();
  }
  function openLetter() {
    if (!letterOverlay) return;
    letterOverlay.classList.remove('is-hidden');
    letterOverlay.setAttribute('aria-hidden', 'false');
    syncBodyLock();
    const first = $('#letterMusic') || $('#letterOpen');
    if (first) window.setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }, 120);
  }
  function initLetter() {
    if (!letterOverlay) { syncBodyLock(); return; }
    // The inline entry handler may already have dismissed the letter.
    letterOverlay.setAttribute('aria-hidden', String(letterOverlay.classList.contains('is-hidden')));
    syncBodyLock();
    const skip = $('#letterSkip'); if (skip) skip.addEventListener('click', () => closeLetter('skip'));
    const quiet = $('#letterOpen'); if (quiet) quiet.addEventListener('click', () => closeLetter('quiet'));
    const music = $('#letterMusic'); if (music) music.addEventListener('click', () => closeLetter('music'));
  }

  /* ---------------------------------------------------------
     Shared render helpers
     --------------------------------------------------------- */
  function blurArtHTML(extraClass = '', label = 'JISOO · 2027') {
    return `<div class="blur-art ${extraClass}" aria-hidden="true">
      <span></span><span></span><span></span>
      <b>blur</b><i>${escapeHTML(label)}</i>
    </div>`;
  }

  const coverSources = {
    "assets/img/cover-addicted.webp": "assets/img/responsive/cover-addicted.webp",
    "assets/img/cover-amortage.webp": "assets/img/responsive/cover-amortage.webp",
    "assets/img/cover-click.webp": "assets/img/responsive/cover-click.webp",
    "assets/img/cover-eyesclosed.webp": "assets/img/responsive/cover-eyesclosed.webp",
    "assets/img/cover-me.webp": "assets/img/responsive/cover-me.webp",
    "assets/img/cover-sunshowers.webp": "assets/img/responsive/cover-sunshowers.webp",
    "assets/img/mv/addicted.webp": "assets/img/responsive/mv-addicted.webp",
    "assets/img/mv/click.webp": "assets/img/responsive/mv-click.webp",
    "assets/img/mv/earthquake.webp": "assets/img/responsive/mv-earthquake.webp",
    "assets/img/mv/eyes-closed.webp": "assets/img/responsive/mv-eyes-closed.webp",
    "assets/img/mv/flower.webp": "assets/img/responsive/mv-flower.webp",
    "assets/img/mv/sun-showers.webp": "assets/img/responsive/mv-sun-showers.webp",
    "assets/img/mv/your-love.webp": "assets/img/responsive/mv-your-love.webp"
  };
  // Use actual site transfers when the browser does not expose connection estimates.
  function recentSiteRate(age, minBytes, transferOnly = false) {
    // Some engines report only body size. Ignore instant cache hits in that case.
    const bytes = r => r.transferSize || (r.duration >= 100 ? r.encodedBodySize : 0);
    const samples = (window.performance?.getEntriesByType?.('resource') || []).filter(r =>
      r.name.startsWith(location.origin + '/') && bytes(r) >= minBytes &&
      r.duration > 0 && performance.now() - r.responseEnd < age &&
      ['img', 'script', 'link'].includes(r.initiatorType)
    ).sort((a,b) => b.responseEnd - a.responseEnd).slice(0, 3);
    if (samples.length) {
      const rates = samples.map(r => {
        // Queueing and first-byte latency dominate small files, especially on mobile.
        const elapsed = transferOnly && r.responseStart > 0 && r.responseEnd > r.responseStart
          ? Math.max(20, r.responseEnd - r.responseStart) : r.duration;
        return bytes(r) * 8 / elapsed / 1000;
      }).sort((a,b) => a-b);
      return rates[Math.floor((rates.length - 1) / 2)];
    }
    return null;
  }

  function imageNetwork() {
    const c = navigator.connection;
    if (navigator.onLine === false || c?.saveData || /2g$/.test(c?.effectiveType) ||
        (c?.downlink > 0 && c.downlink < 1.5) || c?.rtt >= 600) return 'weak';
    const rate = recentSiteRate(30000, 16000);
    if (rate != null) {
      if (rate < 0.65) return 'weak';
      if (rate >= 6 && c?.effectiveType !== '3g') return 'fast';
      return 'normal';
    }
    return c?.downlink >= 8 && c.rtt < 180 && c.effectiveType !== '3g' ? 'fast' : 'normal';
  }

  function initImageUpgrades() {
    const visible = new Set();
    const attempts = new WeakMap();
    let busy = false, timer;
    function schedule(ms = 0) {
      clearTimeout(timer);
      timer = setTimeout(upgrade, ms);
    }
    async function upgrade() {
      if (busy || document.hidden) return;
      for (const img of visible) {
        if (!img.isConnected || !img.dataset.hd) {
          visible.delete(img);
          observer?.unobserve(img);
        }
      }
      if (!visible.size) return;
      const mode = imageNetwork();
      if (mode === 'weak') {
        if (navigator.onLine !== false && !navigator.connection?.saveData) schedule(10000);
        return;
      }
      const img = Array.from(visible).find(el => (attempts.get(el) || 0) <= Date.now());
      if (!img) return schedule(15000);
      busy = true;
      const hd = img.dataset.hd;
      const next = new Image();
      next.fetchPriority = mode === 'fast' ? 'high' : 'low';
      let timeout;
      try {
        await new Promise((resolve, reject) => {
          timeout = setTimeout(() => { next.removeAttribute('src'); reject(); }, 15000);
          next.onload = resolve;
          next.onerror = reject;
          next.src = hd;
        });
        if (next.decode) await next.decode();
        if (img.isConnected && img.dataset.hd === hd) {
          img.src = hd;
          delete img.dataset.hd;
          visible.delete(img);
          observer?.unobserve(img);
        }
      } catch {
        // Keep the current pixels if the full image is unavailable.
        attempts.set(img, Date.now() + 60000);
      } finally {
        clearTimeout(timeout);
        busy = false;
        schedule(180);
      }
    }
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      schedule(imageNetwork() === 'fast' ? 0 : 850);
    }) : null;
    function watch(img) {
      if (!img.matches?.('img[data-hd]') || !img.naturalWidth) return;
      if (observer) observer.observe(img);
      else { visible.add(img); schedule(850); }
    }
    document.addEventListener('load', e => watch(e.target), true);
    document.addEventListener('error', e => {
      const img = e.target;
      if (!img.matches?.('img[data-hd]')) return;
      img.src = img.dataset.hd;
      delete img.dataset.hd;
    }, true);
    $$('img[data-hd]').forEach(img => {
      if (img.complete && !img.naturalWidth && img.loading !== 'lazy') {
        img.src = img.dataset.hd;
        delete img.dataset.hd;
      } else watch(img);
    });
    const resume = () => schedule(100);
    window.addEventListener('online', resume);
    window.addEventListener('pageshow', resume);
    document.addEventListener('visibilitychange', resume);
    navigator.connection?.addEventListener?.('change', resume);
  }

  function coverAttributes(src) {
    const preview = coverSources[src];
    if (!preview || imageNetwork() === 'fast') return 'src="' + escapeHTML(src) + '"';
    return 'src="' + escapeHTML(preview) + '" data-hd="' + escapeHTML(src) + '"';
  }

  // Only switch renditions at a new playback request. Seeking and resuming keep the buffer.
  const liteMedia = new Set([
    'assets/audio/addicted.mp3', 'assets/audio/all-eyes-on-me.mp3',
    'assets/audio/click.mp3', 'assets/audio/earthquake.mp3', 'assets/audio/eyes-closed.mp3',
    'assets/audio/flower.mp3', 'assets/audio/hugs-and-kisses.mp3', 'assets/audio/sun-showers.mp3',
    'assets/audio/tears.mp3', 'assets/audio/your-love.mp3',
    'assets/video/addicted.mp4', 'assets/video/click.mp4', 'assets/video/earthquake.mp4',
    'assets/video/eyes-closed.mp4', 'assets/video/flower.mp4', 'assets/video/sun-showers.mp4',
    'assets/video/your-love.mp4'
  ]);
  function chooseMedia(original) {
    if (!liteMedia.has(original)) return original;
    const c = navigator.connection;
    const threshold = original.endsWith('.mp4') ? 3.8 : 1.2;
    // Prefer measured throughput over the browser's coarse downlink estimate.
    const rate = recentSiteRate(30000, 60000, true);
    const weak = c?.saveData || /[23]g$/.test(c?.effectiveType) || c?.rtt >= 600 ||
      (rate != null ? rate < threshold : c?.downlink > 0 && c.downlink < threshold);
    if (!weak) return original.replace('assets/video/', 'assets/video/fast/');
    return original.replace(/\/([^/]+)$/, '/lite/$1');
  }

  const mediaFallback = new WeakMap();
  function retryOriginal(el) {
    const fallback = mediaFallback.get(el);
    if (!fallback || el.getAttribute('src') !== fallback.selected || el.currentTime > 0) return false;
    mediaFallback.delete(el);
    el.src = fallback.original;
    const play = el.play();
    if (play) play.catch(err => {
      if (err.name === 'NotAllowedError') toast('请点击播放继续');
    });
    return true;
  }


  // Use the actual player for the first request so click can reuse its buffer.
  const preparedSources = new WeakMap();
  function prepareMedia(event) {
    if (!event.isPrimary || event.button !== 0 || navigator.connection?.saveData) return;
    const target = event.target.closest('[data-mv-open], [data-play-track]');
    if (!target) return;
    const video = target.hasAttribute('data-mv-open');
    if (video ? MV_STATE.openId : playerState.ready) return;
    const el = video ? $('#mvVideo') : audio;
    const item = video
      ? mvItems().find(m => m.id === target.dataset.mvOpen)
      : playerState.queue.find(t => t.id === target.dataset.playTrack);
    if (!el || !item) return;
    const src = chooseMedia(video ? item.file : item.src);
    if (!src || preparedSources.get(el) === src) return;
    preparedSources.set(el, src);
    el.preload = 'metadata';
    el.src = src;
    // A touch may turn into a scroll. Release unused media after the gesture.
    window.setTimeout(() => {
      if (video ? MV_STATE.openId : playerState.ready) return;
      if (preparedSources.get(el) !== src) return;
      preparedSources.delete(el);
      el.removeAttribute('src');
      el.load();
    }, 5000);
  }

  function startMediaSource(el, original) {
    const selected = chooseMedia(original);
    const src = el.error && preparedSources.get(el) === selected ? original : selected;
    mediaFallback.delete(el);
    if (src !== original) mediaFallback.set(el, { original, selected: src });
    el.preload = 'auto';
    const reuse = preparedSources.get(el) === src && el.getAttribute('src') === src && !el.error;
    preparedSources.delete(el);
    if (!reuse) el.src = src;
  }

  function musicCoverHTML(item) {
    if (item.cover === 'blur') {
      return `<div class="music-cover">${blurArtHTML('', 'JISOO · 2027')}<span class="music-play" aria-hidden="true">▶</span></div>`;
    }
    return `<div class="music-cover">
      <img ${coverAttributes(item.cover)} alt="JISOO《${escapeHTML(item.title)}》专辑封面" width="600" height="600" loading="lazy" decoding="async">
      <span class="music-play" aria-hidden="true">▶</span>
    </div>`;
  }

  /* ---------------------------------------------------------
     Music section
     --------------------------------------------------------- */
  // z115 · 展示升序：正式发行/发布日期最早在前；未发行或无确切日期排最后；同日稳定保留原顺序
  function dateAscStable(a, b) {
    const unreleased = (x) => /未发行|待发行|预售|即将|coming/i.test(String(x.status || ''));
    const ua = unreleased(a), ub = unreleased(b);
    if (ua !== ub) return ua ? 1 : -1;
    const key = (x) => {
      const m = /^(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})/.exec(String(x.date || '').trim());
      return m ? (+m[1] * 10000 + +m[2] * 100 + +m[3]) : null;
    };
    const ka = key(a), kb = key(b);
    if (ka == null && kb == null) return 0;
    if (ka == null) return 1;
    if (kb == null) return -1;
    return ka - kb;
  }

  function renderMusic() {
    const grid = $('#musicGrid');
    const groupStrip = $('#groupStrip');
    if (!grid && !groupStrip) return;
    const items = DATA.music.filter((item) => item.id !== 'blur');
    if (DATA.ost) items.push(DATA.ost);
    items.sort(dateAscStable);
    if (grid) grid.innerHTML = items.map((item, index) => `
      <button class="music-card reveal" type="button" style="--delay:${(index % 3) * 0.07}s" data-open-music="${escapeHTML(item.id)}" aria-label="查看《${escapeHTML(item.title)}》详情">
        ${musicCoverHTML(item)}
        <span class="music-info">
          <span class="music-type">${escapeHTML(item.type)} · ${escapeHTML(item.date)}</span>
          <span class="music-title">${escapeHTML(item.title)}</span>
          <span class="music-sub">${escapeHTML(item.date)} · ${escapeHTML(item.type)}</span>
          <span class="music-meta">${escapeHTML(item.status)} · ${item.tracks.length} 首曲目${item.tracks.some((t) => t.audio) ? ' · 可试听' : ''}</span>
          <span class="music-tags">${item.tags.map((tag) => `<span>${escapeHTML(tag)}</span>`).join('')}</span>
        </span>
      </button>
    `).join('');

    const group = DATA.group;
    if (groupStrip) {
      groupStrip.innerHTML = group ? `
      <img src="${escapeHTML(group.cover)}" alt="BLACKPINK《${escapeHTML(group.title)}》专辑封面" width="600" height="600" loading="lazy" decoding="async">
      <div>
        <span class="micro-label">${escapeHTML(group.label)} · ${escapeHTML(group.date)}</span>
        <h3>${escapeHTML(group.title)} <span>BLACKPINK</span></h3>
        <p>${escapeHTML(group.desc)}</p>
      </div>
      <a class="btn btn--sm" href="${escapeHTML(group.link)}" target="_blank" rel="noopener noreferrer">Apple Music</a>
    ` : '';
    }
    renderMVs();
  }

  /* ---------------------------------------------------------
     MV 影像档案：站内自托管播放（不提供下载）+ Supabase 播放量统计
     --------------------------------------------------------- */
  const MV_STATE = { views: null, openId: '', failed: false, bgmPaused: false };
  function mvItems() {
    return (Array.isArray(DATA.mvs) ? DATA.mvs : []).slice().sort(dateAscStable);
  }
  function mvFmtViews(n) {
    if (n == null) return '';
    if (n >= 10000) return (n / 10000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + ' 万';
    return String(n);
  }
  function mvApplyViews() {
    $$('[data-mv-views]').forEach((el) => {
      const id = el.dataset.mvViews;
      const n = MV_STATE.views && MV_STATE.views[id];
      el.textContent = n == null ? '' : `站内 ${mvFmtViews(n)} 次播放`;
    });
  }
  function mvSupa() {
    const cfg = (window.JISOO_NEWS && window.JISOO_NEWS.supabase) || {};
    return (cfg.url && cfg.anonKey) ? { url: String(cfg.url).replace(/\/+$/, ''), key: cfg.anonKey } : null;
  }
  function mvLoadViews() {
    const sup = mvSupa();
    if (!sup) return;
    // 5 分钟内复用本次会话缓存的站内播放数，避免每次进页面都打 Supabase（访问高峰时减轻源站压力）
    try {
      const raw = sessionStorage.getItem('jisoo_mv_views_v1');
      if (raw) {
        const j = JSON.parse(raw);
        if (j && j.t && Date.now() - j.t < 300000 && j.map) { MV_STATE.views = j.map; MV_STATE.failed = false; mvApplyViews(); return; }
      }
    } catch (_e) { /* ignore */ }
    fetch(`${sup.url}/rest/v1/mv_views?select=id,views`, { headers: { apikey: sup.key, Authorization: `Bearer ${sup.key}`, Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status))))
      .then((rows) => {
        const map = {};
        (Array.isArray(rows) ? rows : []).forEach((r) => { if (r && r.id) map[String(r.id)] = Number(r.views) || 0; });
        MV_STATE.views = map;
        MV_STATE.failed = false;
        try { sessionStorage.setItem('jisoo_mv_views_v1', JSON.stringify({ t: Date.now(), map })); } catch (_e) { /* ignore */ }
        mvApplyViews();
      })
      .catch(() => { MV_STATE.failed = true; });
  }
  function mvHitView(id) {
    const sup = mvSupa();
    if (!sup || !id) return;
    const sk = `jisoo_mv_viewed_${id}`;
    try { if (sessionStorage.getItem(sk)) return; sessionStorage.setItem(sk, '1'); } catch (_e) { /* ignore */ }
    fetch(`${sup.url}/rest/v1/rpc/mv_view_hit`, { method: 'POST', headers: { apikey: sup.key, Authorization: `Bearer ${sup.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: id }) })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status))))
      .then((n) => {
        const v = typeof n === 'number' ? n : Number(n);
        if (!isFinite(v)) return;
        MV_STATE.views = MV_STATE.views || {};
        MV_STATE.views[id] = v;
        mvApplyViews();
      })
      .catch(() => { /* 统计失败不影响播放 */ });
  }
  function renderMVs() {
    const grid = $('#mvGrid');
    const box = $('#mvArchive');
    const list = mvItems();
    if (!grid || !box) return;
    if (!list.length) { box.hidden = true; return; }
    box.hidden = false;
    grid.innerHTML = list.map((m, i) => `
      <article class="mv-card reveal" style="--delay:${Math.min(i, 4) * 0.05}s">
        <button class="mv-cover" type="button" data-mv-open="${escapeHTML(m.id)}" aria-label="播放 ${escapeHTML(m.title)} MV">
          <img ${coverAttributes(m.cover)} alt="${escapeHTML(m.title)} MV 封面" width="1280" height="720" loading="lazy" decoding="async">
          <span class="mv-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12z"></path></svg></span>
          <span class="mv-duration">${escapeHTML(m.duration || '')}</span>
        </button>
        <div class="mv-body">
          <span class="mv-sub">${escapeHTML(m.sub || '')}</span>
          <h3 class="mv-title">${escapeHTML(m.title)}</h3>
          <p class="mv-meta"><span>${escapeHTML(m.date || '')}</span><span data-mv-views="${escapeHTML(m.id)}"></span></p>
          ${m.youtube ? `<a class="mv-yt" href="https://www.youtube.com/watch?v=${escapeHTML(m.youtube)}" target="_blank" rel="noopener noreferrer" aria-label="在 YouTube 官方观看 ${escapeHTML(m.title)} MV">YouTube 官方观看</a>` : ''}
        </div>
      </article>
    `).join('');
    observeReveals();
    mvApplyViews();
    if (!MV_STATE.views && !MV_STATE.failed) mvLoadViews();
  }
  function mvSetLoading(on) {
    const stage = document.querySelector('#mvPlayer .mv-player-stage');
    if (!stage) return;
    const v = $('#mvVideo');
    // 首次加载（currentTime≈0）显示封面 + 白环；播放中缓冲 / 拖动进度显示纯暗底 + 白环
    const buffering = !!on && !!v && v.currentTime > 0.15;
    stage.classList.toggle('is-loading', !!on && !buffering);
    stage.classList.toggle('is-buffering', buffering);
  }
  function initMvPlayer() {
    const v = $('#mvVideo');
    if (!v) return;
    const show = () => { if (MV_STATE.openId) mvSetLoading(true); };
    const hide = () => mvSetLoading(false);
    ['loadstart', 'waiting', 'stalled', 'seeking'].forEach((e) => v.addEventListener(e, show));
    ['playing', 'canplay', 'pause', 'ended', 'error', 'emptied'].forEach((e) => v.addEventListener(e, hide));
  }
  // 打开 MV 时暂停正在播放的专辑音乐 / 背景音乐，避免两路声音叠在一起
  function mvPauseMusic() {
    MV_STATE.bgmPaused = false;
    try { if (!audio.paused && !audio.ended) audio.pause(); } catch (_e) { /* ignore */ }
    try {
      if (!bgmAudio.paused && bgm.mode === 'on') { bgmAudio.pause(); MV_STATE.bgmPaused = true; syncBgmUI(); }
    } catch (_e) { /* ignore */ }
  }
  function mvResumeMusic() {
    if (!MV_STATE.bgmPaused) return;
    MV_STATE.bgmPaused = false;
    try { if (bgm.mode === 'on' && bgmAudio.paused && !bgmAlbumBusy()) bgmPlay(); } catch (_e) { /* ignore */ }
  }
  function mvClosePlayer(keepMusicPaused) {
    const p = $('#mvPlayer');
    const v = $('#mvVideo');
    if (v) { v.onerror = null; try { v.pause(); } catch (_e) { /* ignore */ } v.removeAttribute('src'); try { v.load(); } catch (_e) { /* ignore */ } }
    if (p) { p.classList.remove('is-open'); p.setAttribute('aria-hidden', 'true'); }
    mvSetLoading(false);
    MV_STATE.openId = '';
    if (!keepMusicPaused) mvResumeMusic();
    syncBodyLock();
  }
  function openMv(id) {
    const mv = mvItems().find((m) => m.id === id);
    const p = $('#mvPlayer');
    const v = $('#mvVideo');
    if (!mv || !p || !v) return;
    if (MV_STATE.openId) mvClosePlayer(true);
    mvPauseMusic();
    $('#mvTitle').textContent = `${mv.title} · ${mv.sub || 'Official MV'}`;
    $('#mvDesc').textContent = mv.desc || '';
    $('#mvCredit').textContent = `发行日期 ${mv.date || '—'} · 时长 ${mv.duration || '—'} · 版权归 BLISSOO / 原版权方所有，仅供粉丝站内欣赏，不提供下载`;
    const ytLink = $('#mvYtLink');
    if (ytLink) {
      if (mv.youtube) {
        ytLink.href = `https://www.youtube.com/watch?v=${encodeURIComponent(mv.youtube)}`;
        ytLink.hidden = false;
      } else {
        ytLink.hidden = true;
        ytLink.removeAttribute('href');
      }
    }
    v.poster = mv.cover || '';
    v.onerror = () => {
      if (!MV_STATE.openId) return;
      if (retryOriginal(v)) return;
      // GitHub Pages 镜像不含视频文件（视频只托管在腾讯云香港主站）
      toast('视频加载失败：MV 仅托管在主站 jisooforever.click（GitHub Pages 镜像不含视频）', 3200);
    };
    const loader = p.querySelector('.mv-loader');
    if (loader) loader.style.backgroundImage = mv.cover ? `url("${mv.cover}")` : '';
    mvSetLoading(true);
    startMediaSource(v, mv.file);
    p.classList.add('is-open');
    p.setAttribute('aria-hidden', 'false');
    MV_STATE.openId = id;
    syncBodyLock();
    const pr = v.play();
    mvHitView(id);
    if (pr && pr.catch) pr.catch(() => { /* 需要用户手动点播放 */ });
    window.setTimeout(() => { const c = $('.mv-close', p); if (c) c.focus({ preventScroll: true }); }, 60);
  }

  /* ---------------------------------------------------------
     Acting section
     --------------------------------------------------------- */
  function renderDramas() {
    const grid = $('#dramaGrid');
    if (!grid) return;
    grid.innerHTML = DATA.dramas.map((drama, index) => `
      <article class="drama-card reveal" style="--delay:${index * 0.09}s">
        <button class="drama-poster" type="button" data-open-drama="${escapeHTML(drama.id)}" aria-label="查看《${escapeHTML(drama.title)}》详情">
          <img src="${escapeHTML(drama.poster)}" alt="《${escapeHTML(drama.title)}》剧照，JISOO 饰 ${escapeHTML(drama.role)}" width="1600" height="1200" style="object-position:${escapeHTML(drama.posterPos)}" loading="lazy" decoding="async">
          <span class="drama-platform">${escapeHTML(drama.platform)} · ${escapeHTML(drama.date.slice(0, 4))}</span>
          <span class="drama-play" aria-hidden="true">▶</span>
        </button>
        <div class="drama-body">
          <div class="drama-meta"><span>${escapeHTML(drama.date)}</span><span>${escapeHTML(drama.episodes)}</span><span>${escapeHTML(drama.genre)}</span></div>
          <h3>${escapeHTML(drama.title)}<small>${escapeHTML(drama.en)}</small></h3>
          <p class="drama-role">饰 ${escapeHTML(drama.role)} <i>·</i> ${escapeHTML(drama.alias)}</p>
          <p class="drama-tagline">${escapeHTML(drama.tagline)}</p>
          <p class="drama-desc">${escapeHTML(drama.desc)}</p>
          <button class="text-link" type="button" data-open-drama="${escapeHTML(drama.id)}">查看作品</button>
        </div>
      </article>
    `).join('');
  }

  /* ---------------------------------------------------------
     Gallery + lightbox
     --------------------------------------------------------- */
  const GALLERY_CATS = [
    { key: 'all', label: '全部' },
    { key: 'weibo', label: '微博' },
    { key: 'instagram', label: 'Instagram' }
  ];
  function galleryPageSize() {
    const w = window.innerWidth;
    if (w <= 480) return 12;
    if (w <= 960) return 18;
    return 36;
  }

  // Source account drives the filter: @ilovemyself_forJISOO → 微博, everything else → Instagram.
  function gallerySource(item) {
    if (item.src === 'weibo' || item.src === 'instagram') return item.src;
    return /微博|ilovemyself/i.test(item.credit || '') ? 'weibo' : 'instagram';
  }

  function galleryYearOf(item) {
    const m = /(20\d{2})\./.exec(item.sub || '');
    return m ? m[1] : '';
  }

  function galleryBySource() {
    return state.galleryFilter === 'all'
      ? DATA.gallery
      : DATA.gallery.filter((item) => gallerySource(item) === state.galleryFilter);
  }

  // 画报排序：越晚更新越靠上；同一时间（同一条微博 / 同一天）随机打散
  function galleryTsOf(item) {
    if (item && item.ts != null && isFinite(Number(item.ts))) return Number(item.ts);
    const sub = String((item && item.sub) || '');
    let m = /(20\d{2})\.(\d{1,2})\.(\d{1,2})/.exec(sub);
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]) / 1000;
    m = /(20\d{2})\.(\d{1,2})/.exec(sub);
    if (m) return Date.UTC(+m[1], +m[2] - 1, 1) / 1000;
    return 0;
  }
  function galleryOrdered(list) {
    // 每条分配一个本次浏览内固定的随机数：同一时间戳的图片每次打开随机排序，同一次浏览内顺序保持稳定
    list.forEach((item) => { if (item && item._rnd == null) item._rnd = Math.random(); });
    return list.slice().sort((a, b) => (galleryTsOf(b) - galleryTsOf(a)) || (a._rnd - b._rnd));
  }

  function visibleGallery() {
    const base = galleryBySource();
    const filtered = state.galleryYear === 'all' ? base : base.filter((item) => galleryYearOf(item) === state.galleryYear);
    return galleryOrdered(filtered);
  }

  // Immersive masonry: 4 columns on wide desktop, 3 on laptop, 2 on tablet, 1 on phone.
  function galleryColCount() {
    const w = window.innerWidth;
    if (w <= 480) return 1;
    if (w <= 960) return 2;
    if (w <= 1279) return 3;
    return 4;
  }

  // Must mirror the CSS gap of .gallery--immersive .gallery-grid
  function galleryGap() {
    const w = window.innerWidth;
    if (w <= 480) return 8;
    if (w <= 720) return 10;
    return 14;
  }

  function galleryRatio(item) {
    const parts = String(item.ratio || '1 / 1').split('/');
    const r = parts.length === 2 ? parseFloat(parts[0]) / parseFloat(parts[1]) : 1;
    return Number.isFinite(r) && r > 0 ? r : 1;
  }

  // Lightbox order follows what the eye sees on the masonry grid:
  // left → right within a row, then top → bottom. The layout is deterministic
  // (renderGallery always drops the next item into the shortest column),
  // so the full order can be replayed without rendering every tile.
  function galleryVisualOrder(list) {
    const cols = galleryColCount();
    const grid = $('#galleryGrid');
    let gridW = grid && grid.clientWidth ? grid.clientWidth : 1100;
    if (grid) {
      try {
        const cs = window.getComputedStyle(grid);
        gridW -= (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      } catch (err) { /* ignore */ }
    }
    const gap = galleryGap();
    const colW = Math.max(1, (gridW - gap * (cols - 1)) / cols);
    const units = new Array(cols).fill(0);
    const counts = new Array(cols).fill(0);
    const rowUnit = Math.max(24, colW * 0.14);
    const entries = list.map((item) => {
      let c = 0;
      for (let k = 1; k < cols; k++) if (units[k] < units[c]) c = k;
      const r = Math.max(0.2, galleryRatio(item));
      const y = colW * units[c] + counts[c] * gap;
      units[c] += 1 / r;
      counts[c] += 1;
      return { item, col: c, row: Math.round(y / rowUnit) };
    });
    entries.sort((a, b) => (a.row - b.row) || (a.col - b.col));
    return entries.map((e) => e.item);
  }

  function galleryItemHTML(item, index) {
    const raw = item.cat === 'bulk';
    return `
      <button class="gallery-item${raw ? ' is-raw' : ''}" type="button" data-gallery-index="${index}" aria-label="查看图片：${escapeHTML(item.title)}" style="aspect-ratio:${escapeHTML(item.ratio)};--i:${Math.min(index, 14)}">
        <img src="${escapeHTML(item.img)}" alt="${escapeHTML(item.title)}" style="object-position:${escapeHTML(item.pos || 'center')}" loading="lazy" decoding="async">
        <span class="gallery-cap"><span>图源 · ${escapeHTML(item.credit)}</span></span>
      </button>`;
  }

  // Fade each tile in as soon as its image is decoded (cached images resolve instantly).
  function bindGalleryTileLoad(grid) {
    $$('.gallery-item img', grid).forEach((img) => {
      const tile = img.closest('.gallery-item');
      if (!tile) return;
      const done = () => tile.classList.add('is-loaded');
      if (img.complete && img.naturalWidth) { done(); return; }
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  }

  // ---------- z112：画报单行子栏 · 年份选单（靠右 / 底部轻量浮层，选择后自动收起） ----------
  let galleryYearBackdrop = null;
  let galleryYearScroll = 0; // 年份选单打开前的滚动位置（关闭时还原，避免底层位移）
  const galleryYearHost = () => $('#galleryToolbar .gallery-toolbar-inner');
  function isGalleryYearMenuOpen() {
    const box = $('#galleryYears');
    return !!(box && box.classList.contains('is-open'));
  }
  function ensureGalleryYearBackdrop() {
    if (galleryYearBackdrop && galleryYearBackdrop.isConnected) return galleryYearBackdrop;
    galleryYearBackdrop = document.createElement('div');
    galleryYearBackdrop.id = 'galleryYearBackdrop';
    galleryYearBackdrop.className = 'gallery-year-backdrop';
    galleryYearBackdrop.hidden = true;
    galleryYearBackdrop.setAttribute('data-gallery-year-close', '');
    document.body.appendChild(galleryYearBackdrop);
    return galleryYearBackdrop;
  }
  function closeGalleryYearMenu(restoreFocus) {
    const box = $('#galleryYears');
    if (!box) return;
    const wasOpen = box.classList.contains('is-open');
    box.classList.remove('is-open');
    box.hidden = true;
    const btn = $('[data-gallery-year-toggle]');
    if (btn) {
      btn.setAttribute('aria-expanded', 'false');
      if (restoreFocus) { try { btn.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
    }
    if (galleryYearBackdrop) galleryYearBackdrop.hidden = true;
    document.body.classList.remove('gallery-year-open');
    const host = galleryYearHost();
    if (host && box.parentNode !== host) host.appendChild(box);
    if (wasOpen) {
      // 释放共享滚动锁（与灯箱 / 弹窗 / 手机抽屉同一套 is-locked 管理），并还原打开前的滚动位置
      if (typeof syncBodyLock === 'function') syncBodyLock();
      if (Math.abs((window.scrollY || 0) - galleryYearScroll) > 1) window.scrollTo({ top: galleryYearScroll, behavior: 'auto' });
    }
    return wasOpen;
  }
  function openGalleryYearMenu(keyboard) {
    const box = $('#galleryYears');
    const btn = $('[data-gallery-year-toggle]');
    if (!box || !btn || box.dataset.available !== '1') return;
    galleryYearScroll = window.scrollY || 0;
    box.hidden = false;
    box.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    const bd = ensureGalleryYearBackdrop();
    bd.hidden = false;
    document.body.classList.add('gallery-year-open');
    // 手机端：浮层与遮罩挂到 body，按底部轻量选单定位（高于主导航）
    if (window.matchMedia && window.matchMedia('(max-width: 960px)').matches) {
      document.body.appendChild(box);
      document.body.appendChild(bd);
    }
    // 复用共享 overlay / body 滚动锁：遮罩与底层不滚动，主子栏不位移，列表自身仍可滚动
    if (typeof syncBodyLock === 'function') syncBodyLock();
    // 仅键盘打开时把焦点移入选单当前项（可直接选择）；触摸 / 鼠标打开不抢焦点、不出现焦点环
    if (keyboard) {
      const first = box.querySelector('.chip.is-active') || box.querySelector('[data-gallery-year]');
      if (first) { try { first.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
    }
  }
  function toggleGalleryYearMenu(keyboard) {
    if (isGalleryYearMenuOpen()) closeGalleryYearMenu(); else openGalleryYearMenu(keyboard);
  }

  function renderGalleryFilters() {
    if (isGalleryYearMenuOpen()) closeGalleryYearMenu();
    const yearsBox = $('#galleryYears');
    const pool = galleryBySource();
    const yearCounts = new Map();
    pool.forEach((item) => { const y = galleryYearOf(item); if (y) yearCounts.set(y, (yearCounts.get(y) || 0) + 1); });
    const years = [...yearCounts.keys()].sort((a, b) => b.localeCompare(a));
    if (state.galleryYear !== 'all' && !yearCounts.has(state.galleryYear)) state.galleryYear = 'all';
    const hasYears = years.length > 1;
    const yearLabel = state.galleryYear !== 'all' ? state.galleryYear : '年份';
    // 单行：全部 / 微博 / Instagram / 年份 / 随机（不显示各来源重复数量，图集总数保留在下方计数）
    $('#galleryFilters').innerHTML = GALLERY_CATS.map((cat) => {
      const count = cat.key === 'all' ? DATA.gallery.length : DATA.gallery.filter((i) => gallerySource(i) === cat.key).length;
      if (cat.key !== 'all' && !count) return '';
      return `<button class="chip${state.galleryFilter === cat.key ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.galleryFilter === cat.key}" data-gallery-filter="${cat.key}">${cat.label}</button>`;
    }).join('') + (hasYears
      ? `<button class="chip gallery-year-btn${state.galleryYear !== 'all' ? ' is-active' : ''}" type="button" data-gallery-year-toggle aria-haspopup="listbox" aria-expanded="false" aria-controls="galleryYears" aria-label="按年份筛选">${yearLabel}</button>`
      : '') + '<button class="chip gallery-random" type="button" data-gallery-random aria-label="随机打开一张图片">随机</button>';

    if (!yearsBox) return;
    yearsBox.dataset.available = hasYears ? '1' : '0';
    yearsBox.hidden = true;
    yearsBox.classList.remove('is-open');
    if (!hasYears) { yearsBox.innerHTML = ''; return; }
    yearsBox.innerHTML = [
      `<button class="chip chip--sm${state.galleryYear === 'all' ? ' is-active' : ''}" type="button" role="option" aria-selected="${state.galleryYear === 'all'}" data-gallery-year="all">全部年份</button>`,
      ...years.map((y) => `<button class="chip chip--sm${state.galleryYear === y ? ' is-active' : ''}" type="button" role="option" aria-selected="${state.galleryYear === y}" data-gallery-year="${y}">${y}</button>`)
    ].join('');
  }

  function renderGalleryPager(page, totalPages, total) {
    const box = $('#galleryMore');
    if (!box) return;
    if (totalPages <= 1) {
      box.innerHTML = `<p class="gallery-count">共 ${total} 张</p>`;
      return;
    }
    box.innerHTML = `
      <div class="gallery-pager">
        <button class="gallery-pager-btn" type="button" data-gallery-nav="prev" aria-label="上一页" ${page <= 1 ? 'disabled' : ''}><span class="control-label" aria-hidden="true">上页</span></button>
        <span class="gallery-pager-info"><span class="gallery-pager-num"><b>${page}</b><i>/ ${totalPages}</i></span><small>共 ${total} 张 · 每页 ${galleryPageSize()} 张</small></span>
        <button class="gallery-pager-btn" type="button" data-gallery-nav="next" aria-label="下一页" ${page >= totalPages ? 'disabled' : ''}><span class="control-label" aria-hidden="true">下页</span></button>
      </div>`;
  }

  function scrollToGalleryTop() {
    const el = $('#galleryGrid');
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  let galleryPagerObserver = null;
  let galleryFloatRaf = 0;
  let galleryFloatState = { page: 1, totalPages: 1, total: 0 };

  // Overlays that cover the gallery grid: the floating pager must step aside while any of them is open.
  function galleryFloatBlocked() {
    const letter = $('#letterOverlay');
    if (letter && !letter.classList.contains('is-hidden')) return true;
    return ['#lightbox', '#lwModal', '#search', '#mobileNav', '#modal', '#mzModal', '#mvPlayer', '#fbModal', '#newsDetail', '#mzSheet', '#newsSheet'].some((sel) => isOpen(sel))
      || !!document.querySelector('#flowerRun[open]');
  }

  // Show only while the real #galleryGrid is being browsed and the official bottom pager is not near/past.
  function galleryFloatAllowed() {
    if (currentPageKey() !== 'gallery') return false;
    if (galleryFloatState.totalPages <= 1) return false;
    if (galleryFloatBlocked()) return false;
    const grid = $('#galleryGrid');
    if (!grid) return false;
    const gr = grid.getBoundingClientRect();
    if (gr.height <= 0) return false;
    const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 76;
    if (gr.top > headerH - 140) return false; // still at the top / little-world area, or first row has not been reached
    const more = $('#galleryMore');
    if (more) {
      const mr = more.getBoundingClientRect();
      if (mr.height > 0 && mr.top <= window.innerHeight - 96) return false; // close to / past the real bottom pager
    }
    return true;
  }

  function updateGalleryFloatVisibility() {
    const floatEl = $('#galleryFloat');
    if (!floatEl) return;
    const show = !floatEl.hidden && galleryFloatAllowed();
    floatEl.classList.toggle('is-tucked', !show);
    floatEl.toggleAttribute('inert', !show);
    floatEl.setAttribute('aria-hidden', show ? 'false' : 'true');
    floatEl.querySelectorAll('button, a, [tabindex]').forEach((el) => {
      if (show) el.removeAttribute('tabindex');
      else el.setAttribute('tabindex', '-1');
    });
    document.body.classList.toggle('gallery-float-visible', show);
  }
  function scheduleGalleryFloatRefresh() {
    if (galleryFloatRaf) return;
    galleryFloatRaf = window.requestAnimationFrame(() => {
      galleryFloatRaf = 0;
      updateGalleryFloatVisibility();
    });
  }
  window.JISOO_REFRESH_GALLERY_FLOAT = scheduleGalleryFloatRefresh;
  window.addEventListener('resize', scheduleGalleryFloatRefresh, { passive: true });

  function observeGalleryPager() {
    const more = $('#galleryMore');
    const grid = $('#galleryGrid');
    if (!more || !grid) return;
    if (!galleryPagerObserver) {
      galleryPagerObserver = new IntersectionObserver(() => scheduleGalleryFloatRefresh(), { threshold: [0, .01, .1, .25, .5, .75, 1] });
    }
    galleryPagerObserver.disconnect();
    galleryPagerObserver.observe(more);
    galleryPagerObserver.observe(grid);
    scheduleGalleryFloatRefresh();
  }

  function updateGalleryFloat(page, totalPages, total) {
    const floatEl = $('#galleryFloat');
    if (!floatEl) return;
    galleryFloatState = { page: Number(page) || 1, totalPages: Math.max(1, Number(totalPages) || 1), total: Number(total) || 0 };
    const isGallery = currentPageKey() === 'gallery';
    const show = isGallery && totalPages > 1;
    floatEl.hidden = !show;
    if (show) {
      const prev = $('[data-gallery-nav="prev"]', floatEl);
      const next = $('[data-gallery-nav="next"]', floatEl);
      if (prev) prev.disabled = page <= 1;
      if (next) next.disabled = page >= totalPages;
      const pEl = $('#galleryFloatPage');
      const tEl = $('#galleryFloatTotal');
      const sEl = $('#galleryFloatSub');
      if (pEl) pEl.textContent = String(page);
      if (tEl) tEl.textContent = String(totalPages);
      if (sEl) sEl.textContent = `共 ${total} 张 · 每页 ${galleryPageSize()} 张`;
    }
    updateGalleryFloatVisibility();
  }

  function renderGallery(page) {
    const grid = $('#galleryGrid');
    if (!grid) return;
    const list = visibleGallery();
    const more = $('#galleryMore');
    if (!DATA.gallery.length) {
      $('#galleryFilters').innerHTML = '';
      grid.innerHTML = `<p class="gallery-empty">画报与瞬间正在重新整理，高清图集即将上线。</p>`;
      if (more) more.innerHTML = '';
      return;
    }
    const size = galleryPageSize();
    state.galleryPageSize = size;
    const totalPages = Math.max(1, Math.ceil(list.length / size));
    let target = page == null ? state.galleryPage : page;
    target = Math.max(1, Math.min(totalPages, Number(target) || 1));
    state.galleryPage = target;
    const slice = list.slice((target - 1) * size, target * size);
    state.galleryPageItems = slice;

    const n = galleryColCount();
    state.galleryCols = n;
    const heights = Array.from({ length: n }, () => 0);
    const cols = Array.from({ length: n }, () => []);
    slice.forEach((item, i) => {
      let c = 0;
      for (let k = 1; k < n; k++) if (heights[k] < heights[c]) c = k;
      heights[c] += 1 / Math.max(0.2, galleryRatio(item));
      cols[c].push(galleryItemHTML(item, i));
    });
    grid.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
    grid.innerHTML = cols.map((items) => `<div class="gallery-col">${items.join('')}</div>`).join('');
    state.galleryGap = galleryGap();
    bindGalleryTileLoad(grid);
    renderGalleryFilters();
    renderGalleryPager(target, totalPages, list.length);
    updateGalleryFloat(target, totalPages, list.length);
    observeGalleryPager();
  }

  /* ---------------------------------------------------------
     Magazine archive（杂志页，数据源 assets/js/magazine-data.js → window.JISOO_MAGAZINE）
     --------------------------------------------------------- */
  // 同一期杂志（相同 issue）的多条内容合并为一张卡片：
  // 图片按「封面 → 内页」排序并去重，卡片统计为合并后的期数。
  let magGroupCache = { src: null, list: null, rawCount: 0 };
  function magazineItems() {
    const raw = window.JISOO_MAGAZINE || {};
    if (magGroupCache.src === raw && magGroupCache.list) return magGroupCache.list;
    const rawItems = (Array.isArray(raw.items) ? raw.items : []).filter((it) => it && Array.isArray(it.images) && it.images.length);
    const groups = new Map();
    rawItems.forEach((it) => {
      const key = it.issue ? `issue:${it.issue}` : `id:${it.id}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(it);
    });
    // 0 = 纯封面条目；1 = 封面 + 内页混排条目；2 = 内页 / 花絮 / 采访等
    const coverRank = (it) => {
      const t = String(it.title || '');
      const hasCover = /封面|封底/.test(t);
      const hasInner = /内页|花絮|采访|专访|修图|视频|幕后|Ins/.test(t);
      if (hasCover && !hasInner) return 0;
      if (hasCover) return 1;
      return 2;
    };
    const list = [];
    for (const items of groups.values()) {
      if (items.length === 1) { list.push(items[0]); continue; }
      const sorted = [...items].sort((a, b) => coverRank(a) - coverRank(b)
        || String(b.date || '').localeCompare(String(a.date || ''))
        || String(b.id).localeCompare(String(a.id)));
      const images = [];
      const seenImg = new Set();
      const descs = [];
      const summaries = [];
      const authors = [];
      let earliest = '';
      const normSeg = (s) => String(s || '').replace(/[（(]\s*(?:回顾[一二三四五六七八九十]*|[一二三四五六七八九十]+)\s*[）)]\s*$/, '').trim();
      sorted.forEach((it) => {
        const d = String(it.date || '');
        if (d && (!earliest || d < earliest)) earliest = d;
        const t = String(it.title || '');
        const issue = String(it.issue || '');
        let desc = t;
        if (issue && t.startsWith(issue)) desc = t.slice(issue.length);
        desc = desc.replace(/^[\s·\-—/]+/, '').trim();
        desc.split(/\s*\/\s*/).forEach((seg) => {
          const n = normSeg(seg);
          if (n && !descs.includes(n)) descs.push(n);
        });
        const s = String(it.summary || '').trim();
        if (s && !summaries.includes(s)) summaries.push(s);
        const m = String(it.credit || '').match(/^微博\s*(.+?)\s*·/);
        if (m) m[1].split(/\s*\/\s*/).forEach((a) => { const n = a.trim(); if (n && !authors.includes(n)) authors.push(n); });
        (it.images || []).forEach((im) => {
          if (!im || !im.img || seenImg.has(im.img)) return;
          seenImg.add(im.img);
          images.push(im);
        });
      });
      if (!images.length) continue;
      const first = sorted[0];
      const magazine = first.magazine || '杂志';
      const issue = first.issue || '';
      const descText = descs.length > 6 ? `${descs.slice(0, 6).join(' / ')} 等 ${descs.length} 项` : descs.join(' / ');
      const title = [issue, descText].filter(Boolean).join(' · ') || first.title || magazine;
      const ym = issue.match(/(?:19|20)\d{2}/);
      const date = earliest || first.date || '';
      list.push({
        id: first.id,
        magazine,
        issue,
        date,
        year: ym ? ym[0] : date.slice(0, 4),
        title,
        summary: summaries.join(' '),
        credit: authors.length ? `微博 ${authors.join(' / ')} · ${magazine}` : (first.credit || `微博 · ${magazine}`),
        sourceUrl: first.sourceUrl || '',
        postUrl: first.postUrl || '',
        cover: first.cover || images[0].img,
        images,
        merged: sorted.length
      });
    }
    list.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id).localeCompare(String(a.id)));
    magGroupCache = { src: raw, list, rawCount: rawItems.length };
    return list;
  }
  const magazineRawCount = () => (magGroupCache.list ? magGroupCache.rawCount : ((window.JISOO_MAGAZINE || {}).items || []).length);
  function visibleMagazine() {
    const list = magazineItems();
    return list.filter((it) => {
      if (state.magazineYear !== 'all' && String(it.year || (it.date || '').slice(0, 4)) !== state.magazineYear) return false;
      if (state.magazineFilter !== 'all' && (it.magazine || '杂志') !== state.magazineFilter) return false;
      return true;
    });
  }
  // 品牌筛选：杂志数量多（30+），默认只展示条目最多的前几个，其余收进「更多杂志」，移动端更紧凑
  const magBrandLimit = () => (window.matchMedia('(max-width: 640px)').matches ? 5 : 8);
  function magazineBrandChipsHTML(all) {
    const names = [...new Set(all.map((it) => it.magazine || '杂志'))].sort((a, b) => all.filter((it) => (it.magazine || '杂志') === b).length - all.filter((it) => (it.magazine || '杂志') === a).length);
    if (state.magazineFilter !== 'all' && !names.includes(state.magazineFilter)) state.magazineFilter = 'all';
    const limit = magBrandLimit();
    const open = !!state.magazineBrandsOpen;
    let shown = open ? names : names.slice(0, limit);
    if (!open && state.magazineFilter !== 'all' && !shown.includes(state.magazineFilter)) shown = [...shown, state.magazineFilter];
    const chips = [
      `<button class="chip chip--sm${state.magazineFilter === 'all' ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.magazineFilter === 'all'}" data-magazine-filter="all">全部杂志</button>`,
      ...shown.map((name) => {
        const count = all.filter((it) => (it.magazine || '杂志') === name).length;
        return `<button class="chip chip--sm${state.magazineFilter === name ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.magazineFilter === name}" data-magazine-filter="${escapeHTML(name)}">${escapeHTML(name)} <span style="opacity:.55;font-size:10px">${count}</span></button>`;
      })
    ];
    if (names.length > limit) {
      chips.push(`<button class="chip chip--sm chip--more${open ? ' is-open' : ''}" type="button" data-magazine-more aria-expanded="${open}">${open ? '收起' : `更多杂志 +${names.length - limit}`}</button>`);
    }
    return chips.join('');
  }
  function renderMagazine() {
    const grid = $('#magazineGrid');
    if (!grid) return;
    const all = magazineItems();
    const toolbar = $('#magazineToolbar');
    const filters = $('#magazineFilters');
    const yearsBox = $('#magazineYears');
    const note = $('#magazineNote');
    if (!all.length) {
      if (toolbar) toolbar.hidden = true;
      if (filters) filters.innerHTML = '';
      if (yearsBox) yearsBox.innerHTML = '';
      if (note) note.hidden = true;
      grid.innerHTML = `<div class="magazine-empty reveal">
        <span class="magazine-empty-mark" aria-hidden="true">✿</span>
        <span class="magazine-empty-kicker">MAGAZINE ARCHIVE · COMING SOON</span>
        <h3>杂志档案正在整理中</h3>
        <p>已收集的杂志封面与内页大片正在逐条筛选，确认后会在「杂志」栏目陆续上架。</p>
        <a class="btn btn--ghost" href="gallery.html">先去看看画报与瞬间</a>
      </div>`;
      return;
    }
    const yearCounts = new Map();
    all.forEach((it) => { const y = String(it.year || (it.date || '').slice(0, 4)); yearCounts.set(y, (yearCounts.get(y) || 0) + 1); });
    const years = [...yearCounts.keys()].sort((a, b) => b.localeCompare(a));
    if (state.magazineYear !== 'all' && !yearCounts.has(state.magazineYear)) state.magazineYear = 'all';
    if (yearsBox) {
      const prevScroll = yearsBox.scrollLeft;
      yearsBox.innerHTML = [
        `<button class="chip chip--sm${state.magazineYear === 'all' ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.magazineYear === 'all'}" data-magazine-year="all">全部年份 <span style="opacity:.55;font-size:10px">${all.length}</span></button>`,
        ...years.map((y) => `<button class="chip chip--sm${state.magazineYear === y ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.magazineYear === y}" data-magazine-year="${escapeHTML(y)}">${escapeHTML(y)} <span style="opacity:.55;font-size:10px">${yearCounts.get(y)}</span></button>`)
      ].join('');
      // 移动端年份条可横向滚动：重渲染后保持原来的滚动位置，避免选中项跳到屏外
      if (prevScroll) yearsBox.scrollLeft = prevScroll;
    }
    if (filters) filters.innerHTML = magazineBrandChipsHTML(all);
    if (toolbar) toolbar.hidden = false;
    if (note) {
      note.hidden = false;
      note.textContent = `共 ${all.length} 期杂志 / ${all.reduce((n, it) => n + it.images.length, 0)} 张原图（由 ${magazineRawCount()} 条微博内容按刊期合并，同一期里封面优先展示、内页在后），整理自微博 @Perisoo_小球、@逻辑画像 等公开内容（转发帖取原博原图与原文），文字为本站整理摘要，按年份分类；原图保留原始分辨率，仅作非商业粉丝展示，版权归原杂志与原权利人所有。`;
    }
    const list = visibleMagazine();
    if (!list.length) {
      grid.innerHTML = `<div class="magazine-empty reveal"><h3>这个筛选下暂时没有杂志条目</h3><p>换一个年份或杂志筛选试试。</p></div>`;
      return;
    }
    const groups = new Map();
    list.forEach((it) => {
      const y = String(it.year || (it.date || '').slice(0, 4));
      if (!groups.has(y)) groups.set(y, []);
      groups.get(y).push(it);
    });
    const sortedYears = [...groups.keys()].sort((a, b) => b.localeCompare(a));
    const cardHTML = (it) => {
      const cover = it.cover || it.images[0].img;
      const count = it.images.length;
      const meta = [it.issue, it.date].filter(Boolean).join(' · ');
      return `<article class="magazine-card reveal" data-magazine-card="${escapeHTML(it.id)}">
        <button class="magazine-cover" type="button" data-magazine-open="${escapeHTML(it.id)}" aria-label="查看《${escapeHTML(it.title || it.magazine || '杂志')}》全部 ${count} 张">
          <img src="${escapeHTML(cover)}" alt="${escapeHTML(it.title || ((it.magazine || '杂志') + ' 杂志封面'))}" loading="lazy" decoding="async">
          <span class="magazine-count">${count} 张</span>
        </button>
        <div class="magazine-body">
          <div class="magazine-top">
            <span class="magazine-name">${escapeHTML(it.magazine || '杂志')}</span>
            ${it.issue ? `<span class="magazine-issue">${escapeHTML(it.issue)}</span>` : ''}
          </div>
          <h3 class="magazine-title">${escapeHTML(it.title || '')}</h3>
          ${(it.summary || it.text) ? `<p class="magazine-text">${escapeHTML(it.summary || it.text)}</p>` : ''}
          <p class="magazine-meta">${escapeHTML([it.date, it.credit ? it.credit.replace(/^微博\s*/, '') : ''].filter(Boolean).join(' · '))}</p>
          <div class="magazine-actions">
            <button class="btn btn--ghost btn--sm" type="button" data-magazine-open="${escapeHTML(it.id)}">查看全部 ${count} 张</button>
            ${it.sourceUrl ? `<a class="magazine-src" href="${escapeHTML(it.sourceUrl)}" target="_blank" rel="noopener noreferrer">原微博</a>` : ''}
          </div>
        </div>
      </article>`;
    };
    grid.innerHTML = sortedYears.map((y) => {
      const group = groups.get(y);
      const imgTotal = group.reduce((n, it) => n + it.images.length, 0);
      return `<section class="magazine-year" data-mag-year="${escapeHTML(y)}">
        <div class="magazine-year-head reveal">
          <span class="magazine-year-num">${escapeHTML(y)}</span>
          <span class="magazine-year-sub">${group.length} 条 · 共 ${imgTotal} 张原图</span>
        </div>
        <div class="magazine-grid">${group.map(cardHTML).join('')}</div>
      </section>`;
    }).join('');
    observeReveals();
  }
  function openMagazineLightbox(id) {
    const list = visibleMagazine();
    const item = list.find((it) => String(it.id) === String(id));
    if (!item || !item.images || !item.images.length) return;
    const credit = item.credit || `${item.magazine || '杂志'}${item.issue ? ' · ' + item.issue : ''}`;
    state.lightboxList = item.images.map((im, i) => ({
      img: im.img,
      title: item.title || `${item.magazine || '杂志'} 杂志图`,
      credit: `${credit} · ${i + 1}/${item.images.length}`
    }));
    state.lightboxIndex = 0;
    const fig = $('.lb-figure');
    if (fig) fig.classList.remove('is-in-next', 'is-in-prev', 'is-out-next', 'is-out-prev');
    lbStepToken += 1;
    renderLightbox();
    preloadLightboxNeighbors();
    const lb = $('#lightbox');
    lb.classList.remove('is-single');
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    syncBodyLock();
  }

  let lbImgToken = 0;
  function renderLightbox() {
    const item = state.lightboxList[state.lightboxIndex];
    if (!item) return;
    const img = $('#lbImg');
    const lb = $('#lightbox');
    const token = ++lbImgToken;
    const reveal = () => { if (token === lbImgToken) lb.classList.remove('is-img-loading'); };
    // 切换图集（如 画报 → 杂志）时，浏览器在新图解码完成前仍会显示旧图：
    // 先隐藏图片，等新图 load / decode 完成再淡入，避免闪出上一张。
    lb.classList.add('is-img-loading');
    img.onload = reveal;
    img.onerror = reveal;
    img.src = item.img;
    img.alt = item.title;
    if (img.complete && img.naturalWidth > 0) {
      if (img.decode) img.decode().then(reveal, reveal); else reveal();
    }
    $('#lbCredit').textContent = `图源：${item.credit} · 版权归原权利人所有`;
    $('#lbCount').textContent = `${state.lightboxIndex + 1} / ${state.lightboxList.length}`;
    const save = $('#lbSave');
    if (save) {
      const file = String(item.img).split('/').pop() || 'jisoo.webp';
      save.setAttribute('href', item.img);
      // 跨域图片由浏览器单独打开，避免离开当前图集。
      if (item.brandPhoto && new URL(item.img, location.href).origin !== location.origin) {
        save.target = '_blank';
        save.rel = 'noopener noreferrer';
        save.title = '打开原图';
      } else {
        save.removeAttribute('target');
        save.removeAttribute('rel');
        save.title = '保存图片';
      }
      save.setAttribute('aria-label', save.title);
      const label = save.querySelector('.control-label');
      if (label) label.textContent = save.target === '_blank' ? '原图' : '保存';
      save.setAttribute('download', file);
    }
  }

  let lbSwapTimer = null;
  // Keeps decoded neighbours referenced so opening / stepping through the lightbox never re-downloads them.
  const lbPreloads = new Map();
  function lbPreload(src) {
    if (!src) return null;
    let img = lbPreloads.get(src);
    if (!img) {
      img = new Image();
      img.decoding = 'async';
      img.src = src;
      lbPreloads.set(src, img);
      if (lbPreloads.size > 30) {
        const oldest = lbPreloads.keys().next().value;
        if (oldest !== src) lbPreloads.delete(oldest);
      }
    }
    return img;
  }
  function preloadLightboxNeighbors() {
    const len = state.lightboxList.length;
    if (len < 2) return;
    const network = navigator.connection;
    if (network && (network.saveData || /2g$/.test(network.effectiveType))) return;
    const neighbors = window.innerWidth <= 760 ? [1, -1] : [1, -1, 2, -2];
    neighbors.forEach((offset) => {
      const item = state.lightboxList[(state.lightboxIndex + offset + len) % len];
      if (item) lbPreload(item.img);
    });
  }
  // Resolves true only when the target image is actually decoded; resolves false after a short
  // grace period so a slow / not-yet-loaded neighbour never causes a blank or repeated slide.
  function lbImageReady(item) {
    return new Promise((resolve) => {
      const src = item.img;
      let pre = lbPreloads.get(src);
      if (pre && pre.complete && !(pre.naturalWidth > 0)) lbPreloads.delete(src); // earlier attempt failed → retry
      if (!pre || (pre.complete && !(pre.naturalWidth > 0))) pre = lbPreload(src);
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        pre.removeEventListener('load', onLoad);
        pre.removeEventListener('error', onError);
        resolve(ok);
      };
      const onLoad = () => finish(pre.naturalWidth > 0);
      const onError = () => finish(false);
      const timer = window.setTimeout(() => finish(false), 180);
      pre.addEventListener('load', onLoad);
      pre.addEventListener('error', onError);
      if (pre.complete && pre.naturalWidth > 0) finish(true);
    });
  }
  function openLightbox(index) {
    const base = state.galleryPageItems.length ? state.galleryPageItems : visibleGallery();
    if (!base.length) return;
    const clicked = base[((index % base.length) + base.length) % base.length];
    state.lightboxList = galleryVisualOrder(base);
    const at = state.lightboxList.indexOf(clicked);
    state.lightboxIndex = at >= 0 ? at : 0;
    const fig = $('.lb-figure');
    if (fig) fig.classList.remove('is-in-next', 'is-in-prev', 'is-out-next', 'is-out-prev');
    lbStepToken += 1;
    renderLightbox();
    preloadLightboxNeighbors();
    const lb = $('#lightbox');
    lb.classList.remove('is-single');
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    syncBodyLock();
  }
  // 首页小画框 / 关于区小照片：单张模式打开当前照片（无上下翻页；点照片或空白关闭）
  function openFigureLightbox(fig) {
    if (!fig) return;
    const img = fig.querySelector('img');
    if (!img || !img.getAttribute('src')) return;
    const cap = (fig.querySelector('figcaption')?.textContent || '').trim();
    const credit = fig.dataset.credit || `JISOO ARCHIVE${cap ? ' · ' + cap : ''}`;
    const item = { img: img.getAttribute('src'), title: img.alt || cap || 'JISOO', credit };
    state.lightboxList = [item];
    state.lightboxIndex = 0;
    const figEl = $('.lb-figure');
    if (figEl) figEl.classList.remove('is-in-next', 'is-in-prev', 'is-out-next', 'is-out-prev');
    lbStepToken += 1;
    renderLightbox();
    const lb = $('#lightbox');
    lb.classList.add('is-open', 'is-single');
    lb.setAttribute('aria-hidden', 'false');
    syncBodyLock();
  }
  function closeLightbox() {
    window.clearTimeout(lbSwapTimer);
    lbStepToken += 1;
    const lb = $('#lightbox');
    lb.classList.remove('is-open', 'is-single');
    lb.setAttribute('aria-hidden', 'true');
    syncBodyLock();
  }
  // Soft-navigation cleanup: close the shared lightbox without moving scroll or focus.
  function closeLightboxSilent() {
    window.clearTimeout(lbSwapTimer);
    lbStepToken += 1;
    const lb = $('#lightbox');
    if (!lb) return;
    lb.classList.remove('is-open', 'is-single');
    lb.setAttribute('aria-hidden', 'true');
  }
  function goLightbox(nextIndex, delta) {
    const fig = $('.lb-figure');
    const dir = delta > 0 ? 'next' : 'prev';
    if (!fig || reduceMotion) {
      state.lightboxIndex = nextIndex;
      renderLightbox();
      preloadLightboxNeighbors();
      return;
    }
    window.clearTimeout(lbSwapTimer);
    state.lightboxIndex = nextIndex;
    fig.classList.remove('is-in-next', 'is-in-prev', `is-out-${dir}`);
    void fig.offsetWidth;
    fig.classList.add(`is-out-${dir}`);
    let swapped = false;
    const swap = () => {
      if (swapped) return;
      swapped = true;
      window.clearTimeout(lbSwapTimer);
      renderLightbox();
      preloadLightboxNeighbors();
      fig.classList.remove(`is-out-${dir}`);
      void fig.offsetWidth;
      fig.classList.add(`is-in-${dir}`);
      lbSwapTimer = window.setTimeout(() => fig.classList.remove(`is-in-${dir}`), 480);
    };
    // The outgoing slide plays for ~150ms, then the already-decoded image slides in.
    lbSwapTimer = window.setTimeout(swap, 150);
  }
  let lbStepToken = 0;
  function stepLightbox(delta) {
    const list = state.lightboxList;
    if (list.length < 2) return;
    const len = list.length;
    const nextIndex = (state.lightboxIndex + delta + len) % len;
    const item = list[nextIndex];
    if (!item) return;
    const token = ++lbStepToken;
    // If the next image is not ready yet: keep the current image, play no transition,
    // and show a short "please wait" toast (again on every extra tap).
    lbImageReady(item).then((ok) => {
      if (token !== lbStepToken || !isOpen('#lightbox')) return;
      if (!ok) { toast('请等待图片加载', 2000); return; }
      goLightbox(nextIndex, delta);
    });
  }
  // 归档页（杂志等）复用画报同一套大图灯箱：相同的滑入滑出动画、相邻图预加载、触屏滑动、
  // 键盘 ←/→、保存按钮与页码；items: [{ img, title, credit }]
  window.JISOO_ARCHIVE_LIGHTBOX = {
    open(items, index) {
      const list = (Array.isArray(items) ? items : []).filter((x) => x && x.img);
      if (!list.length) return;
      state.lightboxList = list;
      state.lightboxIndex = Math.max(0, Math.min(list.length - 1, Number(index) || 0));
      const fig = $('.lb-figure');
      if (fig) fig.classList.remove('is-in-next', 'is-in-prev', 'is-out-next', 'is-out-prev');
      lbStepToken += 1;
      renderLightbox();
      preloadLightboxNeighbors();
      const lb = $('#lightbox');
      lb.classList.remove('is-single');
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
      syncBodyLock();
    }
  };

  /* ---------------------------------------------------------
     News（年表「详细」视图：历史归档 + 审核通过的采集动态，统一模型）
     --------------------------------------------------------- */
  const NEWS_CATS = ['全部', '音乐', '舞台', '影视', '时尚', '荣誉', '活动'];
  let newsCats = NEWS_CATS.slice();

  function renderFeaturedNews() {
    const item = DATA.newsFeatured;
    const box = $('#featuredNews');
    if (!box) return;
    box.innerHTML = `
      <article class="featured-news">
        <div class="featured-news-art">
          ${blurArtHTML('', 'JISOO · THE 1ST STUDIO ALBUM')}
          <span class="news-date-tag">${escapeHTML(item.date)} · ${escapeHTML(item.badge)}</span>
        </div>
        <div class="featured-news-copy">
          <div class="featured-news-meta">
            <span class="tag tag--hot">${escapeHTML(item.badge)}</span>
            <span class="tag tag--cat">${escapeHTML(item.cat)}</span>
            <span class="date">${escapeHTML(item.date)}</span>
          </div>
          <h3>${escapeHTML(item.title)}</h3>
          <p>${escapeHTML(item.body)}</p>
          <div class="featured-news-actions">
            <a class="btn btn--light" href="https://blissoo.lnk.to/blur" target="_blank" rel="noopener noreferrer">官网预购 BLUR</a>
            <button class="btn btn--ghost-light" type="button" data-open-music="blur">查看发行档案</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderNewsFilters() {
    const box = $('#newsFilters');
    if (!box) return;
    box.innerHTML = newsCats.map((cat) => `
      <button class="chip${state.newsFilter === cat ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.newsFilter === cat}" data-news-filter="${cat}">${cat}</button>
    `).join('');
  }

  // 摘要里去掉裸链接（官方频道 / 社媒 URL 等），避免卡片正文出现一长串网址；原文入口仍保留在「查看原文」
  function nwCleanSummary(s) {
    return String(s || '')
      .replace(/https?:\/\/\S+/gi, ' ')
      .replace(/(?:^|\s)www\.\S+/gi, ' ')
      .replace(/\s*[/|｜·,，、]\s*(?=\s|$)/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function renderNews() {
    const grid = $('#newsGrid');
    if (!grid) return;
    const all = (NW && NW.items && NW.items.length) ? NW.items : nwSort((DATA.news || []).map(nwNormLegacy));
    // 分类按当前实际内容动态生成（历史「活动」已统一为「公开行程」；没有内容的分类不显示）
    const present = [];
    NW.TABS.slice(1).forEach((c) => { if (all.some((it) => it.category === c)) present.push(c); });
    newsCats = ['全部'].concat(present);
    if (!newsCats.includes(state.newsFilter)) state.newsFilter = '全部';
    renderNewsFilters();
    const list = state.newsFilter === '全部' ? all : all.filter((it) => it.category === state.newsFilter);
    if (!list.length) {
      grid.innerHTML = `<p class="search-empty" style="grid-column:1/-1">这个分类下暂时没有新动态。</p>`;
      return;
    }
    grid.innerHTML = list.map((it) => {
      const isLive = it.origin === 'live';
      const dateTxt = isLive ? nwDateStr(it.publishedMs, NW_TZ.cn) : (it.legacyDate || '');
      const thumb = it.cover
        ? `<div class="news-thumb"><img src="${escapeHTML(it.cover)}" alt="${escapeHTML(it.title)}" width="400" height="400" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>`
        : `<div class="news-thumb news-thumb--text"><b>${escapeHTML(it.thumbTitle || it.category || 'JISOO')}</b><span>${escapeHTML(it.thumbSub || (isLive ? it.sourceName : 'JISOO ARCHIVE'))}</span></div>`;
      const links = isLive ? (it.url ? [{ label: '查看原文', url: it.url }] : []) : (it.refs || []).map((r) => ({ label: r.name, url: r.url }));
      const sumTxt = nwCleanSummary(it.summary);
      return `
        <article class="news-card" data-news-id="${escapeHTML(it.id)}">
          ${thumb}
          <div class="news-card-body">
            <div class="news-meta">
              <span class="date">${escapeHTML(dateTxt)}</span>
              <span class="tag tag--light">${escapeHTML(it.category)}</span>
            </div>
            <h3>${escapeHTML(it.title)}</h3>
            ${sumTxt ? `<p>${escapeHTML(sumTxt)}</p>` : ''}
            ${links.length ? `<div class="news-links">${links.map((l) => `<a href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)}</a>`).join('')}</div>` : ''}
          </div>
        </article>
      `;
    }).join('');
  }

  function renderOfficialStrip() {
    const box = $('#officialStrip');
    if (!box) return;
    box.innerHTML = `
      <div>
        <span class="micro-label">FOLLOW THE OFFICIAL</span>
        <h3>想第一时间收到她的消息？</h3>
        <p>本站只做整理与归档，最快、最准确的第一手动态，永远在她的官方账号与 BLISSOO 公告里。</p>
      </div>
      <div class="official-links">
        ${DATA.links.map((link) => `<a class="official-link" href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer"><i>${escapeHTML(link.icon)}</i>${escapeHTML(link.label)} <small>${escapeHTML(link.handle)}</small></a>`).join('')}
      </div>
    `;
  }

  function renderFooterLinks() {
    const box = $('#footerLinks');
    if (!box) return;
    box.innerHTML = DATA.links.map((link) => `<a href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(link.label)} <small>${escapeHTML(link.handle)}</small></a>`).join('');
  }

  /* ---------------------------------------------------------
     Timeline
     --------------------------------------------------------- */
  /* ----- Timeline hover popover: rich detail card for each event ----- */
  // Which "详细" news entries belong to a timeline node (key = "YYYY.MM.DD" or "YYYY.MM").
  const TIMELINE_RELATED = {
    '1995.01.03': ['n-birth-1995'],
    '2011.07': ['n-yg-trainee-2011'],
    '2012.05.04': ['n-mystery-girl-2012'],
    '2013.01.15': ['n-kimjisoo-2013'],
    '2013.01.19': ['n-preview2-2013'],
    '2014.10.21': ['n-epik-mv-2014'],
    '2014.11.18': ['n-hisuhyun-mv-2014'],
    '2015.01.16': ['n-samsonite-2015'],
    '2015.04.02': ['n-nikon-2015'],
    '2015.05.23': ['n-producer-2015'],
    '2015.08.07': ['n-angelstone-2015'],
    '2015.08.26': ['n-smart-2015'],
    '2016.03.18': ['n-lg-2016'],
    '2016.08.06': ['n-debut-poster-2016'],
    '2026.02.09': ['n-pokemon-2026'],
    '2016.09.04': ['n-mc-first'],
    '2017.02.05': ['n-mc-fixed'],
    '2017.10.01': ['n-superconcert'],
    '2017.11.27': ['n-parttime'],
    '2018.02.04': ['n-mc-out'],
    '2018.07.14': ['n-quiz'],
    '2018.09.18': ['n-coach'],
    '2019.06': ['n-cartier-cover'],
    '2019.06.22': ['n-arthdal'],
    '2019.08.19': ['n-dior-popup'],
    '2019.09.17': ['n-burberry'],
    '2019.12': ['n-diorbeauty'],
    '2020.07': ['n-dior-muse'],
    '2020.08': ['n-snowdrop-cast'],
    '2021.03.06': ['n-dior'],
    '2021.12.18': ['n-snowdrop'],
    '2022.05.25': ['n-cartier'],
    '2022.09': ['n-sda2022'],
    '2023.01.03': ['n-youtube'],
    '2023.03.31': ['n-me'],
    '2023.11.29': ['n-mama2023'],
    '2024.01.06': ['n-gda2024'],
    '2024.02.21': ['n-blissoo'],
    '2025.01.29': ['n-warner'],
    '2025.02.04': ['n-fanmeeting'],
    '2025.02.07': ['n-newtopia'],
    '2025.02.14': ['n-amortage'],
    '2025.07.23': ['n-omniscient'],
    '2025.10.02': ['n-sda2025'],
    '2025.10.10': ['n-eyesclosed'],
    '2026.03.06': ['n8'],
    '2026.04.23': ['n7'],
    '2026.05.04': ['n-metgala'],
    '2026.05.28': ['n-salomon'],
    '2026.09.04': ['n6'],
    '2026.10.08': ['n5'],
    '2026.10.30': ['n4'],
    '2026.11.06': ['n-wme'],
    '2026.11.20': ['n3'],
    '2026.12.24': ['n0', 'n1'],
    '2026.12.25': ['n1', 'n-sbs-daejeon-day2-2026', 'n-jisoo-redcarpet-look-2026'],
    '2027.01.03': ['n0']
  };

  function timelineCategory(item) {
    // z110 新增的带 sources + 明确 cat 的年表节点：优先按真实 cat 映射，避免旧关键词误标；旧条目（无 sources）保持原逻辑。
    if (Array.isArray(item.sources) && item.sources.length && item.cat) {
      const explicit = { life: '历程', fashion: '时尚', acting: '影视', awards: '荣誉', host: '舞台', music: '音乐' }[item.cat];
      if (explicit) return explicit;
    }
    const t = `${item.title} ${item.text || ''}`;
    if (/奖|勋章|一位|获奖|荣誉/.test(t)) return '荣誉';
    if (/剧|电影|出演|客串|开播|上映|演员|演技|Netflix|雪滴花|乌托邦|订阅男友|全知读者|阿斯达|非正规职|意外的Q|女主角/.test(t)) return '影视';
    if (/Dior|Cartier|Burberry|Coach|时装|Met Gala|Salomon|杂志|品牌|大使|缪斯|封面/.test(t)) return '时尚';
    if (/主持|MC|歌谣|舞台|Coachella|演唱会|Showcase|巡演/.test(t)) return '舞台';
    if (/专辑|单曲|先行曲|主题曲|音乐|唱片|音源|曲|歌|预售|MAMA|金唱片/.test(t)) return '音乐';
    if (/签约|成立|开设|活动|见面会|生日|YouTube/.test(t)) return '活动';
    return '历程';
  }

  const tlTip = $('#tlTip');
  const tipState = { key: '', pinned: false, anchor: null, hoverNode: null, pendingNode: null, mode: 'hover', timer: 0, hideTimer: 0, raf: 0, lastX: 0, lastY: 0, w: 0, h: 0, maxH: 0, left: -1, top: -1 };
  // 触屏手势起点：用于区分「轻点打开悬浮窗」与「滑动页面」，减少误触
  let tlTouchStart = null;
  const tipCanHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const tipIsTouch = () => window.matchMedia('(hover: none), (pointer: coarse)').matches;
  // 年表悬浮判定范围：只在年份 / 日期 / 标题 / 正文的实际文字行附近（外扩 6px）触发，不再用整块 50% 宽 + 内边距的隐形热区
  let tlHitCache = new WeakMap();
  function tlHitRects(node) {
    let rects = tlHitCache.get(node);
    if (rects) return rects;
    rects = [];
    ['.tl-year', '.tl-date', '.tl-title', '.tl-text'].forEach((sel) => {
      const el = node.querySelector(sel);
      if (!el) return;
      try {
        const range = document.createRange();
        range.selectNodeContents(el);
        const list = range.getClientRects();
        for (let i = 0; i < list.length; i++) {
          const r = list[i];
          if (r.width > 1 && r.height > 1) rects.push(r);
        }
      } catch (err) { /* ignore */ }
    });
    if (!rects.length) rects.push(node.getBoundingClientRect());
    tlHitCache.set(node, rects);
    return rects;
  }
  function tlPointNear(node, x, y, pad) {
    const rects = tlHitRects(node);
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return true;
    }
    return false;
  }
  const timelineKeyOf = (item) => `${item.year}.${item.date}.${item.title}`;

  function timelineTipHTML(item) {
    const related = (TIMELINE_RELATED[`${item.year}.${item.date}`] || [])
      .map((id) => DATA.news.find((n) => n.id === id))
      .filter(Boolean);
    const cat = timelineCategory(item);
    const dateLabel = String(item.date).split('.').join(' · ');
    // Touch devices tap nodes instead of hovering: point them at other years rather than at a mouse.
    const footText = tipIsTouch()
      ? '点击其他年份的节点，看看都发生了什么；向下滑动页面或点右上角 × 可关闭。'
      : (related.length ? '点击图文卡片，跳到「详细」年表并定位这条动态。' : '把鼠标移到其它年份的节点，看看那一天还发生了什么。');
    return `
      <div class="tl-tip-head">
        <span class="tl-tip-year">${escapeHTML(item.year)}</span>
        <span class="tl-tip-date">${escapeHTML(dateLabel)}</span>
        <span class="tl-tip-cat">${escapeHTML(cat)}${item.future ? ' · 即将发生' : ''}</span>
        <button class="tl-tip-close" type="button" data-tip-close aria-label="关闭悬浮窗" title="关闭">×</button>
      </div>
      <h4 class="tl-tip-title">${escapeHTML(item.title)}</h4>
      <p class="tl-tip-text">${escapeHTML(item.text)}</p>
      ${Array.isArray(item.sources) && item.sources.length ? `<div class="tl-tip-sources">
        <div class="tl-tip-label">来源 · ${item.sources.length}</div>
        <div class="tl-tip-src-list">${item.sources.map((src) => `<a href="${escapeHTML(src.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(src.label)}</a>`).join('')}</div>
      </div>` : ''}
      ${related.length ? `<div class="tl-tip-news">
        <div class="tl-tip-label">同期图文档案 · ${related.length} 条</div>
        ${related.map((n) => `<button class="tl-tip-news-item" type="button" data-tip-news="${escapeHTML(n.id)}"><b>${escapeHTML(n.title)}</b><p>${escapeHTML(n.body)}</p><span>${escapeHTML(n.date)} · ${escapeHTML(n.cat)} · 查看完整档案</span></button>`).join('')}
      </div>` : (Array.isArray(item.sources) && item.sources.length ? '' : `<div class="tl-tip-empty">这条记录暂无扩展图文档案；切到「详细」模式，可以浏览 ${DATA.news.length} 条带图动态与来源链接。</div>`)}
      <div class="tl-tip-foot">${footText}</div>
    `;
  }

  // The card is measured once per content change (never inside the pointer-move path), so
  // following the cursor only writes a composited transform — no layout reads in the hot loop.
  function measureTimelineTip() {
    if (!tlTip) return;
    const prev = tlTip.style.transform;
    tlTip.style.maxHeight = '';
    tlTip.style.transform = 'translate3d(-9999px, 0, 0)';
    const rect = tlTip.getBoundingClientRect();
    tipState.w = rect.width || 382;
    tipState.h = rect.height || 220;
    tipState.maxH = 0;
    tipState.left = -1;
    tipState.top = -1;
    tlTip.style.transform = prev || 'translate3d(-9999px, 0, 0)';
  }

  // Keeps the card next to the cursor (flipping sides / shrinking to the roomier
  // side when space runs out) or anchored below / above the node for keyboard + touch.
  function placeTimelineTip(x, y, anchor) {
    if (!tlTip) return;
    const pad = 12;
    const gap = 18;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!tipState.w || !tipState.h) measureTimelineTip();
    const tw = tipState.w || 382;
    const natural = tipState.h || 220;
    let th = tipState.maxH ? Math.min(natural, tipState.maxH) : natural;
    let left;
    let top;
    let wantMax = 0;
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      left = r.left + r.width / 2 - tw / 2;
      const below = vh - r.bottom - 10 - pad;
      const above = r.top - 10 - pad;
      if (natural <= below || below >= above) {
        top = r.bottom + 10;
        if (natural > below) wantMax = Math.max(160, below);
      } else {
        wantMax = Math.max(160, above);
        th = Math.min(natural, wantMax);
        top = r.top - 10 - th;
      }
    } else {
      left = x + gap;
      if (left + tw > vw - pad) left = x - tw - gap;
      const below = vh - y - gap - pad;
      const above = y - gap - pad;
      const preferBelow = below >= Math.min(natural, 240) || below >= above;
      const avail = Math.max(160, preferBelow ? below : above);
      if (natural > avail) wantMax = Math.min(Math.min(vh * 0.64, 480), avail);
      th = wantMax ? Math.min(natural, wantMax) : (tipState.maxH ? Math.min(natural, tipState.maxH) : natural);
      top = preferBelow ? y + gap : y - th - gap;
    }
    // Only touch max-height when it really changes (quantised) so moving the mouse never reflows the card.
    wantMax = wantMax ? Math.floor(wantMax / 8) * 8 : 0;
    const curMax = tipState.maxH;
    const shouldApply = (wantMax === 0 && curMax !== 0) || (wantMax > 0 && (curMax === 0 || Math.abs(wantMax - curMax) >= 24));
    if (shouldApply) {
      tipState.maxH = wantMax;
      tlTip.style.maxHeight = wantMax ? `${wantMax}px` : '';
      th = wantMax ? Math.min(natural, wantMax) : natural;
      if (!anchor) {
        const below = vh - y - gap - pad;
        const above = y - gap - pad;
        const preferBelow = below >= Math.min(natural, 240) || below >= above;
        top = preferBelow ? y + gap : y - th - gap;
      }
    }
    left = Math.max(pad, Math.min(vw - tw - pad, left));
    top = Math.max(pad, Math.min(vh - th - pad, top));
    const nx = Math.round(left);
    const ny = Math.round(top);
    if (nx !== tipState.left || ny !== tipState.top) {
      tipState.left = nx;
      tipState.top = ny;
      tlTip.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
    }
  }

  function scheduleTipPlace() {
    if (tipState.raf) return;
    tipState.raf = window.requestAnimationFrame(() => {
      tipState.raf = 0;
      if (tlTip && tlTip.classList.contains('is-open') && tipState.mode === 'hover') placeTimelineTip(tipState.lastX, tipState.lastY, null);
    });
  }

  function showTimelineTip(item, anchor, x, y, mode) {
    if (!tlTip) return;
    const key = timelineKeyOf(item);
    if (tipState.key !== key) {
      tlTip.innerHTML = timelineTipHTML(item);
      tipState.key = key;
      tlTip.scrollTop = 0;
      measureTimelineTip();
    }
    if (tipState.anchor && tipState.anchor !== anchor) tipState.anchor.classList.remove('is-tip-on');
    tipState.anchor = anchor || null;
    if (anchor) tipState.hoverNode = null;
    tipState.mode = mode || (anchor ? 'pin' : 'hover');
    if (anchor) anchor.classList.add('is-tip-on');
    tlTip.classList.add('is-open');
    // 悬停模式不拦截鼠标（悬浮窗跟随光标、不遮挡下方条目）；固定 / 键盘聚焦模式可交互
    tlTip.classList.toggle('is-hover', tipState.mode === 'hover');
    tlTip.setAttribute('aria-hidden', 'false');
    const foot = tlTip.querySelector('.tl-tip-foot');
    if (foot) {
      const hasNews = !!tlTip.querySelector('.tl-tip-news');
      if (tipIsTouch()) foot.textContent = '点击其他年份的节点，看看都发生了什么；向下滑动页面或点右上角 × 可关闭。';
      else if (tipState.mode === 'hover') foot.textContent = hasNews ? '点击条目可固定悬浮窗，再点图文卡片查看完整档案。' : '把鼠标移到其它年份的节点，看看那一天还发生了什么；点击条目可固定悬浮窗。';
      else foot.textContent = hasNews ? '点击图文卡片，跳到「详细」年表并定位这条动态；点右上角 × 或空白处关闭。' : '点右上角 × 或空白处关闭。';
    }
    placeTimelineTip(x, y, anchor);
  }

  function hideTimelineTip(force) {
    if (!tlTip) return;
    if (tipState.pinned && !force) return;
    if (force) tipState.pinned = false;
    window.clearTimeout(tipState.timer);
    tipState.timer = 0;
    if (tipState.raf) { window.cancelAnimationFrame(tipState.raf); tipState.raf = 0; }
    tlTip.classList.remove('is-open');
    tlTip.classList.remove('is-hover');
    tlTip.setAttribute('aria-hidden', 'true');
    if (tipState.anchor) tipState.anchor.classList.remove('is-tip-on');
    tipState.anchor = null;
    tipState.hoverNode = null;
    tipState.pendingNode = null;
    tipState.key = '';
    tipState.left = -1;
    tipState.top = -1;
    tipState.maxH = 0;
  }

  // Locate a detailed archive card even when a category filter or pagination hides it:
  // reset the timeline detail filter, or expand the paginated news feed to include the target index.
  function revealNewsCard(id) {
    let card = document.querySelector(`[data-news-id="${id}"]`);
    if (card) return card;
    if ($('#newsGrid')) {
      state.newsFilter = '全部';
      renderNews();
      card = document.querySelector(`[data-news-id="${id}"]`);
      if (card) return card;
    }
    if ($('#newsPageGrid')) {
      const list = NW.items || [];
      const idx = list.findIndex((x) => x.id === id || (x.mergedIds || []).indexOf(id) !== -1);
      if (idx >= 0) {
        NW.state.tab = '全部'; NW.state.source = 'all'; NW.state.date = 'all'; NW.state.kw = ''; NW.state.sort = 'desc';
        NW.state.shown = Math.max(NW.state.shown || 0, idx + 1, NW.PAGE());
        nwRenderAll();
        card = document.querySelector(`[data-news-id="${id}"]`);
      }
    }
    return card;
  }
  function openNewsInTimeline(id) {
    hideTimelineTip(true);
    const focusCard = () => window.setTimeout(() => {
      setTimelineView('detail', false);
      const card = revealNewsCard(id);
      if (!card) return;
      card.classList.add('is-flash');
      card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      window.setTimeout(() => card.classList.remove('is-flash'), 2600);
    }, currentPageKey() === 'timeline' ? 60 : 320);
    if (currentPageKey() !== 'timeline') navigateTo('timeline.html', focusCard);
    else focusCard();
  }

  const TL_CATS = [
    { key: 'all', label: '全部' },
    { key: 'music', label: '音乐' },
    { key: 'acting', label: '影视' },
    { key: 'fashion', label: '时尚' },
    { key: 'awards', label: '荣誉' },
    { key: 'host', label: '主持综艺' },
    { key: 'life', label: '个人' }
  ];
  // 按当前分类 / 里程碑开关过滤年表，保留原始索引（data-tl-index 指向 DATA.timeline）
  function tlFiltered() {
    return DATA.timeline
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => (state.tlCat === 'all' || item.cat === state.tlCat) && (!state.tlMs || !!item.ms));
  }
  function renderTimelineFilters() {
    const box = $('#tlCatFilters');
    if (!box) return;
    const pool = DATA.timeline.filter((it) => !state.tlMs || it.ms);
    box.innerHTML = TL_CATS.map((c) => {
      const count = c.key === 'all' ? pool.length : pool.filter((it) => it.cat === c.key).length;
      if (c.key !== 'all' && !count) return '';
      return `<button class="chip chip--sm${state.tlCat === c.key ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.tlCat === c.key}" data-tl-cat="${c.key}">${c.label} <span style="opacity:.55;font-size:10px">${count}</span></button>`;
    }).join('');
    const toggle = $('#tlMsToggle');
    if (toggle) {
      toggle.classList.toggle('is-active', !!state.tlMs);
      toggle.setAttribute('aria-pressed', state.tlMs ? 'true' : 'false');
      toggle.textContent = state.tlMs ? '只看里程碑 ✓' : '只看里程碑';
    }
  }
  function renderTimeline() {
    const box = $('#timelineList');
    if (!box) return;
    renderTimelineFilters();
    const list = tlFiltered();
    box.innerHTML = list.length ? list.map(({ item, index }, pos) => `
      <div class="tl-item reveal${item.future ? ' tl-item--future' : ''}" style="--delay:${Math.min(pos, 4) * 0.04}s" data-tl-index="${index}" tabindex="0" aria-describedby="tlTip">
        <div class="tl-year">${escapeHTML(item.year)}</div>
        <div class="tl-date">${escapeHTML(item.date)}</div>
        <h3 class="tl-title">${escapeHTML(item.title)}</h3>
        <p class="tl-text">${escapeHTML(item.text)}</p>
      </div>
    `).join('') : `<p class="tl-empty">这个筛选下暂时没有条目，<button class="tl-empty-reset" type="button" data-tl-reset>查看全部年表</button></p>`;
    const simpleCount = $('[data-tl-count="simple"]');
    if (simpleCount) simpleCount.textContent = String(DATA.timeline.length);
    const detailCount = $('[data-tl-count="detail"]');
    if (detailCount) detailCount.textContent = String((NW && NW.items && NW.items.length) ? NW.items.length : DATA.news.length);
    renderTimelineYears();
    observeReveals();
  }

  /* ---------- 时间线：年份快速定位（左侧吸顶 / 移动端横向条） ---------- */
  function tlYearOffset() {
    const h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 76;
    const yearNav = $('#tlYears');
    const horizontal = yearNav && getComputedStyle(yearNav).flexDirection === 'row';
    return h + (horizontal ? yearNav.offsetHeight + 18 : 26);
  }
  function tlYearButtons() { return $$('#tlYears [data-tl-year]'); }
  function renderTimelineYears() {
    const box = $('#tlYears');
    if (!box) return;
    const counts = {};
    tlFiltered().forEach(({ item }) => { const y = String(item.year); counts[y] = (counts[y] || 0) + 1; });
    const years = Object.keys(counts);
    const hasPreDebut = years.some((y) => Number(y) <= 2015);
    const hasDebutOrLater = years.some((y) => Number(y) > 2015);
    let sepDone = false;
    box.innerHTML = years.map((y) => {
      let sep = '';
      if (hasPreDebut && hasDebutOrLater && !sepDone && Number(y) > 2015) {
        sep = '<div class="tl-year-sep" role="presentation" aria-hidden="true"><span>出道前</span></div>';
        sepDone = true;
      }
      return sep + `<button type="button" class="tl-year-btn" data-tl-year="${escapeHTML(y)}" aria-label="跳到 ${escapeHTML(y)} 年"><span class="tl-year-txt">${escapeHTML(y)}<small>${counts[y]}</small></span></button>`;
    }).join('');
    const list = $('#timelineList');
    box.hidden = !!(list && list.hidden) || !years.length;
    tlSyncYearActive(true);
  }
  function tlScrollToYear(year) {
    const list = $('#timelineList');
    if (!list) return;
    const target = $$('.tl-item', list).find((el) => {
      const d = DATA.timeline[Number(el.dataset.tlIndex)];
      return d && String(d.year) === String(year);
    });
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - tlYearOffset();
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
  }
  function tlSyncYearActive(force) {
    const box = $('#tlYears');
    const list = $('#timelineList');
    if (!box || box.hidden || !list || list.hidden) return;
    const items = $$('.tl-item', list);
    if (!items.length) return;
    const line = tlYearOffset() + 12;
    let activeYear = '';
    for (const el of items) {
      if (el.getBoundingClientRect().top <= line) {
        const d = DATA.timeline[Number(el.dataset.tlIndex)];
        if (d) activeYear = String(d.year);
      } else break;
    }
    if (!activeYear) {
      const first = items.length ? DATA.timeline[Number(items[0].dataset.tlIndex)] : null;
      activeYear = first ? String(first.year) : '';
    }
    let changed = false;
    tlYearButtons().forEach((btn) => {
      const on = btn.dataset.tlYear === activeYear;
      if (btn.classList.contains('is-active') !== on) {
        btn.classList.toggle('is-active', on);
        if (on) btn.setAttribute('aria-current', 'true'); else btn.removeAttribute('aria-current');
        changed = true;
      }
    });
    if (changed || force) {
      const active = box.querySelector('.tl-year-btn.is-active');
      if (!active) return;
      if (box.scrollWidth > box.clientWidth + 4) {
        // 手机端：横向年份条，高亮项居中（既有行为不变）
        const left = active.offsetLeft - (box.clientWidth - active.offsetWidth) / 2;
        box.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? 'auto' : 'smooth' });
      } else if (box.scrollHeight > box.clientHeight + 4) {
        // 桌面端：年份栏内部纵向滚动；仅当高亮项不在可视范围时轻量滚动索引栏，不牵动主页面
        const ar = active.getBoundingClientRect();
        const br = box.getBoundingClientRect();
        if (ar.top < br.top + 2 || ar.bottom > br.bottom - 2) {
          const relTop = ar.top - br.top + box.scrollTop;
          const target = Math.max(0, Math.min(box.scrollHeight - box.clientHeight, relTop - (box.clientHeight - ar.height) / 2));
          box.scrollTo({ top: target, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      }
    }
  }

  // 时间线页：精简（时间轴）/ 详细（带图消息档案）切换
  function setTimelineView(view, persist = true) {
    const list = $('#timelineList');
    const detail = $('#timelineDetail');
    if (!list || !detail) return;
    hideTimelineTip(true);
    const isDetail = view === 'detail';
    state.timelineView = isDetail ? 'detail' : 'simple';
    list.hidden = isDetail;
    const yearsNav = $('#tlYears');
    if (yearsNav) yearsNav.hidden = isDetail;
    const tlFilters = $('#timelineFilters');
    if (tlFilters) tlFilters.hidden = isDetail;
    detail.hidden = !isDetail;
    $$('[data-timeline-view]').forEach((btn) => {
      const on = btn.dataset.timelineView === state.timelineView;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    if (isDetail) {
      if (tlLitObserver) tlLitObserver.disconnect();
      renderFeaturedNews();
      renderNews();
      renderOfficialStrip();
    } else {
      observeTimelineLit();
      tlSyncYearActive(true);
    }
    observeReveals();
    refreshScrollUI();
    if (persist) {
      try { localStorage.setItem('jisoo_timeline_view', state.timelineView); } catch (err) { /* ignore */ }
    }
  }

  /* ---------------------------------------------------------
     Home focus events (data.js → events): countdowns, status, KST / UTC+8
     --------------------------------------------------------- */
  const KST_MS = 9 * 3600000;
  const EV_DAY_MS = 86400000;
  function kstParts(ms) { const d = new Date(ms + KST_MS); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes() }; }
  function kstDateKey(ms) { const p = kstParts(ms); return `${p.y}-${pad2(p.m)}-${pad2(p.d)}`; }
  function parseEventTime(value) {
    const str = String(value || '');
    if (/T/.test(str)) return new Date(str).getTime();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], 0, 0, 0) - KST_MS;
    return new Date(str).getTime();
  }
  function kstDayStart(ms) { const p = kstParts(ms); return Date.UTC(p.y, p.m - 1, p.d, 0, 0, 0) - KST_MS; }
  function kstDayEnd(ms) { return kstDayStart(ms) + EV_DAY_MS; }
  // 倒计时唯一口径：按精确剩余时间拆成 天 / 时 / 分 / 秒
  function evRemain(now, target) {
    const diff = Math.max(0, target - now);
    const days = Math.floor(diff / 86400000);
    let rest = diff - days * 86400000;
    const hours = Math.floor(rest / 3600000); rest -= hours * 3600000;
    const minutes = Math.floor(rest / 60000); rest -= minutes * 60000;
    const seconds = Math.floor(rest / 1000);
    return { diff, days, hours, minutes, seconds };
  }
  // D-N 徽标、文字「还有 N 天」与倒计时 DAYS 使用同一口径（向下取整；不足 1 天记 D-1）
  function evDayBadge(now, target) {
    const diff = target - now;
    if (diff <= 0) return 'TODAY';
    const d = Math.floor(diff / 86400000);
    return `D-${d >= 1 ? d : 1}`;
  }
  function evRemainText(rem) {
    if (rem.days >= 1) return `还有 ${rem.days} 天 ${rem.hours} 小时`;
    if (rem.hours >= 1) return `还有 ${rem.hours} 小时 ${rem.minutes} 分钟`;
    return `还有 ${Math.max(1, rem.minutes)} 分钟`;
  }
  function eventList() { return Array.isArray(DATA.events) ? DATA.events.filter((e) => e && e.id) : []; }
  function eventById(id) { return eventList().find((e) => e.id === id) || null; }

  // 生日：目标永远是「下一个 1 月 3 日 00:00 KST」；1 月 3 日当天算「今日活动」，1 月 4 日起自动滚到下一岁。
  function birthdayTarget(ev, now) {
    const p = kstParts(now);
    let target = Date.UTC(p.y, (ev.month || 1) - 1, ev.day || 3, 0, 0, 0) - KST_MS;
    if (now >= kstDayEnd(target)) target = Date.UTC(p.y + 1, (ev.month || 1) - 1, ev.day || 3, 0, 0, 0) - KST_MS;
    return target;
  }

  function eventState(ev, now) {
    const todayKey = kstDateKey(now);
    if (ev.kind === 'birthday') {
      const target = birthdayTarget(ev, now);
      const isToday = todayKey === kstDateKey(target);
      return {
        phase: isToday ? 'today' : 'upcoming',
        statusText: isToday ? ev.status.today : ev.status.before,
        badge: isToday ? 'TODAY' : evDayBadge(now, target),
        target: isToday ? 0 : target,
        start: target,
        end: kstDayEnd(target)
      };
    }
    const start = parseEventTime(ev.date);
    const startKey = kstDateKey(start);
    // 仅公布日期的活动（如专辑发行）以 KST 当日 23:59 作为结束，当天都算「今日发行 / 今日活动」
    const end = (ev.endOfDay || ev.precision === 'date') ? kstDayEnd(start) : start;
    if (now < start) {
      let statusText = ev.status.before || ev.status.upcoming || '即将开始';
      if (ev.status.upcoming && ev.presaleFrom) {
        statusText = now >= parseEventTime(ev.presaleFrom) ? (ev.status.before || statusText) : ev.status.upcoming;
      }
      const sameDay = todayKey === startKey;
      return {
        phase: sameDay ? 'today' : 'upcoming',
        statusText: sameDay ? ev.status.today : statusText,
        badge: sameDay ? 'TODAY' : evDayBadge(now, start),
        target: start, start, end
      };
    }
    if (ev.id === 'party') {
      return { phase: 'scheduled', statusText: '预定开场时间已到 · 详情见活动方', badge: 'KST', target: 0, start, end };
    }
    if (now < end) {
      return { phase: 'live', statusText: ev.status.today || ev.status.live || '今日活动', badge: ev.kind === 'album' ? 'TODAY' : 'LIVE', target: 0, start, end };
    }
    return { phase: 'after', statusText: ev.status.after || '已结束', badge: ev.status.after || '已结束', target: 0, start, end };
  }

  function eventTimeLine(ev) {
    if (ev.kind === 'birthday') return { main: '01.03', sub: `${ev.since || 1995} · 每年 1 月 3 日` };
    if (ev.precision === 'datetime') {
      const t = parseEventTime(ev.date);
      const k = kstParts(t);
      const bj = new Date(t + 8 * 3600000);
      return { main: `${k.y}.${pad2(k.m)}.${pad2(k.d)} ${pad2(k.hh)}:${pad2(k.mm)}`, sub: `KST · 北京时间 ${pad2(bj.getUTCHours())}:${pad2(bj.getUTCMinutes())}${ev.place ? ' · ' + ev.place : ''}` };
    }
    const p = kstParts(parseEventTime(ev.date));
    return { main: `${p.y}.${pad2(p.m)}.${pad2(p.d)}`, sub: ev.kind === 'album' ? 'KST · 发行日期（官方仅公布日期）' : 'KST' };
  }

  function eventActionsHTML(ev, st, mini) {
    const ghost = mini ? 'btn--ghost' : 'btn--ghost-light';
    const solid = mini ? 'btn--primary' : 'btn--light';
    const link = (l, cls) => `<a class="btn ${cls} btn--sm" href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)}</a>`;
    const btns = [];
    const primary = (ev.links || [])[0];
    const released = st.phase === 'after' || (ev.kind === 'album' && (st.phase === 'live' || st.phase === 'today'));
    if (released) {
      if (ev.kind === 'album') {
        btns.push(`<button class="btn ${solid} btn--sm" type="button" data-open-music="${escapeHTML(ev.albumId || ev.id)}">查看作品</button>`);
        if (ev.listen) btns.push(link(ev.listen, ghost));
      } else if (primary) {
        btns.push(link(primary, ghost));
      }
    } else if (primary) {
      btns.push(link(primary, solid));
    }
    if (ev.id === 'party') btns.push(link({ label: '活动方公告', url: 'https://www.makestar.com/product/23305' }, ghost));
    const src = ev.source;
    if (src && (!primary || src.url !== primary.url)) btns.push(link({ label: `来源 · ${src.label}`, url: src.url }, ghost));
    return btns.join('');
  }

  const DAY_START = Date.parse('2027-01-02T23:00:00+08:00');
  const DAY_END = Date.parse('2027-01-03T23:00:00+08:00');
  const DAY_KEY = 'jisoo_day_' + kstDateKey(DAY_START);
  const dayActive = now => now >= DAY_START && now < DAY_END;
  const dayFlags = new Set();
  function markDay(flag) {
    const key = DAY_KEY + flag;
    const known = dayFlags.has(flag);
    dayFlags.add(flag);
    try {
      if (localStorage.getItem(key)) return true;
      localStorage.setItem(key, '1');
    } catch (_) { /* in-memory fallback */ }
    return known;
  }
  // Public references only. Images require separate clearance.
  const birthdayStories = [
    [2026, '和 103 位粉丝吃火锅', '1 月 3 日，智秀邀请 103 位抽选粉丝到海底捞庆生。除了热腾腾的火锅，她还准备了礼物和抽奖，和大家一起过生日。', [
      ['BLACKPINK · Weverse','https://weverse.io/blackpink/media/4-217410540'], ['智秀 · Instagram','https://www.instagram.com/p/DTC2tsZCciH/'], ['CNA · 转载自 8days','https://www.channelnewsasia.com/lifestyle/entertainment/blackpink-jisoo-31st-birthday-haidilao-party-5827946']]],
    [2025, '迟来的粉色生日写真', '因韩国国民哀悼期，生日内容延期公开。智秀于 1 月 7 日分享粉色写真。BLACKPINK 和 BLISSOO 在北京时间 1 月 7 日 23 时前后送上祝福，海报上的 1 月 3 日是生日纪念日期。', [
      ['智秀 · Instagram','https://www.instagram.com/p/DEh5vKTzDt2/'], ['BLACKPINK · X','https://x.com/blackpink/status/1876645255207854521'], ['BLISSOO · X','https://x.com/officialblissoo/status/1876644971048247756'], ['延期公告 · Weverse','https://weverse.io/blackpink/notice/24561']]],
    [2024, '生日限定四格相框', 'Life4Cuts 推出与智秀合作的生日限定相框。1 月 3 日，智秀在 Instagram 分享生日照。她在微博的感谢文有 1 月 4 日的转载记录，原帖日期尚未核实。', [
      ['BLACKPINK · Weverse','https://weverse.io/blackpink/media/1-132425326'], ['Life4Cuts','https://twitter.com/life4cuts_kr/status/1742401956780572737'], ['智秀 · Instagram','https://www.instagram.com/p/C1oDERWpYhN/'], ['微博转载','https://blackpink.cafe/jisoo-on-weibo-11/']]],
    [2023, '从伦敦寄来的第一支 vlog', '韩国时间 1 月 3 日零点，智秀开通个人 YouTube 频道，发布首支伦敦 vlog，并宣布将频道收益用于捐赠。她还分享了 Hello Kitty 主题生日照。', [
      ['YG FAMILY · X','https://x.com/ygent_official/status/1609927540784893954'], ['Soompi','https://www.soompi.com/article/1561211wpp/watch-blackpinks-jisoo-opens-youtube-channel-to-ring-in-her-birthday-to-donate-all-proceeds'], ['SBS 新闻','https://news.sbs.co.kr/amp/news.amp?news_id=N1007030462'], ['Koreaboo','https://www.koreaboo.com/news/blackpink-jisoo-hello-kitty-birthday-message-favorite-celebrity-instagram/']]],
    [2022, '相册里的小智秀', '1 月 3 日，智秀在个人 Instagram 分享童年照片，感谢粉丝一路陪伴。YG 也发布了这一年的生日海报。', [
      ['YG LIFE','https://yg-life.com/archives/171968?lang=en'], ['童年照报道','https://www.sisamagazine.co.kr/article/422210']]],
    [2021, 'Jennie 送来的蛋糕', '1 月 3 日，智秀晒出收到的礼物和 Jennie 送给她的特别蛋糕，向送来生日祝福的人表达感谢。', [
      ['YG LIFE','https://yg-life.com/archives/163779?lang=en'], ['Real Sound','https://realsound.jp/2021/01/post-686274.html'], ['Koreaboo','https://www.koreaboo.com/news/blackpink-jennie-jisoo-birthday-cake-made-funny/']]],
    [2020, '大阪舞台上的惊喜', '1 月 3 日，智秀在个人社交账号感谢大家的祝福。第二天，1 月 4 日，大阪京瓷巨蛋演出现场的粉丝又为她送上庆生惊喜。', [
      ['智秀 · Instagram','https://www.instagram.com/p/B6-brkqJmXy/'], ['YG LIFE','https://yg-life.com/archives/145268?lang=en'], ['Billboard JAPAN','https://www.billboard-japan.com/d_news/detail/83619/2']]],
    [2019, '紫色的生日祝福', '这一年，YG 用一张紫色主题的单人海报，为智秀送上生日祝福。', [
      ['YG LIFE','https://yg-life.com/archives/126636?lang=en'], ['YG LIFE · 生日记录','https://yg-life.com/archives/126693?lang=en']]],
    [2018, '弘大站的生日应援', '1 月 3 日，智秀通过 BLACKPINK 官方 Instagram 分享在首尔弘大站粉丝生日应援屏前的合影并致谢。', [
      ['TopStarNews · 转存','https://www.topstarnews.net/news/articleView.html?idxno=343268'], ['Allkpop','https://www.allkpop.com/article/2018/01/black-pinks-jisoo-thanks-fans-for-the-birthday-wishes']]],
    [2017, '出道后的第一个生日', '1 月 3 日，智秀通过 BLACKPINK 官方 Instagram 感谢粉丝的祝福、礼物与来信。YG 也在生日当天发布了 STAFF REPORT。', [
      ['YG FAMILY','https://www.ygfamily.com/ko/news/notice/3320'], ['YG LIFE','https://yg-life.com/archives/84742?lang=en'], ['StarNews','https://www.starnewskorea.com/music/2017/01/03/2017010321394102051']]]
  ];


  let closeDayArchive = null;
  function openDayArchive(opener) {
    if (!dayActive(Date.now()) || closeDayArchive || !opener.isConnected) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'day-archive';
    dialog.setAttribute('aria-labelledby', 'day-heading');
    dialog.innerHTML = '<header><h2 id="day-heading">往年生日回顾</h2><button type="button" aria-label="关闭回顾" autofocus>×</button></header>'
      + '<div class="day-years" role="group" aria-label="纪念年份">'
      + birthdayStories.map(([year]) => '<button type="button" data-year="' + year + '">' + year + '</button>').join('')
      + '</div><div class="day-pages" tabindex="0"></div>';
    document.body.append(dialog);
    document.documentElement.classList.add('day-reading');
    const pages = $('.day-pages', dialog);
    function close() {
      dialog.close();
      dialog.remove();
      document.documentElement.classList.remove('day-reading');
      closeDayArchive = null;
      if (opener.isConnected) opener.focus({ preventScroll:true });
    }
    closeDayArchive = close;
    function selectYear(year) {
      if (!dayActive(Date.now())) { close(); updateCountdowns(); return; }
      const [, title, story, sources] = birthdayStories.find(row => row[0] === year);
      $$('[data-year]', dialog).forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.year === year)));
      const links = sources.map(([label, url]) => '<a href="' + escapeHTML(url) + '" rel="noopener noreferrer" target="_blank">' + escapeHTML(label) + '</a>').join('');
      pages.innerHTML = '<article><span>' + year + '　·　01.03</span><h3>' + escapeHTML(title) + '</h3><p>' + escapeHTML(story)
        + '</p><div class="day-sources">' + links + '</div></article>';
      pages.scrollTop = 0;
    }
    dialog.onclick = e => {
      const year = e.target.closest('[data-year]');
      if (year) selectYear(+year.dataset.year);
      else if (e.target.closest('header button')) close();
    };
    dialog.oncancel = e => { e.preventDefault(); close(); };
    dialog.onkeydown = e => e.stopPropagation();
    selectYear(2026);
    if (dialog.isConnected) dialog.showModal();
  }

  // Birthday decoration is mounted only within the exact birthday window.
  function dayDecor() {
    const layer = document.createElement('div');
    layer.className = 'bdv-decor';
    layer.setAttribute('aria-hidden', 'true');
    [['bdv-star','4%','12%'],['bdv-star','17%','68%'],['bdv-star','44%','9%'],['bdv-star','61%','24%'],['bdv-petal','3%','44%'],['bdv-petal','38%','86%'],['bdv-petal','93%','52%']].forEach(([kind,left,top]) => {
      const n = document.createElement('span');
      n.className = kind; n.style.left = left; n.style.top = top;
      if (kind === 'bdv-star') n.textContent = '✦';
      layer.appendChild(n);
    });
    return layer;
  }
  function dayBurst() {
    if (!dayActive(Date.now()) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    $('.bdv-burst')?.remove();
    const layer = document.createElement('div');
    layer.className = 'bdv-burst';
    layer.setAttribute('aria-hidden','true');
    const colors = ['#f5d38c','#e59a99','#a63a4d','#fff0d4','#d88f8e','#c94f62'];
    for (let i=0; i<22; i++) {
      const n = document.createElement('i');
      const type = i<8?'bdv-confetti':i<16?'bdv-petal-fall':'bdv-spark';
      n.className = type;
      if (type === 'bdv-spark') n.textContent = '✦';
      const x = 8 + (i*37)%84, y = i<8 ? 72 : i<16 ? 8 : 50;
      const dx = ((i%2)?1:-1)*(15+(i%5)*4);
      const dy = i<8 ? -(35+(i%4)*7) : i<16 ? 74 : -(20+(i%5)*8);
      const w = i<16 ? 7+(i%3)*3 : 14+(i%3)*4;
      n.style.cssText = '--x:'+x+'%;--y:'+y+'%;--dx:'+dx+'vw;--dy:'+dy+'vh;--rot:'+((i%2?1:-1)*(160+(i%5)*60))+'deg;--w:'+w+'px;--h:'+(i<8?w*1.7:w)+'px;--c:'+colors[i%colors.length]+';--d:'+(i%4*22)+'ms';
      layer.appendChild(n);
    }
    document.body.appendChild(layer);
    window.setTimeout(() => layer.remove(), 1600);
  }

  function dayCard() {
    return `<article class="day-card">
      <div class="bdv-portrait-wrap" aria-hidden="true"><img class="bdv-portrait" src="assets/img/birthday/jisoo-2026-birthday-portrait.jpg" alt="" loading="eager" decoding="async"></div>
      <span class="bdv-portrait-caption">往年生日回顾 · 2026.01.03</span>
      <div class="day-copy">
        <span>✦　2027 · BIRTHDAY EDITION</span>
        <h2>HAPPY<br>JISOO DAY</h2>
        <strong>智秀，生日快乐！</strong>
        <p>愿你永远自由、快乐，被爱包围。</p>
      </div>
      <div class="day-wish">
        <span class="bdv-cake-wrap" aria-hidden="true"><img class="bdv-cake" src="assets/img/birthday/jisoo-day-103-cake.webp" alt="" loading="eager" decoding="async"><i class="bdv-flame"></i><i class="bdv-flame"></i><i class="bdv-flame"></i></span>
        <button type="button" class="btn btn--primary">点亮生日蛋糕</button>
        <strong role="status"></strong>
      </div>
      <button type="button" class="day-history" aria-haspopup="dialog">往年生日回顾（2017–2026）</button>
    </article>`;
  }
  function bindDay(grid) {
    const card = $('.day-card', grid);
    const button = $('.day-wish button', card);
    const history = $('.day-history', card);
    card.appendChild(dayDecor());
    const ribbon = $('.day-ribbon', grid);
    if (ribbon) ribbon.appendChild(dayDecor());
    history.onclick = () => openDayArchive(history);
    function light(animate) {
      card.classList.add('is-lit');
      const message = $('[role=status]', card);
      message.textContent = '心愿已点亮，智秀生日快乐！';
      if (animate || document.activeElement === button) {
        message.tabIndex = -1;
        message.focus({ preventScroll: true });
      }
      button.hidden = true;
      if (animate) dayBurst();
    }
    if (dayTrack) light(false);
    else button.addEventListener('click', () => {
      if (!dayActive(Date.now()) || dayTrack) return;
      const repeat = markDay(':lit');
      startDayTrack();
      light(!repeat);
    }, { once: true });
    // A new visit keeps the visual wish but can light again to opt in to music.
    if (!dayTrack) {
      let lit = dayFlags.has(':lit');
      try { lit ||= !!localStorage.getItem(DAY_KEY + ':lit'); } catch (_) {}
      if (lit) {
        card.classList.add('is-lit');
        button.textContent = '再次点亮生日蛋糕';
        $('[role=status]', card).textContent = '心愿已点亮，智秀生日快乐！';
      }
    }
    if (!markDay(':seen')) card.classList.add('day-arrive');
  }
  function homeEvents(now) {
    return eventList().filter(ev => {
      if (ev.id === 'birthday') return now < DAY_END;
      if (ev.id === 'party') return now < kstDayEnd(parseEventTime(ev.date));
      return true;
    });
  }


  function renderNow() {
    if (closeDayArchive) closeDayArchive();
    const grid = $('#nowGrid');
    if (!grid) return;
    const now = Date.now();
    const active = dayActive(now);
    const events = homeEvents(now);
    const focusLost = grid.contains(document.activeElement);
    grid.dataset.events = events.map(e => e.id).join(',') + active;
    grid.classList.toggle('day-grid', active);
    grid.classList.toggle('single-event', events.length === 1);
    grid.closest('.now').hidden = !events.length;
    const main = active ? eventById('birthday') : events.find((e) => e.main) || events[0];
    if (!main) { grid.innerHTML = ''; return; }
    const side = events.filter((e) => e !== main);
    const t = eventTimeLine(main);
    const mainHTML = `<article class="now-card now-card--album now-card--main reveal" data-event="${escapeHTML(main.id)}">
        <div class="now-card-top">
          <span class="micro-label">${escapeHTML(main.label || 'UPCOMING')}</span>
          <span class="status-pill" data-ev-status>${escapeHTML(main.status.before || '')}</span>
        </div>
        <div class="now-card-main">
          <div>
            <p class="now-kicker">${escapeHTML(main.kicker || '')}</p>
            <h2 class="now-title${main.scriptTitle ? ' now-title--script' : ''}">${escapeHTML(main.title)}</h2>
            <p class="now-date">${escapeHTML(t.main)} <span>${escapeHTML(t.sub)}</span></p>
          </div>
          <div class="blur-orb" aria-hidden="true"><span></span><span></span><span></span></div>
        </div>
        <div class="now-bottom">
          <div class="countdown" data-ev-countdown="big" aria-live="off"><span class="cd-unit"><b data-cd="d">--</b><span>DAYS</span></span><span class="cd-unit"><b data-cd="h">--</b><span>HRS</span></span><span class="cd-unit"><b data-cd="m">--</b><span>MIN</span></span><span class="cd-unit"><b data-cd="s">--</b><span>SEC</span></span></div>
          <div class="now-actions" data-ev-actions></div>
        </div>
        <div class="now-meta">
          <span class="now-state" data-ev-state></span>
          <span class="now-note">${escapeHTML(main.note || '')}</span>
          ${main.source ? `<span class="now-source">来源：${escapeHTML(main.source.label)}</span>` : ''}
        </div>
      </article>`;
    const sideHTML = side.length ? `<div class="now-side">${side.map((ev, i) => {
      const tt = eventTimeLine(ev);
      return `<article class="now-mini now-mini--${escapeHTML(ev.kind || 'event')} reveal" style="--delay:${(0.08 + i * 0.06).toFixed(2)}s" data-event="${escapeHTML(ev.id)}">
        <div class="now-mini-head">
          <span class="micro-label">${escapeHTML(ev.label || '')}</span>
          <span class="status-pill status-pill--ink" data-ev-badge>--</span>
        </div>
        <h3 class="now-mini-title">${escapeHTML(ev.title)}</h3>
        <p class="now-mini-kicker">${escapeHTML(ev.kicker || '')}</p>
        <p class="now-mini-date">${escapeHTML(tt.main)} <span>${escapeHTML(tt.sub)}</span></p>
        <div class="countdown now-mini-countdown" data-ev-countdown="big" aria-live="off"><span class="cd-unit"><b data-cd="d">--</b><span>DAYS</span></span><span class="cd-unit"><b data-cd="h">--</b><span>HRS</span></span><span class="cd-unit"><b data-cd="m">--</b><span>MIN</span></span><span class="cd-unit"><b data-cd="s">--</b><span>SEC</span></span></div>
        <div class="now-mini-foot">
          <span class="now-mini-state" data-ev-state></span>
          <div class="now-mini-actions" data-ev-actions></div>
        </div>
      </article>`;
    }).join('')}</div>` : '';
    grid.innerHTML = active
      ? '<div class="day-ribbon">✦　✿　 HAPPY JISOO DAY · 01.03 　✿　✦</div>' + dayCard() + sideHTML
      : mainHTML + sideHTML;
    if (active) bindDay(grid);
    if (focusLost) { grid.tabIndex = -1; grid.focus({ preventScroll: true }); }
    updateCountdowns();
    observeReveals();
  }

  // Each digit lives in its own span; only digits that actually change get the
  // slot-style "roll in" animation, so the countdown never snaps harshly.
  function setCdNumber(el, value) {
    if (!el) return;
    const str = String(value);
    if (el.dataset.cdVal === str) return;
    el.dataset.cdVal = str;
    const chars = Array.from(str);
    if (el.children.length !== chars.length) {
      el.innerHTML = chars.map((ch) => `<span class="cd-d">${escapeHTML(ch)}</span>`).join('');
      return;
    }
    chars.forEach((ch, i) => {
      const span = el.children[i];
      if (span.textContent === ch) return;
      span.textContent = ch;
      span.classList.remove('is-tick');
      void span.offsetWidth;
      span.style.animationDelay = `${i * 45}ms`;
      span.classList.add('is-tick');
    });
  }

  function updateCountdowns() {
    const now = Date.now();
    if (!dayActive(now)) {
      if (closeDayArchive) closeDayArchive();
      $('.bdv-burst')?.remove();
      if (dayTrack) endDayTrack();
    }
    const grid = $('#nowGrid');
    if (grid && grid.dataset.events !== homeEvents(now).map(e => e.id).join(',') + dayActive(now)) {
      renderNow();
      return;
    }
    $$('[data-event]').forEach((card) => {
      const ev = eventById(card.dataset.event);
      if (!ev) return;
      const st = eventState(ev, now);
      const mini = !card.classList.contains('now-card');
      card.dataset.phase = st.phase;
      card.classList.toggle('is-ended', st.phase === 'after');
      card.classList.toggle('is-today', st.phase === 'today' || st.phase === 'live');
      const statusEl = $('[data-ev-status]', card);
      if (statusEl) statusEl.textContent = st.statusText;
      const badgeEl = $('[data-ev-badge]', card);
      if (badgeEl) badgeEl.textContent = st.badge;
      const stateEl = $('[data-ev-state]', card);
      if (stateEl) {
        if (st.phase === 'scheduled') stateEl.textContent = st.statusText;
        else if (ev.kind === 'birthday' && st.phase === 'today') stateEl.textContent = 'HAPPY JISOO DAY · 今天是智秀的生日';
        else if (ev.kind === 'album' && st.phase === 'after') stateEl.textContent = '已正式发行';
        else if (st.phase === 'today') stateEl.textContent = '就是今天';
        else if (st.phase === 'live') stateEl.textContent = ev.kind === 'album' ? '今日发行' : '正在进行';
        else if (st.phase === 'after') stateEl.textContent = '活动已结束';
        else stateEl.textContent = st.target ? evRemainText(evRemain(now, st.target)) : '';
      }
      const cd = $('[data-ev-countdown]', card);
      if (cd) {
        const show = !!st.target && st.target > now;
        cd.hidden = !show;
        if (show) {
          const rem = evRemain(now, st.target);
          setCdNumber($('[data-cd="d"]', cd), String(rem.days).padStart(2, '0'));
          setCdNumber($('[data-cd="h"]', cd), pad2(rem.hours));
          setCdNumber($('[data-cd="m"]', cd), pad2(rem.minutes));
          setCdNumber($('[data-cd="s"]', cd), pad2(rem.seconds));
        }
      }
      const act = $('[data-ev-actions]', card);
      if (act && act.dataset.phase !== st.phase) {
        act.dataset.phase = st.phase;
        act.innerHTML = eventActionsHTML(ev, st, mini);
      }
    });
  }

  /* ---------------------------------------------------------
     Modal: music / drama details
     --------------------------------------------------------- */
  const modal = $('#modal');
  const modalContent = $('#modalContent');

  function videoBlockHTML(bvid, label) {
    const safeBvid = encodeURIComponent(bvid);
    return `
      <div class="video-frame">
        <iframe src="https://player.bilibili.com/player.html?bvid=${safeBvid}&page=1&high_quality=1&danmaku=0&autoplay=0" title="${escapeHTML(label)}" scrolling="no" frameborder="0" allowfullscreen loading="lazy"></iframe>
      </div>
      <div class="video-note">
        <span>视频来自 Bilibili 公开内容 · 版权归原版权方所有</span>
        <a href="https://www.bilibili.com/video/${safeBvid}" target="_blank" rel="noopener noreferrer">在 Bilibili 打开</a>
      </div>
    `;
  }

  function openModal(html) {
    modalContent.innerHTML = html;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    const panel = $('.modal-panel', modal);
    if (panel) panel.scrollTop = 0;
    syncBodyLock();
    window.setTimeout(() => {
      const closeBtn = $('.modal-close', modal);
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }, 60);
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    syncBodyLock();
    window.setTimeout(() => {
      if (!modal.classList.contains('is-open')) modalContent.innerHTML = '';
    }, 380);
  }

  // 专辑 / 单曲：合并原有链接与平台入口，按平台去重（重复 Apple Music 只留一个，保留全部不同平台与原链接）
  function musicAlbumLinks(item) {
    const q = encodeURIComponent(`JISOO ${item.title}`);
    const orig = Array.isArray(item.links) ? item.links : [];
    const apple = orig.find((l) => /music\.apple\.com/.test(l.url || ''));
    const spotify = orig.find((l) => /open\.spotify\.com/.test(l.url || ''));
    const ytm = orig.find((l) => /music\.youtube\.com/.test(l.url || ''));
    const melon = orig.find((l) => /melon\.com/.test(l.url || ''));
    const platforms = [
      { key: 'spotify', label: 'Spotify', url: spotify ? spotify.url : `https://open.spotify.com/search/${q}` },
      { key: 'apple', label: 'Apple Music', url: apple ? apple.url : `https://music.apple.com/us/search?term=${q}` },
      { key: 'ytm', label: 'YouTube Music', url: ytm ? ytm.url : `https://music.youtube.com/search?q=${q}` },
      { key: 'melon', label: 'Melon', url: melon ? melon.url : `https://www.melon.com/search/total/index.htm?q=${q}` }
    ];
    const used = new Set();
    const out = [];
    const add = (link, key) => {
      const url = link.url || '';
      const id = key || url;
      if (!url || used.has(id) || used.has(url)) return;
      used.add(id); used.add(url);
      out.push(link);
    };
    // 原有链接优先，保留其原标签与原地址（含原 Apple Music 专辑 / 艺人页）
    orig.forEach((l) => add(l, /music\.apple\.com/.test(l.url || '') ? 'apple'
      : /open\.spotify\.com/.test(l.url || '') ? 'spotify'
      : /music\.youtube\.com/.test(l.url || '') ? 'ytm'
      : /melon\.com/.test(l.url || '') ? 'melon' : null));
    platforms.forEach((l) => add(l, l.key));
    return out;
  }

  function openMusic(id) {
    const item = DATA.music.find((m) => m.id === id) || (DATA.ost && DATA.ost.id === id ? DATA.ost : null);
    if (!item) return;
    const cover = item.cover === 'blur'
      ? `<div class="modal-cover">${blurArtHTML('', 'JISOO · 2027')}</div>`
      : `<div class="modal-cover"><img src="${escapeHTML(item.cover)}" alt="JISOO《${escapeHTML(item.title)}》封面"></div>`;

    const tracks = item.tracks.length
      ? `<div class="track-list">${item.tracks.map((t) => {
          const trackId = `${item.id}:${t.no}`;
          const playable = !!t.audio;
          return `<div class="track-row${playable ? ' has-audio' : ''}" data-track-id="${escapeHTML(trackId)}"${playable ? ` data-play-track="${escapeHTML(trackId)}" role="button" tabindex="0" aria-label="播放 ${escapeHTML(t.name)}"` : ''}>
            <span class="no">${playable
              ? `<span class="track-play" aria-hidden="true"><svg class="ic-play" viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12z"></path></svg><svg class="ic-pause" viewBox="0 0 24 24"><path d="M8 5h2.6v14H8zM13.4 5H16v14h-2.6z"></path></svg></span><i class="track-bars" aria-hidden="true"><b></b><b></b><b></b></i>`
              : pad2(t.no)}</span>
            <span class="name">${escapeHTML(t.name)}</span>
            <span class="len">${escapeHTML(t.len)}</span>
          </div>`;
        }).join('')}</div>${item.tracks.some((t) => t.audio) ? `<p class="track-note">点击任意曲目即可试听：切换页面、关闭弹窗或看大图时播放不会中断，可在屏幕底部的悬浮播放器里暂停、切歌或拖动进度。<br>音频为本地收藏文件，仅供试听；均为完整版。</p>` : ''}`
      : `<div class="track-empty">${escapeHTML(item.trackNote || '曲目列表待官方公布。')}</div>`;

    const extra = item.id === 'blur'
      ? `<div class="modal-calendar-row">
           <a class="btn btn--ghost btn--sm" href="https://blissoo.co.kr" target="_blank" rel="noopener noreferrer">BLISSOO 官方</a>
         </div>`
      : '';

    openModal(`
      <div class="modal-hero">
        ${cover}
        <div class="modal-info">
          <span class="micro-label">${escapeHTML(item.type)} · ${escapeHTML(item.date)} · ${escapeHTML(item.status)}</span>
          <h2>${escapeHTML(item.title)}</h2>
          <p class="modal-sub">${escapeHTML(item.tagline)}</p>
          <div class="modal-meta-row">${item.tags.map((t) => `<span>${escapeHTML(t)}</span>`).join('')}</div>
        </div>
      </div>
      <section class="modal-section modal-section--tracks">
        <h4 class="modal-section-title">曲目 TRACKLIST</h4>
        ${tracks}
      </section>
      <section class="modal-section modal-section--about">
        <h4 class="modal-section-title">作品介绍 ABOUT</h4>
        <p class="modal-desc">${escapeHTML(item.desc)}</p>
        <div class="listen-links listen-links--about" aria-label="在线收听与相关链接">
          ${musicAlbumLinks(item).map((l) => `<a class="listen-link${l.key ? ' listen-link--' + l.key : ''}" href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)}</a>`).join('')}
        </div>
        ${extra}
      </section>
    `);
    syncPlayerUI();
  }

  /* ---------------------------------------------------------
     MV 播放量追踪页（mv.html）：数据来自 Supabase
     mv_videos（清单 + 当前总播放）/ mv_daily（每日新增，kind=real|estimated）/ mv_monthly（月度）/ mv_snapshots（观测点）
     --------------------------------------------------------- */
  const MVT = { videos: [], daily: [], monthly: [], snapshots: [], loaded: false, loading: false };
  const MVT_COLORS = ['#b32636', '#d98a4a', '#3f7d6a', '#4a7fa0', '#8a6a34', '#7a4a8a', '#c9566a'];
  const MVT_MILESTONES = [1000000, 5000000, 10000000, 50000000, 100000000, 200000000, 500000000, 1000000000];
  const mvtFmt = (n) => Number(n || 0).toLocaleString('en-US');
  function mvtShort(n) {
    n = Number(n || 0);
    if (n >= 1e8) return `${(n / 1e8).toFixed(n >= 1e9 ? 1 : 2).replace(/\.?0+$/, '')} 亿`;
    if (n >= 1e4) return `${(n / 1e4).toFixed(n >= 1e6 ? 0 : 1).replace(/\.0$/, '')} 万`;
    return String(n);
  }
  const mvtMd = (d) => { const s = String(d || ''); return s.length >= 10 ? s.slice(5, 10).replace('-', '/') : s; };
  const mvtYm = (d) => { const s = String(d || ''); return s.length >= 7 ? s.slice(0, 7) : s; };
  function mvtTag(kind) {
    if (kind === 'real') return '<span class="mvt-tag mvt-tag--real">真实</span>';
    if (kind === 'partial') return '<span class="mvt-tag mvt-tag--partial">部分真实</span>';
    return '<span class="mvt-tag mvt-tag--est">估算</span>';
  }
  function mvtSupaCfg() {
    const cfg = (window.JISOO_NEWS && window.JISOO_NEWS.supabase) || {};
    return (cfg.url && cfg.anonKey) ? { url: String(cfg.url).replace(/\/+$/, ''), key: cfg.anonKey } : null;
  }
  async function mvtFetch(path) {
    const sup = mvtSupaCfg();
    if (!sup) throw new Error('supabase 未配置');
    const r = await fetch(`${sup.url}/rest/v1/${path}`, { headers: { apikey: sup.key, Authorization: `Bearer ${sup.key}`, Accept: 'application/json' } });
    if (!r.ok) throw new Error(`http ${r.status}`);
    return r.json();
  }
  async function loadMvTrack() {
    const box = $('#mvtList');
    if (!box || MVT.loading || MVT.loaded) return;
    MVT.loading = true;
    try {
      let payload = null;
      // 1) 优先读本站静态快照 assets/data/mv-track.json（同源 + gzip，通常 100–300ms 返回）
      try {
        const r = await fetch(`assets/data/mv-track.json?t=${Math.floor(Date.now() / 600000)}`, { cache: 'no-store' });
        if (r.ok) {
          const j = await r.json();
          if (j && Array.isArray(j.videos) && j.videos.length) payload = j;
        }
      } catch (_e) { /* 回退到 Supabase 直连 */ }
      // 2) 回退：直接查询 Supabase（静态快照缺失 / 过期时）
      if (!payload) {
        const [videos, daily, monthly, snapshots] = await Promise.all([
          mvtFetch('mv_videos?select=*&enabled=eq.true&order=sort'),
          mvtFetch('mv_daily?select=video_id,date,delta,total,kind,source&order=date.asc'),
          mvtFetch('mv_monthly?select=video_id,month,views,kind,source&order=month.asc'),
          mvtFetch('mv_snapshots?select=video_id,captured_at,views,source&order=captured_at.asc')
        ]);
        payload = { videos, daily, monthly, snapshots };
      }
      MVT.videos = Array.isArray(payload.videos) ? payload.videos : [];
      MVT.daily = Array.isArray(payload.daily) ? payload.daily : [];
      MVT.monthly = Array.isArray(payload.monthly) ? payload.monthly : [];
      MVT.snapshots = Array.isArray(payload.snapshots) ? payload.snapshots : [];
      MVT.loaded = true;
      MVT.loading = false;
      renderMvTrack();
    } catch (err) {
      MVT.loading = false;
      box.innerHTML = `<div class="mvt-error"><b>播放量数据暂时读取失败</b><p>${escapeHTML(String((err && err.message) || err))}</p><button class="btn btn--ghost btn--sm" type="button" data-mvt-retry>重新加载</button></div>`;
    }
  }
  function mvtDaysInMonth(ym) {
    const [y, m] = String(ym).split('-').map(Number);
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }
  // 把某个 MV 的逐日 / 月度数据整理成按月、按年、里程碑等结构
  function mvtStats(v) {
    const daily = MVT.daily.filter((x) => x.video_id === v.video_id).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const monthlyRaw = MVT.monthly.filter((x) => x.video_id === v.video_id);
    const snaps = MVT.snapshots.filter((x) => x.video_id === v.video_id).slice().sort((a, b) => String(a.captured_at).localeCompare(String(b.captured_at)));
    const latestDaily = daily.length ? daily[daily.length - 1] : null;
    const latestDate = latestDaily ? String(latestDaily.date) : '';
    // 最近 30 天窗口（以最新一条每日数据的日期为终点）
    const win = [];
    if (latestDate) {
      const end = new Date(`${latestDate}T00:00:00Z`).getTime();
      const start = end - 29 * 86400000;
      daily.forEach((r) => { const t = new Date(`${r.date}T00:00:00Z`).getTime(); if (t >= start && t <= end) win.push(r); });
    }
    const winVals = win.map((r) => Number(r.delta || 0)).sort((a, b) => a - b);
    const median = winVals.length ? winVals[Math.floor(winVals.length / 2)] : 0;
    const latestVal = latestDaily ? Number(latestDaily.delta || 0) : 0;
    const pct = median > 0 ? Math.round(((latestVal - median) / median) * 100) : 0;
    // 按月聚合：真实逐日累加优先（覆盖整月才算完整月），否则用 Kworb 月度估算
    const realByMonth = {};
    daily.forEach((r) => {
      if (r.kind !== 'real') return;
      const m = mvtYm(r.date);
      if (!realByMonth[m]) realByMonth[m] = { views: 0, days: 0 };
      realByMonth[m].views += Number(r.delta || 0);
      realByMonth[m].days += 1;
    });
    const estByMonth = {};
    monthlyRaw.forEach((r) => { const m = mvtYm(r.month); estByMonth[m] = { views: Number(r.views || 0), kind: r.kind, source: r.source }; });
    const todayKst = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
    const curMonth = todayKst.slice(0, 7);
    const curDay = Number(todayKst.slice(8, 10));
    const monthKeys = [...new Set([...Object.keys(realByMonth), ...Object.keys(estByMonth)])].sort();
    const months = monthKeys.map((m) => {
      const rb = realByMonth[m];
      const fullDays = m === curMonth ? Math.max(0, curDay - 1) : mvtDaysInMonth(m);
      if (rb && fullDays > 0 && rb.days >= fullDays) return { month: m, views: rb.views, kind: 'real', source: '按日累加' };
      if (estByMonth[m]) return { month: m, views: estByMonth[m].views, kind: estByMonth[m].kind === 'real' ? 'real' : 'estimated', source: estByMonth[m].source || 'kworb' };
      if (rb) return { month: m, views: rb.views, kind: 'partial', source: `仅 ${rb.days} 天真实数据` };
      return null;
    }).filter(Boolean);
    // 按年聚合
    const yearMap = {};
    months.forEach((x) => {
      const y = x.month.slice(0, 4);
      if (!yearMap[y]) yearMap[y] = { year: y, views: 0, est: 0, partial: 0, months: 0 };
      yearMap[y].views += x.views;
      yearMap[y].months += 1;
      if (x.kind === 'estimated') yearMap[y].est += 1;
      if (x.kind === 'partial') yearMap[y].partial += 1;
    });
    const years = Object.keys(yearMap).sort().map((y) => {
      const o = yearMap[y];
      return { year: y, views: o.views, kind: o.est ? 'estimated' : (o.partial ? 'partial' : 'real') };
    });
    // 里程碑：优先用真实观测点（snapshots 含 YouTube API 与 Wayback），其次用月度估算累计
    const milestones = MVT_MILESTONES.map((t) => {
      const hit = snaps.find((s) => Number(s.views) >= t);
      if (hit) return { t, date: String(hit.captured_at).slice(0, 10), kind: 'real', source: hit.source || '' };
      let cum = 0;
      for (const m of months) {
        cum += m.views;
        if (cum >= t) return { t, date: m.month, kind: m.kind === 'real' ? 'real' : 'estimated', source: m.source || '' };
      }
      return { t, date: '', kind: 'missing', source: '' };
    });
    return { daily, months, years, milestones, win, median, latestDaily, latestVal, pct, snaps };
  }
  function mvtSparkline(win, median) {
    const W = 260, H = 58, P = 5;
    if (!win.length) return '';
    const n = win.length;
    const max = Math.max(...win.map((r) => Number(r.delta || 0)), 1);
    const gap = n > 20 ? 1.2 : 2;
    const bw = Math.max(1.5, (W - 2 * P - gap * (n - 1)) / n);
    const base = H - P;
    const my = median > 0 ? base - Math.min(1, median / max) * (H - 2 * P) : null;
    let bars = '';
    win.forEach((r, i) => {
      const v = Number(r.delta || 0);
      const h = Math.max(2, (v / max) * (H - 2 * P));
      const x = P + i * (bw + gap);
      bars += `<rect x="${x.toFixed(1)}" y="${(base - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(1.5, bw / 2).toFixed(1)}" class="mvt-spark-bar${i === n - 1 ? ' is-last' : ''}"/>`;
    });
    return `<svg class="mvt-spark-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${my != null ? `<line x1="${P}" y1="${my.toFixed(1)}" x2="${W - P}" y2="${my.toFixed(1)}" class="mvt-spark-median"/>` : ''}${bars}</svg>`;
  }
  function renderMvTrack() {
    const listBox = $('#mvtList');
    if (!listBox) return;
    if (!MVT.loaded) { loadMvTrack(); return; }
    if (!MVT.videos.length) { listBox.innerHTML = '<div class="mvt-error"><b>暂无追踪数据</b></div>'; return; }
    const statsMap = {};
    MVT.videos.forEach((v) => { statsMap[v.id] = mvtStats(v); });
    // 顶部汇总
    const totalAll = MVT.videos.reduce((n, v) => n + Number(v.views_total || 0), 0);
    const latestDate = MVT.daily.reduce((m, r) => (String(r.date) > m ? String(r.date) : m), '');
    const latestDayTotal = MVT.daily.filter((r) => r.date === latestDate).reduce((n, r) => n + Number(r.delta || 0), 0);
    const realDays = new Set(MVT.daily.filter((r) => r.kind === 'real').map((r) => r.date)).size;
    const summary = $('#mvtSummary');
    if (summary) {
      summary.innerHTML = `
        <div class="mvt-sum-item"><span>七支 MV 总播放量</span><b>${mvtFmt(totalAll)}</b><small>${mvtShort(totalAll)} · 更新于 ${escapeHTML(String(MVT.videos.reduce((m, v) => (String(v.views_updated_at || '') > m ? String(v.views_updated_at) : m), '')).slice(0, 10) || '—')}</small></div>
        <div class="mvt-sum-item"><span>最新单日新增${latestDate ? `（${mvtMd(latestDate)}）` : ''}</span><b>+${mvtFmt(latestDayTotal)}</b><small>${MVT.daily.filter((r) => r.date === latestDate).length} 支 MV 有当日数据</small></div>
        <div class="mvt-sum-item"><span>已记录的每日数据</span><b>${MVT.daily.length} 条</b><small>${realDays} 个日期 · 总播放量每日 23:10（北京时间）自动采样；每日新增次日结算，Kworb 每日补充</small></div>`;
    }
    // MV 卡片
    listBox.innerHTML = MVT.videos.map((v) => {
      const st = statsMap[v.id];
      const total = Number(v.views_total || 0);
      const last = st.latestDaily;
      const cover = `assets/img/mv/${escapeHTML(v.id)}.webp`;
      const winRows = st.win.slice(-30);
      const spark = mvtSparkline(winRows, st.median);
      const deltaHtml = last ? `<span class="mvt-delta${st.pct >= 0 ? ' is-up' : ' is-down'}">+${mvtFmt(last.delta)} <small>${mvtMd(last.date)} ${mvtTag(last.kind)}</small></span>` : '';
      const medianTxt = last && st.median > 0 ? `较 30 日中位数 ${st.pct >= 0 ? '+' : ''}${st.pct}%` : '';
      // 下一里程碑进度：当前总播放 → 下一个未达成的里程碑
      const nextMs = MVT_MILESTONES.find((m) => m > total) || 0;
      const prevMs = nextMs ? (MVT_MILESTONES.filter((m) => m <= total).pop() || 0) : 0;
      const msPct = nextMs ? Math.max(0, Math.min(100, ((total - prevMs) / (nextMs - prevMs)) * 100)) : 100;
      const nextMsHtml = nextMs
        ? `<div class="mvt-next"><div class="mvt-next-txt"><span>下一里程碑 <b>${mvtShort(nextMs)}</b></span><span>还差 ${mvtShort(nextMs - total)}</span></div><div class="mvt-next-bar" role="img" aria-label="距 ${mvtShort(nextMs)} 里程碑已完成 ${Math.round(msPct)}%"><i style="width:${msPct.toFixed(1)}%"></i></div></div>`
        : `<div class="mvt-next"><div class="mvt-next-txt"><span>已达成全部里程碑 🎉</span></div></div>`;
      const dailyList = st.daily.slice(-30).reverse().map((r) => `<li><span>${mvtMd(r.date)}</span><b>+${mvtFmt(r.delta)}</b>${mvtTag(r.kind)}</li>`).join('');
      const monthRows = st.months.slice(-18).reverse().map((m) => `<tr><td>${escapeHTML(m.month)}</td><td>${mvtFmt(m.views)}</td><td>${mvtTag(m.kind)}</td></tr>`).join('');
      const yearRows = st.years.map((y) => `<tr><td>${escapeHTML(y.year)}</td><td>${mvtFmt(y.views)}</td><td>${mvtTag(y.kind)}</td></tr>`).join('');
      const msRows = st.milestones.map((m) => `<tr><td>${mvtShort(m.t)}</td><td>${m.date ? escapeHTML(m.date) : '未达到'}</td><td>${m.date ? mvtTag(m.kind) : '<span class="mvt-tag mvt-tag--miss">—</span>'}</td></tr>`).join('');
      const coverHtml = `<span class="mvt-cover"><img src="${cover}" alt="${escapeHTML(v.title)}" width="1280" height="720" loading="lazy" decoding="async"></span>`;
      return `<article class="mvt-card reveal" data-mvt-card="${escapeHTML(v.id)}">
        <div class="mvt-card-head">
          ${coverHtml}
          <div class="mvt-main">
            <div class="mvt-title-row"><h3>${escapeHTML(v.title)}</h3><span class="mvt-pub">${escapeHTML(String(v.published_at || '').replace(/-/g, '.'))}</span></div>
            <div class="mvt-numbers"><b class="mvt-total">${mvtFmt(total)}</b>${deltaHtml}</div>
            ${spark ? `<div class="mvt-spark">${spark}</div>` : ''}
            <div class="mvt-median">${escapeHTML(medianTxt || '暂无 30 日基准')}</div>
            ${nextMsHtml}
          </div>
          <button class="mvt-toggle" type="button" data-mvt-toggle aria-expanded="false">展开明细</button>
        </div>
        <div class="mvt-detail" hidden>
          <div class="mvt-detail-grid">
            <section>
              <h4>最近 30 条每日新增 <small>DAILY VALUES</small></h4>
              ${dailyList ? `<ul class="mvt-daily-list">${dailyList}</ul>` : '<p class="mvt-empty">暂无每日数据</p>'}
            </section>
            <section>
              <h4>月度新增 <small>MONTHLY</small></h4>
              ${monthRows ? `<table class="mvt-table"><thead><tr><th>月份</th><th>新增播放</th><th>来源</th></tr></thead><tbody>${monthRows}</tbody></table>` : '<p class="mvt-empty">暂无月度数据</p>'}
              <h4 class="mvt-h4-gap">年度新增 <small>YEARLY</small></h4>
              ${yearRows ? `<table class="mvt-table"><thead><tr><th>年份</th><th>新增播放</th><th>来源</th></tr></thead><tbody>${yearRows}</tbody></table>` : '<p class="mvt-empty">暂无年度数据</p>'}
            </section>
            <section>
              <h4>里程碑 <small>MILESTONES</small></h4>
              <table class="mvt-table"><thead><tr><th>播放量</th><th>达成日期</th><th>来源</th></tr></thead><tbody>${msRows}</tbody></table>
            </section>
          </div>
        </div>
      </article>`;
    }).join('');
    // 每日增长排名
    const rankBox = $('#mvtRank');
    if (rankBox) {
      if (!latestDate) rankBox.innerHTML = '<p class="mvt-empty">暂无每日数据</p>';
      else {
        const rows = MVT.videos.map((v) => {
          const r = MVT.daily.find((x) => x.video_id === v.video_id && x.date === latestDate);
          return { v, delta: r ? Number(r.delta || 0) : null, kind: r ? r.kind : '' };
        }).filter((x) => x.delta != null).sort((a, b) => b.delta - a.delta);
        rankBox.innerHTML = `<p class="mvt-panel-sub">${mvtMd(latestDate)} 单日新增排行</p><ol class="mvt-rank">${rows.map((x, i) => `<li><span class="mvt-rank-no">${i + 1}</span><span class="mvt-rank-name">${escapeHTML(x.v.title)}</span><b>+${mvtFmt(x.delta)}</b>${mvtTag(x.kind)}</li>`).join('')}</ol>`;
      }
    }
    // 增长速度对比（最近 12 个月月度新增折线）
    const cmpBox = $('#mvtCompare');
    if (cmpBox) {
      const allMonths = [...new Set(MVT.monthly.map((r) => mvtYm(r.month)))].sort();
      const months = allMonths.slice(-12);
      if (months.length < 2) cmpBox.innerHTML = '<p class="mvt-empty">月度数据不足，暂无法对比</p>';
      else {
        const W = 240, H = 74, P = 6;
        const items = MVT.videos.map((v) => {
          const st = statsMap[v.id];
          const map = {};
          st.months.forEach((m) => { map[m.month] = m; });
          const vals = months.map((m) => (map[m] ? map[m].views : null));
          const sum = vals.reduce((n, x) => n + (x || 0), 0);
          const max = Math.max(1, ...vals.filter((x) => x != null));
          const lastM = st.months.length ? st.months[st.months.length - 1] : null;
          const bw = Math.max(3, (W - 2 * P - 2 * (months.length - 1)) / months.length);
          const bars = vals.map((val, i) => {
            if (val == null) return '';
            const h = Math.max(2, (val / max) * (H - 2 * P - 12));
            const x = P + i * (bw + 2);
            const y = H - P - h;
            const mm = months[i];
            const kind = map[mm] ? map[mm].kind : 'estimated';
            return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" class="mvt-multi-bar${kind === 'real' ? ' is-real' : ''}${i === vals.length - 1 ? ' is-last' : ''}"/>`;
          }).join('');
          return `<div class="mvt-multi-item">
            <div class="mvt-multi-head"><b>${escapeHTML(v.title)}</b><span>近 12 月 +${mvtFmt(sum)}</span></div>
            <svg class="mvt-multi-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${bars}</svg>
            <div class="mvt-multi-foot"><span>${months[0].slice(2)}</span><span>${lastM ? `${mvtMd(lastM.month + '-01')} ${lastM.kind === 'real' ? '真实' : '估算'} ${mvtShort(lastM.views)}` : ''}</span></div>
          </div>`;
        }).join('');
        cmpBox.innerHTML = `<p class="mvt-panel-sub">每支 MV 近 12 个月月度新增（各自独立刻度；浅色柱 = 估算，深色柱 = 真实）</p><div class="mvt-multi">${items}</div>`;
      }
    }
    const legendEl = $('#mvtLegend');
    if (legendEl) legendEl.innerHTML = '<b>数据说明：</b><span class="mvt-tag mvt-tag--real">真实</span> YouTube 官方 API 每日采样（每日 00:10 KST）或 Kworb 实测每日值 / Wayback 历史快照；<span class="mvt-tag mvt-tag--est">估算</span> Kworb 月度估算（不拆分成每日）；缺失日期不补造。';
    observeReveals();
  }
  function openDrama(id) {
    const item = DATA.dramas.find((d) => d.id === id);
    if (!item) return;
    const facts = [
      item.director && '导演 ' + item.director,
      item.writer && '编剧 ' + item.writer,
      item.coStar && '共同主演 ' + item.coStar,
      item.dateRange && item.dateRange
    ].filter(Boolean);
    openModal(`
      <div class="modal-hero">
        <div class="modal-cover modal-cover--poster modal-cover--contain">
          <img src="${escapeHTML(item.fullPoster || item.poster)}" alt="《${escapeHTML(item.title)}》完整海报" style="object-position:${escapeHTML(item.posterPos)}">
        </div>
        <div class="modal-info">
          <span class="micro-label">${escapeHTML(item.platform)} · ${escapeHTML(item.date)} · ${escapeHTML(item.episodes)}</span>
          <h2 class="modal-title-cn">${escapeHTML(item.title)}</h2>
          <p class="modal-sub">${escapeHTML(item.en)} · ${escapeHTML(item.alias)}</p>
          <div class="modal-meta-row"><span>饰 ${escapeHTML(item.role)}</span><span>${escapeHTML(item.genre)}</span><span>${escapeHTML(item.where)}</span></div>
          ${facts.length ? '<p class="modal-desc"><b>' + facts.map(escapeHTML).join(' · ') + '</b></p>' : ''}
          <p class="modal-tagline">${escapeHTML(item.tagline)}</p>
          <p class="modal-desc">${escapeHTML(item.desc)}</p>
          ${item.ratingFact ? '<p class="modal-desc"><b>' + escapeHTML(item.ratingFact) + '</b></p>' : ''}
          <div class="drama-highlights">${item.highlights.map((h) => `<span>${escapeHTML(h)}</span>`).join('')}</div>
          ${item.posterCredit ? '<p class="acting-credit">图片来源：' + escapeHTML(item.posterCredit) + '</p>' : ''}
          <div class="modal-links">
            ${item.watchUrl ? `<a class="btn btn--ghost btn--sm" href="${escapeHTML(item.watchUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(item.watchLabel || '正版观看')}</a>` : ''}
            ${(item.posterSources || []).map((s) => `<a class="btn btn--ghost btn--sm" href="${escapeHTML(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(s.label)}</a>`).join('')}
          </div>
        </div>
      </div>
      <section class="modal-section">
        <h4 class="modal-section-title">官方预告 / 正版观看</h4>
        <p class="modal-desc">${escapeHTML(item.watchLabel || '官方链接')}：<a href="${escapeHTML(item.watchUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(item.watchUrl)}</a></p>
        <p class="video-note"><span>${escapeHTML(item.watchNote || '链接按地区可用性提供，不自动播放；版权归原平台所有。')}</span></p>
      </section>
    `);
  }

  function openFilm(id) {
    const item = id === 'dr-cheon' ? (DATA.filmCameos || []).find((f) => f.id === 'dr-cheon') : DATA.film;
    if (!item) return;
    openModal(`
      <div class="modal-hero">
        <div class="modal-cover modal-cover--poster modal-cover--contain">
          <img src="${escapeHTML(item.poster)}" alt="《${escapeHTML(item.title)}》${item.posterCredit || '官方素材'}">
        </div>
        <div class="modal-info">
          <span class="micro-label">FILM · ${escapeHTML(item.date)}</span>
          <h2 class="modal-title-cn">${escapeHTML(item.title)}</h2>
          <p class="modal-sub">${escapeHTML(item.en)}</p>
          <div class="modal-meta-row"><span>${escapeHTML(item.role)}</span><span>${escapeHTML(item.date)}</span></div>
          <p class="modal-desc">${escapeHTML(item.desc)}</p>
          ${item.posterCredit ? '<p class="acting-credit">图片来源：' + escapeHTML(item.posterCredit) + '</p>' : ''}
          ${item.source ? '<div class="modal-links"><a class="btn btn--ghost btn--sm" href="' + escapeHTML(item.source) + '" target="_blank" rel="noopener noreferrer">官方来源</a></div>' : ''}
        </div>
      </div>
    `);
  }

  function openTvCameo(id) {
    const item = (DATA.tvCameos || []).find((t) => t.id === id);
    if (!item) return;
    openModal(`
      <div class="modal-hero">
        <div class="modal-info">
          <span class="micro-label">EARLY TV CAMEO · ${escapeHTML(item.date)} · ${escapeHTML(item.episode)}</span>
          <h2 class="modal-title-cn">${escapeHTML(item.title)}</h2>
          <p class="modal-sub">${escapeHTML(item.en)}</p>
          <div class="modal-meta-row"><span>${escapeHTML(item.role)}</span></div>
          <p class="modal-desc">${escapeHTML(item.desc)}</p>
          ${item.source ? '<div class="modal-links"><a class="btn btn--ghost btn--sm" href="' + escapeHTML(item.source) + '" target="_blank" rel="noopener noreferrer">来源</a></div>' : ''}
        </div>
      </div>
    `);
  }

  /* ---------------------------------------------------------
     Floating audio player
     --------------------------------------------------------- */
  const audio = new Audio();
  audio.preload = 'metadata';
  const playerEl = $('#player');
  const playerState = { queue: [], index: -1, ready: false };

  /* ----- Web Audio spectrum strip (inside the persistent player) -----
     The Audio element is routed through an AnalyserNode once, on the first
     user play gesture. Because #player lives outside <main>, both the audio
     graph and the canvas keep running across soft page navigations. */
  const vizCanvas = $('#playerVizCanvas');
  const vizBox = $('#playerViz');
  const viz = {
    ctx: null, analyser: null, source: null, data: null,
    raf: 0, running: false, disabled: false,
    levels: [], peaks: [], bars: 0, w: 0, h: 0, dpr: 1,
    silent: 0, fallback: false, resumeAt: 0
  };

  function ensureAudioGraph() {
    if (viz.ctx || viz.disabled) return !!viz.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !vizCanvas) { viz.disabled = true; return false; }
    try {
      viz.ctx = new AC();
      viz.source = viz.ctx.createMediaElementSource(audio);
      viz.analyser = viz.ctx.createAnalyser();
      viz.analyser.fftSize = 256;
      viz.analyser.smoothingTimeConstant = 0.78;
      viz.analyser.minDecibels = -88;
      viz.analyser.maxDecibels = -22;
      viz.source.connect(viz.analyser);
      viz.analyser.connect(viz.ctx.destination);
      viz.data = new Uint8Array(viz.analyser.frequencyBinCount);
    } catch (err) {
      // Very old browser or blocked audio graph: the player keeps working and the strip
      // falls back to a synthetic rhythm (see drawViz), so it never looks frozen.
      viz.ctx = null; viz.analyser = null; viz.source = null; viz.disabled = true;
      return false;
    }
    return true;
  }

  function resumeAudioGraph() {
    if (!ensureAudioGraph()) return;
    if (viz.ctx.state === 'suspended') {
      const p = viz.ctx.resume();
      if (p && p.catch) p.catch(() => {});
    }
  }

  function sizeViz() {
    if (!vizCanvas || !vizBox) return;
    const rect = vizBox.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    viz.w = rect.width; viz.h = rect.height; viz.dpr = dpr;
    vizCanvas.width = Math.round(rect.width * dpr);
    vizCanvas.height = Math.round(rect.height * dpr);
    // One bar per ~7 CSS px on each side of the centre, mirrored left/right.
    const count = Math.max(16, Math.min(46, Math.round((rect.width / 2) / 7)));
    viz.bars = count;
    if (viz.levels.length !== count) {
      viz.levels = new Array(count).fill(0);
      viz.peaks = new Array(count).fill(0);
    }
  }

  function vizBar(c2d, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    c2d.beginPath();
    c2d.moveTo(x + rr, y);
    c2d.arcTo(x + w, y, x + w, y + h, rr);
    c2d.arcTo(x + w, y + h, x, y + h, rr);
    c2d.arcTo(x, y + h, x, y, rr);
    c2d.arcTo(x, y, x + w, y, rr);
    c2d.closePath();
    c2d.fill();
  }

  function drawViz(now) {
    if (!vizCanvas) return;
    if (!viz.w) sizeViz();
    if (!viz.w) return;
    const c2d = vizCanvas.getContext('2d');
    if (!c2d) return;
    const w = viz.w, h = viz.h, dpr = viz.dpr, bars = viz.bars;
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2d.clearRect(0, 0, w, h);

    const t = now || performance.now();
    const playing = !audio.paused && !audio.ended && playerState.ready;
    let energy = 0;
    if (playing && viz.analyser) {
      viz.analyser.getByteFrequencyData(viz.data);
      const scan = Math.min(40, viz.data.length);
      for (let b = 0; b < scan; b++) energy += viz.data[b];
      // Mobile browsers sometimes leave the AudioContext suspended (after backgrounding, a call, …):
      // nudge it back to life, throttled — harmless when it is already running.
      if (viz.ctx && viz.ctx.state === 'suspended' && t - viz.resumeAt > 1200) {
        viz.resumeAt = t;
        const p = viz.ctx.resume();
        if (p && p.catch) p.catch(() => {});
      }
    }
    if (playing) {
      // No usable analyser data (suspended context, unsupported Web Audio, …)?
      // After ~10 silent frames switch to a soft synthetic rhythm so the strip still dances.
      if (viz.analyser && energy > 24) { viz.silent = 0; viz.fallback = false; }
      else { viz.silent += 1; if (viz.silent > 10) viz.fallback = true; }
    } else { viz.silent = 0; viz.fallback = false; }
    const useReal = playing && !!viz.analyser && !viz.fallback && !!viz.data;
    const bins = viz.data ? viz.data.length : 0;
    const half = w / 2;
    const pad = 4;
    const step = (half - pad) / bars;
    const barW = Math.max(1.5, step - 2.2);
    const baseY = h - 2;
    const maxH = h - 6;

    const grad = c2d.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, 'rgba(107, 31, 43, .9)');
    grad.addColorStop(.48, 'rgba(217, 167, 160, .94)');
    grad.addColorStop(1, 'rgba(247, 224, 182, 1)');
    c2d.fillStyle = grad;

    const isShown = !!(playerEl && playerEl.classList.contains('is-show'));
    for (let i = 0; i < bars; i++) {
      const ratio = i / Math.max(1, bars - 1);
      let target;
      if (useReal) {
        // Low frequencies sit at the centre, highs fan out toward the edges.
        const bin = Math.min(bins - 1, Math.floor(Math.pow(ratio, 1.6) * (bins - 1) * 0.86));
        const raw = viz.data[bin] / 255;
        target = Math.pow(raw, 1.15) * (0.94 - ratio * 0.3);
      } else if (playing) {
        // Synthetic rhythm synced to playback time: a beat roughly every 0.54s
        // with bass / mid / shimmer layers, so phones without analyser data still see motion.
        const time = (audio.currentTime || 0) + t * 0.0006;
        const beat = ((time * 1.85) % 1 + 1) % 1;
        const kick = Math.exp(-beat * 7.5) * 0.72 + Math.exp(-((beat + 0.5) % 1) * 10) * 0.3;
        const bass = 0.3 + 0.24 * Math.sin(time * 4.7 + i * 0.42);
        const mid = 0.2 * Math.sin(time * 9.1 + i * 0.85 + 1.3);
        const shimmer = 0.14 * Math.abs(Math.sin(time * 16 + i * 1.6));
        const shape = 1 - ratio * 0.62;
        target = Math.max(0.07, Math.min(0.95, (kick * shape + bass * (1 - ratio * 0.35) + mid * (1 - ratio * 0.5) + shimmer * ratio) * (0.95 - ratio * 0.22)));
      } else {
        // Idle: slow breathing wave while the player is open, flat when closed.
        target = isShown ? 0.07 * (0.55 + 0.45 * Math.sin(t * 0.0016 + i * 0.55)) : 0;
      }
      const prev = viz.levels[i] || 0;
      const lvl = prev + (target - prev) * (target > prev ? 0.42 : 0.15);
      viz.levels[i] = lvl;
      const bh = Math.max(1.5, Math.min(maxH, lvl * maxH));
      const pk = Math.max(bh, (viz.peaks[i] || 0) - Math.max(0.35, h * 0.018));
      viz.peaks[i] = pk;

      const xr = half + pad / 2 + i * step + (step - barW) / 2;
      const xl = half - pad / 2 - (i + 1) * step + (step - barW) / 2;
      c2d.globalAlpha = 0.95 - ratioAlpha(i, bars) * 0.35;
      vizBar(c2d, xr, baseY - bh, barW, bh, barW / 2);
      vizBar(c2d, xl, baseY - bh, barW, bh, barW / 2);
      if (playing && pk > bh + 1) {
        c2d.globalAlpha = 0.55;
        c2d.fillRect(xr, baseY - pk - 2, barW, 2);
        c2d.fillRect(xl, baseY - pk - 2, barW, 2);
      }
    }
    c2d.globalAlpha = 1;
  }

  function ratioAlpha(i, bars) { return i / Math.max(1, bars - 1); }

  function vizLoop(now) {
    if (!viz.running) return;
    drawViz(now);
    viz.raf = window.requestAnimationFrame(vizLoop);
  }

  function startViz() {
    if (!vizCanvas) return;
    sizeViz();
    // The spectrum is a small, user-initiated element inside the player, so it keeps
    // animating even when the system asks for reduced motion (it is the feedback that music is playing).
    if (viz.running) return;
    viz.running = true;
    viz.raf = window.requestAnimationFrame(vizLoop);
  }

  function stopViz() {
    viz.running = false;
    if (viz.raf) window.cancelAnimationFrame(viz.raf);
    viz.raf = 0;
  }

  function buildQueue() {
    const list = [];
    (DATA.ost ? DATA.music.concat([DATA.ost]) : DATA.music).forEach((m) => {
      (m.tracks || []).forEach((t) => {
        if (!t.audio) return;
        list.push({
          id: `${m.id}:${t.no}`,
          title: t.name,
          album: m.title,
          albumNote: `${m.type} · ${m.date}`,
          cover: m.cover === 'blur' ? '' : m.cover,
          src: t.audio,
          len: t.len || '',
          albumId: m.id
        });
      });
    });
    (DATA.extraTracks || []).forEach((t) => {
      list.push({
        id: `extra:${t.id}`,
        title: t.name,
        album: t.album,
        albumNote: t.albumNote || '',
        cover: t.cover || '',
        src: t.audio,
        len: t.len || '',
        albumId: 'extra'
      });
    });
    return list;
  }

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    return `${Math.floor(sec / 60)}:${pad2(Math.floor(sec % 60))}`;
  }

  function playerCoverHTML(item) {
    if (item.cover) return `<img src="${escapeHTML(item.cover)}" alt="">`;
    return `<span class="player-cover-art">blur</span>`;
  }

  function updateProgress() {
    const cur = audio.currentTime || 0;
    const dur = isFinite(audio.duration) ? audio.duration : 0;
    const pct = dur ? Math.min(100, (cur / dur) * 100) : 0;
    const fill = $('#playerFill');
    const knob = $('#playerKnob');
    const bar = $('#playerBar');
    if (fill) fill.style.width = `${pct}%`;
    if (knob) knob.style.left = `${pct}%`;
    if (bar) bar.setAttribute('aria-valuenow', String(Math.round(pct)));
    const curEl = $('#playerCur');
    const durEl = $('#playerDur');
    if (curEl) curEl.textContent = fmtTime(cur);
    if (durEl) durEl.textContent = dur ? fmtTime(dur) : '0:00';
  }

  function renderQueue() {
    const box = $('#playerQueue');
    if (!box || box.hidden) return;
    const groups = [];
    playerState.queue.forEach((t, i) => {
      let g = groups.find((x) => x.album === t.album);
      if (!g) { g = { album: t.album, items: [] }; groups.push(g); }
      g.items.push({ ...t, i });
    });
    box.innerHTML = groups.map((g) => `
      <div class="pq-group">
        <span class="pq-album">${escapeHTML(g.album)}</span>
        ${g.items.map((t) => `<button class="pq-item${t.i === playerState.index ? ' is-current' : ''}" type="button" data-play-track="${escapeHTML(t.id)}"><span>${escapeHTML(t.title)}</span><em>${escapeHTML(t.len)}</em></button>`).join('')}
      </div>`).join('');
  }

  function syncPlayerUI() {
    const item = playerState.queue[playerState.index];
    if (!item || !playerEl) return;
    const playing = !audio.paused && !audio.ended;
    const title = $('#playerTitle');
    const album = $('#playerAlbum');
    if (title) title.textContent = item.title;
    if (album) album.textContent = item.albumNote ? `${item.album} · ${item.albumNote}` : item.album;
    const cover = $('#playerCover');
    if (cover) cover.innerHTML = playerCoverHTML(item);
    playerEl.classList.toggle('is-playing', playing);
    const toggle = $('#playerToggle');
    if (toggle) toggle.setAttribute('aria-label', playing ? '暂停' : '播放');
    $$('.track-row').forEach((row) => {
      const current = row.dataset.trackId === item.id;
      row.classList.toggle('is-current', current);
      row.classList.toggle('is-playing', current && playing);
    });
    renderQueue();
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: item.title,
          artist: 'JISOO',
          album: item.album
        });
        navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      } catch (err) { /* ignore */ }
    }
  }

  function showPlayer() {
    if (!playerEl) return;
    // 手机端默认收起，点右侧文字按钮展开完整控制条
    if (window.matchMedia && window.matchMedia('(max-width: 720px)').matches) playerEl.classList.add('is-mini');
    else playerEl.classList.remove('is-mini');
    playerEl.classList.add('is-show');
    playerEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('has-player');
    startViz();
    syncPlayerMini();
  }
  // The queue sits 10px above the player and is outside its measured box.
  function syncPlayerClearance() {
    if (!playerEl || !window.matchMedia('(max-width: 720px)').matches) return;
    const queueHeight = $('#playerQueue')?.offsetHeight || 0;
    const occupied = playerEl.offsetHeight + (queueHeight ? queueHeight + 10 : 0);
    document.body.style.setProperty('--player-occupied', occupied + 'px');
  }
  function syncPlayerMini() {
    if (!playerEl) return;
    syncPlayerClearance();
    const mini = playerEl.classList.contains('is-mini');
    const btn = $('#playerMini');
    if (btn) {
      btn.setAttribute('aria-expanded', mini ? 'false' : 'true');
      btn.setAttribute('aria-label', mini ? '展开播放器' : '收起播放器');
      btn.classList.toggle('is-collapsed', mini);
      const label = btn.querySelector('.control-label');
      if (label) label.textContent = mini ? '展开' : '收起';
    }
  }
  window.addEventListener('resize', () => {
    if (!playerEl) return;
    if (!window.matchMedia('(max-width: 720px)').matches) playerEl.classList.remove('is-mini');
    syncPlayerMini();
  }, { passive: true });

  function playTrack(trackId) {
    const i = playerState.queue.findIndex((t) => t.id === trackId);
    if (i < 0) return;
    if (i === playerState.index && !audio.error) {
      togglePlay();
      return;
    }
    playerState.index = i;
    playerState.ready = true;
    resumeAudioGraph();
    startMediaSource(audio, playerState.queue[i].src);
    showPlayer();
    const p = audio.play();
    if (p && p.catch) p.catch((err) => { if (err.name !== 'AbortError' && err.name !== 'NotSupportedError') toast('音频加载失败，请稍后再试'); });
    updateProgress();
    syncPlayerUI();
  }

  function togglePlay() {
    if (!playerState.ready || !playerState.queue[playerState.index]) return;
    if (audio.paused) {
      resumeAudioGraph();
      const p = audio.play();
      if (p && p.catch) p.catch((err) => { if (err.name !== 'AbortError' && err.name !== 'NotSupportedError') toast('音频加载失败，请稍后再试'); });
    } else {
      audio.pause();
    }
  }

  function stepTrack(delta) {
    const len = playerState.queue.length;
    if (!len) return;
    const next = ((playerState.index < 0 ? 0 : playerState.index) + delta + len) % len;
    playTrack(playerState.queue[next].id);
  }

  function closePlayer() {
    audio.pause();
    stopViz();
    audio.removeAttribute('src');
    try { audio.load(); } catch (err) { /* ignore */ }
    playerState.index = -1;
    playerState.ready = false;
    if (playerEl) {
      playerEl.classList.remove('is-show', 'is-playing');
      playerEl.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('has-player');
    const box = $('#playerQueue');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    const listBtn = $('#playerListBtn');
    if (listBtn) listBtn.setAttribute('aria-expanded', 'false');
    audio.muted = false;
    toggleVolPopover(false);
    syncVolumeUI();
    $$('.track-row').forEach((row) => row.classList.remove('is-current', 'is-playing'));
    updateProgress();
    // Resume the background music if it was only paused because an album track was playing.
    if (bgm.autoPaused && bgm.mode === 'on') { bgm.autoPaused = false; bgmPlay(); }
  }

  function syncVolumeUI() {
    const btn = $('#playerMute');
    const range = $('#playerVol');
    const muted = audio.muted || audio.volume === 0;
    if (btn) {
      btn.classList.toggle('is-muted', muted);
      btn.setAttribute('aria-label', muted ? '调节音量（当前静音）' : '调节音量');
    }
    if (range) {
      if (document.activeElement !== range) range.value = String(Math.round(audio.volume * 100));
      range.style.setProperty('--vol', `${Math.round(audio.volume * 100)}%`);
    }
  }

  function setVolumeFromInput(value) {
    const v = Math.max(0, Math.min(100, Number(value) || 0)) / 100;
    audio.muted = false;
    audio.volume = v;
    if (v === 0) audio.muted = true;
    syncVolumeUI();
  }

  function toggleVolPopover(force) {
    const wrap = $('#playerVolWrap');
    const btn = $('#playerMute');
    if (!wrap) return;
    const open = force != null ? !!force : !wrap.classList.contains('is-open');
    wrap.classList.toggle('is-open', open);
    if (btn) btn.setAttribute('aria-expanded', String(open));
  }

  function toggleQueue() {
    const box = $('#playerQueue');
    const listBtn = $('#playerListBtn');
    if (!box) return;
    box.hidden = !box.hidden;
    if (listBtn) listBtn.setAttribute('aria-expanded', String(!box.hidden));
    if (!box.hidden) renderQueue();
  }

  function initPlayer() {
    if (playerEl && window.ResizeObserver) {
      const observer = new ResizeObserver(syncPlayerClearance);
      observer.observe(playerEl);
      observer.observe($('#playerQueue'));
    }
    playerState.queue = buildQueue();
    document.addEventListener('pointerdown', prepareMedia, { passive: true });
    if (!playerEl) return;

    audio.addEventListener('volumechange', syncVolumeUI);
    const volRange = $('#playerVol');
    if (volRange) {
      volRange.addEventListener('input', () => setVolumeFromInput(volRange.value));
      volRange.addEventListener('change', () => setVolumeFromInput(volRange.value));
    }
    syncVolumeUI();
    audio.addEventListener('play', () => { resumeAudioGraph(); bgmPauseByAlbum(); syncPlayerUI(); });
    audio.addEventListener('pause', () => { syncPlayerUI(); if (reduceMotion) drawViz(performance.now()); });
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('durationchange', updateProgress);
    audio.addEventListener('loadedmetadata', updateProgress);

    // Spectrum strip: keep its backing store in sync with layout changes.
    let vizResizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(vizResizeTimer);
      vizResizeTimer = window.setTimeout(() => {
        if (!playerEl || !playerEl.classList.contains('is-show')) return;
        sizeViz();
      }, 150);
    }, { passive: true });

    // Mobile browsers may suspend the AudioContext when the tab is hidden or after a call:
    // try to wake it whenever the visitor touches the page or returns to it.
    const wakeAudioGraph = () => { if (playerState.ready && !audio.paused) resumeAudioGraph(); };
    document.addEventListener('pointerdown', wakeAudioGraph, { passive: true });
    document.addEventListener('touchstart', wakeAudioGraph, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wakeAudioGraph(); });
    audio.addEventListener('ended', () => {
      if (playerState.queue.length <= 1) {
        if (bgm.autoPaused && bgm.mode === 'on') { bgm.autoPaused = false; bgmPlay(); }
        syncPlayerUI();
        return;
      }
      stepTrack(1);
    });
    audio.addEventListener('error', () => {
      if (!playerState.ready || retryOriginal(audio)) return;
      const item = playerState.queue[playerState.index];
      toast(`音频无法播放：${item ? item.title : ''}`);
      syncPlayerUI();
    });

    // progress bar: click + drag to seek
    const bar = $('#playerBar');
    if (bar) {
      const seek = (clientX) => {
        const rect = bar.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        if (isFinite(audio.duration) && audio.duration > 0) {
          audio.currentTime = pct * audio.duration;
          updateProgress();
        }
      };
      let dragging = false;
      bar.addEventListener('pointerdown', (e) => {
        if (!playerState.ready) return;
        dragging = true;
        bar.classList.add('is-drag');
        try { bar.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        seek(e.clientX);
      });
      bar.addEventListener('pointermove', (e) => { if (dragging) seek(e.clientX); });
      const endDrag = () => { dragging = false; bar.classList.remove('is-drag'); };
      bar.addEventListener('pointerup', endDrag);
      bar.addEventListener('pointercancel', endDrag);
      bar.addEventListener('keydown', (e) => {
        if (!playerState.ready || !isFinite(audio.duration)) return;
        if (e.key === 'ArrowRight') { audio.currentTime = Math.min(audio.duration, audio.currentTime + 5); updateProgress(); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { audio.currentTime = Math.max(0, audio.currentTime - 5); updateProgress(); e.preventDefault(); }
      });
    }

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', () => togglePlay());
        navigator.mediaSession.setActionHandler('pause', () => togglePlay());
        navigator.mediaSession.setActionHandler('previoustrack', () => stepTrack(-1));
        navigator.mediaSession.setActionHandler('nexttrack', () => stepTrack(1));
      } catch (err) { /* ignore */ }
    }
  }

  /* ---------------------------------------------------------
     Background music — 꽃 (FLOWER) instrumental, home page mini controller
     · Autoplays at 30% volume (falls back to the first user interaction when
       the browser blocks autoplay), loops, and keeps playing across pages.
     · The mini controller lives on the home page only: play / pause, volume
       slider and close (closes into a small flower that can bring it back).
     · Playing any album track pauses the BGM; closing the album player (or a
       single track ending) resumes it if it was only paused for the album.
     --------------------------------------------------------- */
  const BGM_SRC = 'assets/audio/bgm-flower-instrumental.mp3';
  const BGM_STORE = 'jisoo_bgm_v1';
  const BGM_GESTURES = ['pointerdown', 'touchstart', 'keydown'];
  const bgmAudio = $('#entryAudio') || new Audio(BGM_SRC);
  bgmAudio.loop = true;
  bgmAudio.preload = 'none'; // loaded only when the home page actually starts it (no wasted bytes on sub-pages)
  // 默认静音（'paused'）：只有访客主动选择「伴随音乐进入」或点击控制器播放后才出声
  const bgm = { mode: 'paused', volume: 0.3, autoPaused: false, pending: false, failed: false };

  const DAY_SRC = 'assets/audio/jisoo-day-2027.mp3';
  const DAY_SESSION = DAY_KEY + ':player';
  let dayTrack = null;
  function saveDayTrack() {
    try {
      if (dayTrack) sessionStorage.setItem(DAY_SESSION, JSON.stringify({
        ...dayTrack, mode: bgm.mode, volume: bgm.volume, muted: bgmAudio.muted, position: bgmAudio.currentTime
      }));
      else sessionStorage.removeItem(DAY_SESSION);
    } catch (_) { /* storage disabled */ }
  }
  function switchTrack(src, position = 0) {
    disarmBgmGesture();
    bgm.pending = bgm.failed = bgm.autoPaused = false;
    bgmAudio.pause();
    bgmAudio.src = src;
    bgmAudio.loop = true;
    if (position > 0) bgmAudio.currentTime = position;
    const meta = $('#bgmCtl .bgm-meta');
    if (meta) {
      $('b', meta).textContent = dayTrack ? '生日快乐歌' : '꽃 FLOWER';
      $('small', meta).textContent = dayTrack ? '庆生圆舞曲' : 'BGM · 伴奏';
    }
  }
  function startDayTrack() {
    dayTrack = { originalTime: bgmAudio.currentTime, originalMode: bgm.mode,
      resume: !bgmAudio.paused && !bgmAudio.muted && bgm.volume > 0 };
    switchTrack(DAY_SRC);
    bgmAudio.muted = false;
    bgm.mode = 'on';
    saveDayTrack();
    bgmPlay();
    bgmExpand();
  }
  function restoreDaySession() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(DAY_SESSION)); } catch (_) {}
    if (!saved || typeof saved !== 'object' || !['on','paused','closed'].includes(saved.mode) || !Number.isFinite(saved.volume)) return;

    dayTrack = saved;
    bgm.mode = saved.mode;
    bgm.volume = bgmAudio.volume = Math.max(0, Math.min(1, saved.volume));
    bgmAudio.muted = !!saved.muted;
    if (!dayActive(Date.now())) { endDayTrack(); return; }
    switchTrack(DAY_SRC, Number.isFinite(saved.position) ? saved.position : 0);
  }
  function endDayTrack() {
    const { originalTime, originalMode, resume } = dayTrack;
    dayTrack = null;
    const play = resume && bgm.mode === 'on' && !bgmAudio.muted && bgm.volume > 0 && !bgmAlbumBusy();
    if (!play && bgm.mode === 'on') bgm.mode = originalMode === 'closed' ? 'closed' : 'paused';
    switchTrack(BGM_SRC, originalTime);
    saveDayTrack();
    bgmSave();
    syncBgmUI();
    if (play) bgmMaybeStart();
  }


  function bgmSave() {
    if (dayTrack) {
      saveDayTrack();
      // Keep the ordinary player's preferences safe even if this tab closes before expiry.
      try {
        const mode = bgm.mode === 'on' ? dayTrack.originalMode : bgm.mode;
        localStorage.setItem(BGM_STORE, JSON.stringify({ mode, volume: bgm.volume }));
      } catch (_) {}
      return;
    }
    try { localStorage.setItem(BGM_STORE, JSON.stringify({ mode: bgm.mode, volume: bgm.volume })); } catch (err) { /* ignore */ }
  }
  function bgmLoad() {
    try {
      const raw = JSON.parse(localStorage.getItem(BGM_STORE) || 'null');
      if (raw && typeof raw === 'object') {
        if (raw.mode === 'on' || raw.mode === 'paused' || raw.mode === 'closed') bgm.mode = raw.mode;
        if (typeof raw.volume === 'number' && isFinite(raw.volume)) bgm.volume = Math.max(0, Math.min(1, raw.volume));
      }
    } catch (err) { /* ignore */ }
    bgmAudio.volume = bgm.volume;
  }
  function bgmAlbumBusy() { return !audio.paused && !audio.ended; }

  function disarmBgmGesture() {
    BGM_GESTURES.forEach((evt) => window.removeEventListener(evt, bgmGestureStart));
  }
  function bgmGestureStart(event) {
    if (bgm.mode !== 'on' || !bgmAudio.paused || bgm.failed) { disarmBgmGesture(); return; }
    const t = event.target;
    // Let the controller's own buttons and album tracks handle their own gestures.
    if (t && t.closest && (t.closest('#bgmCtl') || t.closest('[data-play-track]'))) return;
    if (bgmAlbumBusy()) { disarmBgmGesture(); return; }
    bgmPlay();
  }
  function armBgmGesture() {
    if (bgm.pending) return;
    bgm.pending = true;
    BGM_GESTURES.forEach((evt) => window.addEventListener(evt, bgmGestureStart, { passive: true }));
  }
  function bgmPlay() {
    if (dayTrack && !dayActive(Date.now())) { endDayTrack(); return; }
    if (bgm.failed && !dayTrack) return;
    if (bgm.failed) switchTrack(DAY_SRC);
    const requested = bgmAudio.src;
    if (bgmAlbumBusy()) audio.pause(); // background music takes over from a playing album
    bgm.autoPaused = false;
    bgmAudio.volume = bgm.volume;
    if (!dayTrack) bgmAudio.muted = false;
    const p = bgmAudio.play();
    if (p && p.catch) {
      p.catch((err) => {
        if (requested !== bgmAudio.src) return;
        if (err && err.name === 'NotAllowedError') {
          // Autoplay blocked by the browser: start on the visitor's first interaction instead.
          armBgmGesture();
        } else if (err && err.name !== 'AbortError') {
          bgm.failed = true;
        }
        syncBgmUI();
      });
    }
    syncBgmUI();
  }
  function bgmPauseByAlbum() {
    if (bgmAudio.paused) return;
    bgm.autoPaused = true;
    bgmAudio.pause();
    syncBgmUI();
  }
  // 开场信的两个进入方式
  function bgmChooseMusic() {
    bgm.mode = 'on';
    bgm.autoPaused = false;
    bgmSave();
    bgmPlay();
    bgmExpand();
  }
  function bgmChooseQuiet() {
    bgm.mode = 'paused';
    bgm.autoPaused = false;
    if (!bgmAudio.paused) bgmAudio.pause();
    bgmSave();
    syncBgmUI();
  }

  function bgmToggle() {
    if (bgm.mode === 'closed') return;
    if (bgmAudio.paused) {
      bgm.mode = 'on';
      bgmSave();
      bgmPlay();
    } else {
      bgm.mode = 'paused';
      bgm.autoPaused = false;
      bgmAudio.pause();
      bgmSave();
      syncBgmUI();
    }
  }
  function bgmClose() {
    bgm.mode = 'closed';
    bgm.autoPaused = false;
    window.clearTimeout(bgmIdleTimer);
    bgmAudio.pause();
    try { bgmAudio.currentTime = 0; } catch (err) { /* ignore */ }
    bgmSave();
    syncBgmUI();
  }
  function bgmReopen() {
    bgm.mode = 'on';
    bgm.autoPaused = false;
    bgmSave();
    bgmPlay();
    bgmExpand();
  }
  function bgmSetVolume(value) {
    const v = Math.max(0, Math.min(100, Number(value) || 0)) / 100;
    bgm.volume = v;
    bgmAudio.volume = v;
    bgmAudio.muted = false;
    bgmSave();
    syncBgmUI();
  }
  /* Idle behaviour: the pill shrinks into a little flower tab at the left edge after a few
     seconds without interaction; hovering (desktop) or tapping (touch) brings it back. */
  const BGM_IDLE_MS = 5000;
  let bgmIdleTimer = 0;
  let bgmHovering = false;

  function bgmExpand() {
    const ctl = $('#bgmCtl');
    if (!ctl || ctl.classList.contains('is-closed')) return;
    ctl.classList.remove('is-idle');
    bgmScheduleIdle();
  }
  function bgmCollapse(force) {
    const ctl = $('#bgmCtl');
    if (!ctl || ctl.classList.contains('is-closed')) return;
    if (!force) {
      if (bgmHovering) return;
      if (ctl.contains(document.activeElement) && document.activeElement && document.activeElement.matches(':focus-visible')) return;
    }
    ctl.classList.add('is-idle');
    window.clearTimeout(bgmIdleTimer);
  }
  function bgmScheduleIdle() {
    window.clearTimeout(bgmIdleTimer);
    const ctl = $('#bgmCtl');
    if (!ctl || ctl.classList.contains('is-closed')) return;
    bgmIdleTimer = window.setTimeout(() => {
      if (bgmHovering) return; // collapses on pointerleave instead
      const ctlNow = $('#bgmCtl');
      if (!ctlNow) return;
      if (ctlNow.contains(document.activeElement) && document.activeElement && document.activeElement.matches(':focus-visible')) {
        bgmScheduleIdle();
        return;
      }
      bgmCollapse();
    }, BGM_IDLE_MS);
  }

  function syncBgmUI() {
    const ctl = $('#bgmCtl');
    if (!ctl) return;
    const closed = bgm.mode === 'closed';
    const playing = !closed && !bgmAudio.paused && !bgmAudio.ended;
    ctl.hidden = bgm.failed && !dayTrack;
    ctl.classList.toggle('is-closed', closed);
    if (closed) ctl.classList.remove('is-idle');
    ctl.classList.toggle('is-playing', playing);
    ctl.classList.toggle('is-paused', !playing && !closed);
    const toggle = $('#bgmToggle');
    if (toggle) {
      toggle.setAttribute('aria-label', playing ? '暂停背景音乐' : '播放背景音乐');
      toggle.setAttribute('aria-pressed', String(playing));
    }
    const tab = $('#bgmTab');
    if (tab) tab.setAttribute('aria-label', closed ? '重新开启背景音乐' : '展开背景音乐控制器');
    const vol = $('#bgmVol');
    if (vol) {
      if (document.activeElement !== vol) vol.value = String(Math.round(bgm.volume * 100));
      vol.style.setProperty('--vol', `${Math.round(bgm.volume * 100)}%`);
    }
  }
  function bindBgmCtl() {
    const ctl = $('#bgmCtl');
    if (!ctl || ctl.dataset.bound === '1') return;
    ctl.dataset.bound = '1';
    ctl.addEventListener('click', (event) => {
      if (event.target.closest('#bgmCollapse')) { bgmCollapse(true); return; }
      if (event.target.closest('#bgmToggle')) { bgmToggle(); bgmScheduleIdle(); return; }
      if (event.target.closest('#bgmClose')) { bgmClose(); return; }
      if (event.target.closest('#bgmTab')) {
        if (bgm.mode === 'closed') { bgmReopen(); return; }
        bgmExpand();
      }
    });
    ctl.addEventListener('input', (event) => {
      if (event.target && event.target.id === 'bgmVol') { bgmSetVolume(event.target.value); bgmScheduleIdle(); }
    });
    // 鼠标悬浮不再弹开控制条（只做「悬浮时先不自动收起」）；打开 / 收起只由点击触发：
    // 点左下角小花标签展开，点控制条左侧小花按钮收起。
    ctl.addEventListener('pointerover', () => { bgmHovering = true; });
    ctl.addEventListener('pointerout', (event) => {
      if (event.relatedTarget && ctl.contains(event.relatedTarget)) return;
      bgmHovering = false;
      bgmScheduleIdle();
    });
    ctl.addEventListener('pointerdown', (event) => {
      // 仅点击标签 / 控制条内部时保持展开；悬浮本身不再展开
      if (event.target.closest && event.target.closest('#bgmTab, .bgm-pill')) bgmExpand();
    });
    ctl.addEventListener('focusin', () => { bgmExpand(); });
    ctl.addEventListener('focusout', () => { bgmScheduleIdle(); });
    syncBgmUI();
    bgmScheduleIdle();
  }
  function bgmMaybeStart() {
    if (bgm.mode !== 'on' || bgm.failed) return;
    // 开场信还开着时先不自动播放，等访客在信里选「伴随音乐进入 / 安静进入」
    if (letterOverlay && !letterOverlay.classList.contains('is-hidden')) return;
    if (!bgmAudio.paused || bgm.autoPaused || bgmAlbumBusy()) return;
    bgmPlay();
  }
  function initBgm() {
    bgmLoad();
    restoreDaySession();
    const choice = letterOverlay && letterOverlay.dataset.entry;
    if (!dayTrack && (choice === 'quiet' || choice === 'music')) {
      const pausedByVisitor = bgmAudio.paused && bgmAudio.currentTime > 0;
      bgm.mode = choice === 'music' && !pausedByVisitor ? 'on' : 'paused';
      bgmSave();
    }
    window.addEventListener('pagehide', saveDayTrack);
    bgmAudio.addEventListener('playing', () => { bgm.pending = false; disarmBgmGesture(); syncBgmUI(); });
    bgmAudio.addEventListener('play', syncBgmUI);
    bgmAudio.addEventListener('pause', syncBgmUI);
    bgmAudio.addEventListener('error', () => { bgm.failed = true; syncBgmUI(); });
    bindBgmCtl();
    if (bgmAudio.id === 'entryAudio') {
      bgmAudio.controls = false;
      bgmAudio.hidden = true;
    }
    bgmMaybeStart();

    // 视频与背景音乐协调：B 站 iframe 无法可靠读取播放状态，这里用「焦点进入视频 iframe」作为近似信号：
    // 访客点击视频区域时页面失焦 → 暂停背景音乐；回到页面且没有专辑在播时恢复。这样不会出现两路声音叠在一起。
    let bgmPausedForVideo = false;
    window.addEventListener('blur', () => {
      const ae = document.activeElement;
      if (ae && ae.tagName === 'IFRAME' && ae.closest && ae.closest('.video-frame') && !bgmAudio.paused) {
        bgmPausedForVideo = true;
        bgmAudio.pause();
        syncBgmUI();
      }
    });
    window.addEventListener('focus', () => {
      if (!bgmPausedForVideo) return;
      bgmPausedForVideo = false;
      if (bgm.mode === 'on' && bgmAudio.paused && !bgm.autoPaused && !bgmAlbumBusy()) bgmPlay();
    });
  }

  /* ---------------------------------------------------------
     Guestbook — cloud-shared, anonymous (Supabase PostgREST)
     No login, no server of our own: the static page talks straight to the
     cloud database with the public anon key, and every write goes through
     SECURITY DEFINER RPCs (see docs/guestbook-supabase.sql).
     When no project is configured in assets/js/guestbook-config.js the wall
     stays usable as a clearly-labelled local demo.
     --------------------------------------------------------- */
  const GB_CFG = Object.assign({
    provider: 'supabase',
    url: '',
    anonKey: '',
    table: 'guestbook_notes',
    rpc: { add: 'guestbook_add', like: 'guestbook_like', remove: 'guestbook_delete', status: 'guestbook_status' },
    limit: 120
  }, window.JISOO_GUESTBOOK || {});
  const GB_KEYS = { token: 'jisoo_gb_token_v1', mine: 'jisoo_gb_mine_v1', liked: 'jisoo_gb_liked_v1', pending: 'jisoo_gb_pending_v1' };
  const gb = { mode: 'local', notes: [], pending: [], loading: false, error: '', token: '', mine: [], liked: [], submitting: false, syncingPending: false, pendingTimer: 0, pendingTries: 0 };

  function todayString() {
    const d = new Date();
    return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
  }

  function renderStampPicker() {
    const box = $('#stampPicker');
    if (!box) return;
    box.innerHTML = STAMPS.map((stamp) => `
      <button class="stamp-btn${stamp === state.selectedStamp ? ' is-active' : ''}" type="button" data-stamp="${stamp}" aria-label="选择花印 ${stamp}" aria-pressed="${stamp === state.selectedStamp}">${stamp}</button>
    `).join('');
  }

  function gbStore(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (err) { return fallback; }
  }
  function gbSave(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* ignore */ }
  }
  // Anonymous ownership token: generated once per browser, only its SHA-256 hash
  // reaches the cloud. It lets this browser delete its own notes and de-duplicate likes.
  function gbToken() {
    if (gb.token) return gb.token;
    let token = '';
    try { token = localStorage.getItem(GB_KEYS.token) || ''; } catch (err) { token = ''; }
    if (!/^[a-f0-9]{24,64}$/i.test(token)) {
      const bytes = new Uint8Array(16);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
      else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
      token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      try { localStorage.setItem(GB_KEYS.token, token); } catch (err) { /* ignore */ }
    }
    gb.token = token;
    return token;
  }
  function gbCloudReady() {
    const url = String(GB_CFG.url || '').trim();
    const key = String(GB_CFG.anonKey || '').trim();
    // Accepts the new Publishable key (sb_publishable_...) or a legacy anon JWT (eyJ...).
    // Secret keys (sb_secret_...) are refused on purpose: they must never ship to a browser.
    if (/^sb_secret_/i.test(key)) return false;
    return GB_CFG.provider === 'supabase' && /^https?:\/\/[^\s/]+/i.test(url) && (/^sb_publishable_/i.test(key) ? key.length > 20 : /^eyJ/i.test(key) && key.length > 60);
  }
  // Accepts either the bare project URL or the REST endpoint (.../rest/v1/) pasted from the dashboard.
  function gbBase() { return String(GB_CFG.url || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/i, ''); }
  function gbHeaders(extra) {
    const key = String(GB_CFG.anonKey || '').trim();
    // New Supabase "Publishable key" (sb_publishable_...) is NOT a JWT and must only be sent
    // on the apikey header. Legacy anon keys (eyJ...) are JWTs and also go in Authorization.
    const headers = { apikey: key, 'Content-Type': 'application/json', Accept: 'application/json' };
    if (/^eyJ/i.test(key)) headers.Authorization = `Bearer ${key}`;
    return Object.assign(headers, extra || {});
  }
  function gbFmtDate(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return todayString();
    return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
  }
  function gbNormalize(row) {
    const id = String(row.id);
    return {
      id,
      name: row.name || '匿名',
      text: row.body != null ? row.body : (row.text || ''),
      stamp: row.stamp || STAMPS[0],
      date: row.date || (row.created_at ? gbFmtDate(row.created_at) : todayString()),
      likes: Number(row.likes) || 0,
      mine: gb.mine.indexOf(id) >= 0,
      liked: gb.liked.indexOf(id) >= 0
    };
  }
  function gbRequest(path, options) {
    return fetch(`${gbBase()}${path}`, options).then((res) => res.text().then((text) => {
      let data = null;
      if (text) { try { data = JSON.parse(text); } catch (err) { data = text; } }
      if (!res.ok) {
        const msg = (data && (data.message || data.error_description || data.error || data.hint)) || `HTTP ${res.status}`;
        const err = new Error(String(msg));
        err.code = String(msg).toLowerCase();
        throw err;
      }
      return data;
    }));
  }
  function gbRpc(name, payload) {
    return gbRequest(`/rest/v1/rpc/${encodeURIComponent(name)}`, { method: 'POST', headers: gbHeaders(), body: JSON.stringify(payload) });
  }
  function gbFriendlyError(err) {
    const code = String((err && (err.code || err.message)) || '').toLowerCase();
    if (/rate_limited|too many|frequency/.test(code)) return '留言太频繁啦，休息几分钟再来吧';
    if (/duplicate/.test(code)) return '这句话刚刚已经贴过啦';
    if (/invalid_name/.test(code)) return '昵称需要 1–16 个字';
    if (/invalid_body/.test(code)) return '留言需要 1–120 个字';
    if (/invalid_token/.test(code)) return '本机身份校验失败，请刷新页面后重试';
    if (/not_found/.test(code)) return '这条留言已经不存在了';
    if (/failed to fetch|networkerror|load failed|network request failed/.test(code)) return '网络连接失败，请检查网络后再试';
    return '云端暂时开小差了，请稍后再试';
  }

  function gbLocalLoad() {
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (err) { stored = null; }
    if (Array.isArray(stored) && stored.length) {
      gb.notes = stored.map((n) => ({ ...n, mine: !!n.mine, liked: !!n.liked }));
    } else {
      gb.notes = DATA.seedNotes.map((n) => ({ ...n, mine: false, liked: false }));
    }
  }
  function gbLocalSave() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(gb.notes)); return true; } catch (err) { return false; }
  }

  // ---- 留言审核：待审核 / 未通过留言只保存在本机（localStorage），其他访客不可见 ----
  function gbSavePending() {
    try { localStorage.setItem(GB_KEYS.pending, JSON.stringify(gb.pending)); } catch (err) { /* ignore */ }
  }
  function gbPendingActive() {
    return gb.mode === 'cloud' && gb.pending.some((n) => n && n.id && n.status !== 'rejected');
  }
  function gbSyncPending() {
    if (gb.mode !== 'cloud' || gb.syncingPending) return Promise.resolve(false);
    const ids = gb.pending.map((n) => n && n.id).filter(Boolean);
    if (!ids.length) return Promise.resolve(false);
    gb.syncingPending = true;
    return gbRpc(GB_CFG.rpc.status || 'guestbook_status', { p_ids: ids }).then((rows) => {
      const map = {};
      (Array.isArray(rows) ? rows : []).forEach((r) => { if (r && r.id) map[r.id] = r.status; });
      let publishedNow = false, rejectedNow = false;
      gb.pending = gb.pending.filter((n) => {
        const st = map[n.id];
        if (st === 'published') { publishedNow = true; return false; }
        if (st === 'rejected' || st === 'archived') { if (n.status !== 'rejected') rejectedNow = true; n.status = 'rejected'; return true; }
        if (!st) return false;
        n.status = 'pending';
        return true;
      });
      gbSavePending();
      gb.syncingPending = false;
      if (rejectedNow) toast('有一条留言未通过审核（仅自己可见）');
      if (publishedNow) {
        toast('你的留言已通过审核，所有访客都能看见了');
        return gbLoad(false).then(() => true);
      }
      gbRenderAll();
      return false;
    }).catch(() => { gb.syncingPending = false; return false; });
  }
  function gbSchedulePendingCheck() {
    if (gb.mode !== 'cloud') return;
    if (!gbPendingActive()) return;
    if (gb.pendingTimer) return;
    gb.pendingTries = 0;
    const tick = () => {
      gb.pendingTimer = 0;
      if (!gbPendingActive()) return;
      if (document.hidden) { gb.pendingTimer = window.setTimeout(tick, 15000); return; }
      gbSyncPending().then(() => {
        gb.pendingTries += 1;
        if (gb.pendingTries < 6 && gbPendingActive()) gb.pendingTimer = window.setTimeout(tick, 15000);
      });
    };
    gb.pendingTimer = window.setTimeout(tick, 12000);
  }

  function gbLoad(manual) {
    if (!gbCloudReady()) {
      gb.mode = 'local'; gb.loading = false; gb.error = '';
      gbLocalLoad(); gbRenderAll();
      if (manual) toast('当前为本地演示模式，留言只保存在这台设备');
      return Promise.resolve();
    }
    gb.mode = 'cloud'; gb.loading = true; gb.error = '';
    gbRenderAll();
    const limit = Math.max(1, Math.min(200, Number(GB_CFG.limit) || 120));
    const query = `/rest/v1/${encodeURIComponent(GB_CFG.table)}?select=id,name,body,stamp,likes,created_at&order=created_at.desc&limit=${limit}`;
    return gbRequest(query, { headers: gbHeaders(), cache: 'no-store' }).then((rows) => {
      gb.notes = Array.isArray(rows) ? rows.map(gbNormalize) : [];
      gb.error = '';
    }).catch((err) => {
      gb.error = gbFriendlyError(err);
      gb.notes = [];
    }).then(() => {
      gb.loading = false;
      gbRenderAll();
      if (manual) toast(gb.error ? gb.error : '留言墙已刷新');
      if (gb.mode === 'cloud' && !gb.error && gb.pending.length) gbSyncPending();
    });
  }

  function gbStatus() {
    const pill = $('#guestbookStatus');
    const text = $('#guestbookStatusText');
    const hint = $('#guestbookHint');
    if (!pill || !text) return;
    pill.classList.remove('is-live', 'is-local', 'is-error');
    if (gb.mode === 'cloud') {
      if (gb.error) { pill.classList.add('is-error'); text.textContent = '云端连接失败'; }
      else if (gb.loading) { pill.classList.add('is-local'); text.textContent = '连接云端中'; }
      else { pill.classList.add('is-live'); text.textContent = '云端共享 · 审核后公开'; }
    } else {
      pill.classList.add('is-local'); text.textContent = '本地演示 · 未连接云端';
    }
    if (hint) {
      hint.textContent = gb.mode === 'cloud'
        ? '留言提交后会先进入审核（机器自动审核 + 人工复核），通过后才会展示给所有访客；审核期间只有你自己能看到。昵称与内容会保存到云端，请勿填写个人隐私；删除权限只绑定当前浏览器。'
        : '当前为本地演示模式：留言只保存在这台设备的浏览器里，其他访客看不到。在 assets/js/guestbook-config.js 填入云端地址与公开密钥后，即可开启所有人共享的云端留言墙。';
    }
  }

  function gbSkeleton() {
    return Array.from({ length: 4 }, () => '<div class="note-skel"><i></i><i></i><i></i></div>').join('');
  }

  function gbRenderSummary() {
    const el = $('#notesSummary');
    const btn = $('#notesRefresh');
    if (btn) btn.classList.toggle('is-busy', gb.loading);
    if (!el) return;
    if (gb.loading) { el.textContent = '正在读取留言…'; return; }
    if (gb.mode === 'cloud' && gb.error) { el.textContent = `云端连接失败 · ${gb.error}`; return; }
    const from = gb.mode === 'cloud' ? '来自所有来访的 XIUQI' : '本地演示，仅自己可见';
    const pendingCount = gb.mode === 'cloud' ? gb.pending.filter((n) => n && n.status !== 'rejected').length : 0;
    el.innerHTML = `共 <b>${gb.notes.length}</b> 条公开留言${pendingCount ? ` · <b>${pendingCount}</b> 条待审核（仅自己可见）` : ''} · ${from}`;
  }

  function gbRenderWall() {
    const wall = $('#notesWall');
    if (!wall) return;
    if (gb.loading && !gb.notes.length && !gb.pending.length) { wall.innerHTML = gbSkeleton(); return; }
    if (gb.mode === 'cloud' && gb.error) {
      wall.innerHTML = `<div class="notes-state"><b>留言墙暂时没有连上云端</b><p>${escapeHTML(gb.error)}<br>你写好的留言不会丢，稍后重新连接再贴一次就好。</p><button class="btn btn--ghost btn--sm" type="button" id="notesRetry">重新连接</button></div>`;
      return;
    }
    const publishedIds = {};
    gb.notes.forEach((n) => { publishedIds[n.id] = true; });
    // 仅本机可见：待审核 / 未通过审核的留言（不会从云端读回给其他访客）
    const localPending = gb.mode === 'cloud' ? gb.pending.filter((n) => n && n.id && !publishedIds[n.id]) : [];
    const pendingHTML = localPending.map((note) => {
      const rejected = note.status === 'rejected';
      return `
      <article class="note is-review${rejected ? ' is-rejected' : ''}${note.id === state.newNoteId ? ' is-new' : ''}" data-note-id="${escapeHTML(note.id)}">
        <span class="note-stamp" aria-hidden="true">${escapeHTML(note.stamp)}</span>
        <span class="note-review ${rejected ? 'note-review--rejected' : 'note-review--pending'}">${rejected ? '未通过审核 · 仅自己可见' : '待审核 · 仅自己可见'}</span>
        <p class="note-text">${escapeHTML(note.text)}</p>
        <div class="note-foot">
          <div class="note-who">
            <span class="note-name">${escapeHTML(note.name)}</span>
            <span class="note-date">${escapeHTML(note.date)}</span>
            <span class="note-mine">我的留言</span>
          </div>
          <div class="note-actions">
            <button class="note-del" type="button" data-delete-note="${escapeHTML(note.id)}">删除</button>
          </div>
        </div>
      </article>`;
    }).join('');
    const publishedHTML = gb.notes.map((note) => `
      <article class="note${note.id === state.newNoteId ? ' is-new' : ''}">
        <span class="note-stamp" aria-hidden="true">${escapeHTML(note.stamp)}</span>
        <p class="note-text">${escapeHTML(note.text)}</p>
        <div class="note-foot">
          <div class="note-who">
            <span class="note-name">${escapeHTML(note.name)}</span>
            <span class="note-date">${escapeHTML(note.date)}</span>
            ${note.mine ? '<span class="note-mine">我的留言</span>' : ''}
          </div>
          <div class="note-actions">
            <button class="note-like${note.liked ? ' is-liked' : ''}" type="button" data-like="${escapeHTML(note.id)}" aria-label="给这条留言点赞" aria-pressed="${!!note.liked}">${note.liked ? '♥' : '♡'} ${Number(note.likes) || 0}</button>
            ${note.mine ? `<button class="note-del" type="button" data-delete-note="${escapeHTML(note.id)}">删除</button>` : ''}
          </div>
        </div>
      </article>
    `).join('');
    if (!pendingHTML && !publishedHTML) {
      wall.innerHTML = `<div class="notes-state"><b>还没有留言</b><p>来写下第一句想对智秀说的话吧。</p></div>`;
      return;
    }
    wall.innerHTML = pendingHTML + publishedHTML;
    state.newNoteId = null;
  }

  function gbRenderAll() { gbStatus(); gbRenderSummary(); gbRenderWall(); }

  function gbSubmit(event) {
    event.preventDefault();
    if (gb.submitting) return;
    const nameInput = $('#noteName');
    const textInput = $('#noteText');
    const countEl = $('#noteCount');
    const btn = $('#noteSubmit');
    if (!nameInput || !textInput) return;
    const name = nameInput.value.trim();
    const text = textInput.value.trim();
    if (!name) { toast('先写一个昵称吧'); nameInput.focus(); return; }
    if (!text) { toast('想说的话还没有写呢'); textInput.focus(); return; }
    const payload = { name: name.slice(0, 16), text: text.slice(0, 120), stamp: state.selectedStamp };

    gb.submitting = true;
    if (btn) {
      btn.dataset.label = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = gb.mode === 'cloud' ? '正在贴到云端…' : '正在贴上…';
    }

    const finish = (ok, note, message, isPending) => {
      gb.submitting = false;
      if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.label || '贴到留言墙 <span>✿</span>'; }
      if (!ok) { toast(message); return; }
      if (isPending) {
        gb.pending.unshift(note);
        gbSavePending();
        state.newNoteId = note.id;
        gbSchedulePendingCheck();
      } else {
        gb.notes.unshift(note);
        state.newNoteId = note.id;
        if (gb.mode !== 'cloud') gbLocalSave();
      }
      textInput.value = '';
      if (countEl) countEl.textContent = '0';
      gbRenderAll();
      toast(message);
      const first = $('#notesWall .note');
      if (first) first.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
    };

    if (gb.mode === 'cloud') {
      if (gb.error) { finish(false, null, gb.error); return; }
      gbRpc(GB_CFG.rpc.add, { p_name: payload.name, p_body: payload.text, p_stamp: payload.stamp, p_token: gbToken() }).then((row) => {
        const saved = Array.isArray(row) ? row[0] : row;
        if (!saved || !saved.id) throw new Error('empty_response');
        const note = gbNormalize(saved);
        note.mine = true;
        gb.mine.push(note.id); gbSave(GB_KEYS.mine, gb.mine);
        const pendingNote = { id: note.id, name: note.name, text: note.text, stamp: note.stamp, date: note.date, createdAt: saved.created_at || new Date().toISOString(), status: 'pending' };
        finish(true, pendingNote, '已提交 · 审核通过后所有访客可见（当前仅自己可见）', true);
      }).catch((err) => {
        finish(false, null, gbFriendlyError(err));
      });
    } else {
      const note = { id: 'u' + Date.now().toString(36) + Math.floor(Math.random() * 100), ...payload, date: todayString(), likes: 0, mine: true, liked: false };
      finish(true, note, '已贴到本地留言墙 · 仅这台设备可见');
    }
  }

  function gbLike(id, btnEl) {
    const note = gb.notes.find((n) => n.id === id);
    if (!note || note.liked) return;
    if (gb.mode === 'cloud') {
      if (btnEl) btnEl.disabled = true;
      gbRpc(GB_CFG.rpc.like, { p_id: id, p_token: gbToken() }).then((res) => {
        note.likes = res && res.likes != null ? Number(res.likes) : note.likes + 1;
        note.liked = true;
        if (gb.liked.indexOf(id) < 0) { gb.liked.push(id); gbSave(GB_KEYS.liked, gb.liked); }
        gbRenderWall();
      }).catch((err) => {
        if (btnEl) btnEl.disabled = false;
        toast(gbFriendlyError(err));
      });
      return;
    }
    note.likes = (Number(note.likes) || 0) + 1;
    note.liked = true;
    if (gb.liked.indexOf(id) < 0) { gb.liked.push(id); gbSave(GB_KEYS.liked, gb.liked); }
    gbLocalSave();
    gbRenderWall();
  }

  function gbDelete(id) {
    const note = gb.notes.find((n) => n.id === id) || gb.pending.find((n) => n.id === id);
    if (!note) return;
    if (!(note.mine || gb.pending.some((n) => n.id === id))) return;
    if (!window.confirm('删除这条留言？删除后无法恢复。')) return;
    const done = (message) => {
      gb.notes = gb.notes.filter((n) => n.id !== id);
      gb.pending = gb.pending.filter((n) => n.id !== id); gbSavePending();
      gb.mine = gb.mine.filter((x) => x !== id); gbSave(GB_KEYS.mine, gb.mine);
      if (gb.mode !== 'cloud') gbLocalSave();
      gbRenderAll();
      toast(message);
    };
    if (gb.mode === 'cloud') {
      gbRpc(GB_CFG.rpc.remove, { p_id: id, p_token: gbToken() }).then((ok) => {
        done(ok === false ? '没有找到这条留言，可能已经被删除' : '已从云端删除这条留言');
      }).catch((err) => { toast(gbFriendlyError(err)); });
      return;
    }
    done('已删除这条留言');
  }

  function initGuestbook() {
    if (!$('#notesWall') || !$('#letterForm')) return;
    gb.token = '';
    gb.mine = gbStore(GB_KEYS.mine, []); if (!Array.isArray(gb.mine)) gb.mine = [];
    gb.liked = gbStore(GB_KEYS.liked, []); if (!Array.isArray(gb.liked)) gb.liked = [];
    gb.pending = gbStore(GB_KEYS.pending, []);
    if (!Array.isArray(gb.pending)) gb.pending = [];
    // 只保留 7 天内、结构完整的本机待审核记录
    const keepAfter = Date.now() - 7 * 86400000;
    gb.pending = gb.pending.filter((n) => n && n.id && n.text && (!n.createdAt || Date.parse(n.createdAt) > keepAfter));
    gbSavePending();
    gb.notes = []; gb.error = ''; gb.loading = false; gb.submitting = false;
    gb.syncingPending = false; gb.pendingTimer = 0; gb.pendingTries = 0;
    renderStampPicker();

    const form = $('#letterForm');
    const textInput = $('#noteText');
    const countEl = $('#noteCount');
    if (textInput && countEl) textInput.addEventListener('input', () => { countEl.textContent = textInput.value.length; });

    const picker = $('#stampPicker');
    if (picker) {
      picker.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-stamp]');
        if (!btn) return;
        state.selectedStamp = btn.dataset.stamp;
        renderStampPicker();
      });
    }
    form.addEventListener('submit', gbSubmit);

    const wall = $('#notesWall');
    if (wall) {
      wall.addEventListener('click', (event) => {
        const likeBtn = event.target.closest('[data-like]');
        if (likeBtn) { gbLike(likeBtn.dataset.like, likeBtn); return; }
        const delBtn = event.target.closest('[data-delete-note]');
        if (delBtn) { gbDelete(delBtn.dataset.deleteNote); return; }
        if (event.target.closest('#notesRetry')) gbLoad(true);
      });
    }
    const refresh = $('#notesRefresh');
    if (refresh) refresh.addEventListener('click', () => gbLoad(true));

    if (gbCloudReady()) {
      gb.mode = 'cloud'; gb.loading = true;
      gbRenderAll();
      gbLoad(false);
    } else {
      gb.mode = 'local'; gb.loading = false;
      gbLocalLoad();
      gbRenderAll();
    }
  }

  /* ---------------------------------------------------------
     Site-wide search
     · One index generated from the shared data sources (data.js, gallery-bulk.js,
       build-generated search-static.js) — no hand-maintained duplicate entries.
     · Matching ignores case, extra spaces, full-width forms and Chinese/English
       punctuation; aliases, translations and Korean names are indexed.
     · Results are grouped by category with counts, keyboard navigable, keep a
       local history, and deep-link straight into the matching item.
     --------------------------------------------------------- */
  const search = $('#search');
  const searchInput = $('#searchInput');
  const searchResults = $('#searchResults');
  const searchMeta = $('#searchMeta');
  const SEARCH_HISTORY_KEY = 'jisoo_search_history_v1';
  const SEARCH_HISTORY_MAX = 8;
  const SEARCH_GROUP_ORDER = ['页面', '音乐', '影视', '动态', '年表', '荣誉', '时尚', '画报'];
  const SEARCH_GROUP_LIMIT = 6;
  const SEARCH_GROUP_LIMIT_MORE = 60;
  const SEARCH_HOT = ['FLOWER', 'CLICK', '雪滴花', '订阅男友', 'AMORTAGE', 'Dior', '2023', 'SBS', 'Sun Showers', 'Met Gala'];
  const SEARCH_ACTION_LABEL = { page: '跳转', music: '打开', track: '查看', ost: '打开', extra: '播放', drama: '查看', film: '查看', news: '查看', timeline: '定位', award: '定位', brand: '定位', 'fashion-mile': '定位', gallery: '看图' };
  const SEARCH_STATE = { expanded: {}, bulkLoaded: false, bulkLoading: false };

  // ---- text normalisation: case / full-width / Chinese & English punctuation / spacing
  const PUNCT_MAP = {
    '，': ',', '。': '.', '、': ',', '；': ';', '：': ':', '！': '!', '？': '?', '（': '(', '）': ')',
    '【': '[', '】': ']', '「': '"', '」': '"', '『': '"', '』': '"', '“': '"', '”': '"', '‘': "'", '’': "'",
    '《': '<', '》': '>', '〈': '<', '〉': '>', '·': ' ', '・': ' ', '—': '-', '–': '-', '～': '~', '　': ' ', '&': ' and '
  };
  function normText(value) {
    let s = String(value == null ? '' : value);
    try { s = s.normalize('NFKC'); } catch (err) { /* ignore */ }
    s = s.toLowerCase();
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      out += PUNCT_MAP[ch] != null ? PUNCT_MAP[ch] : ch;
    }
    return out.replace(/\s+/g, ' ').trim();
  }
  // Drops spaces, punctuation and symbols so "Snow Drop" / "Snowdrop" / "snow-drop" all match.
  function compactText(value) {
    return normText(value).replace(/[\s\p{P}\p{S}]/gu, '');
  }

  function makeSearchEntry(raw) {
    const title = String(raw.title || '');
    const sub = String(raw.sub || '');
    const aka = (Array.isArray(raw.aka) ? raw.aka : []).reduce((acc, a) => acc.concat(Array.isArray(a) ? a : [a]), []).filter(Boolean).map(String);
    const keywords = String(raw.keywords || '');
    const year = raw.year ? String(raw.year) : '';
    const full = [title, sub, aka.join(' '), keywords, year].join(' ');
    return {
      id: raw.id, group: raw.group, kind: raw.kind || '', title, sub,
      action: raw.action, target: raw.target || raw.value || '',
      year, weight: raw.weight || 0,
      nTitle: normText(title), cTitle: compactText(title),
      nAka: aka.map(normText), cAka: aka.map(compactText),
      nAll: normText(full), cAll: compactText(full)
    };
  }

  function addGallerySearchEntries(items, list) {
    list.forEach((g) => {
      const bulk = g.cat === 'bulk';
      const sub = String(g.sub || '');
      const year = (sub.match(/(20\d{2})/) || [])[1] || '';
      const source = /微博|ilovemyself/i.test(g.credit || '') ? '微博' : 'Instagram';
      items.push(makeSearchEntry({
        id: 'gallery:' + g.id, group: '画报', kind: bulk ? '图集' : (g.catLabel || '画报'),
        title: g.title || (bulk ? `${source} 图集` : '画报'),
        sub: bulk ? `${source} · ${sub.replace(/^(Instagram|微博)\s*·\s*/, '')}` : `${g.catLabel || ''} · ${sub}`,
        aka: bulk
          ? ['图集', source, 'gallery', '照片', '壁纸', g.catLabel || '']
          : [g.catLabel, g.cat, g.credit, source, '画报', '照片', 'gallery'],
        keywords: `${sub} ${g.credit || ''} ${g.catLabel || ''}`,
        year, action: 'gallery', target: { id: g.id }, weight: bulk ? -500 : 12
      }));
    });
  }

  function addBulkSearchEntries() {
    if (SEARCH_STATE.bulkLoaded) return;
    const bulk = (window.JISOO_GALLERY_BULK || []).filter((g) => g.cat === 'bulk');
    if (!bulk.length) return;
    SEARCH_STATE.bulkLoaded = true;
    addGallerySearchEntries(state.searchItems, bulk);
  }

  // The 2752 Weibo / Instagram captions live in gallery-bulk.js (635 KB). They are appended to the
  // index only when the visitor actually searches, so other pages never pay for that download.
  function ensureBulkSearchEntries() {
    if (SEARCH_STATE.bulkLoaded || SEARCH_STATE.bulkLoading) return;
    if (Array.isArray(window.JISOO_GALLERY_BULK)) { mergeBulkGallery(); addBulkSearchEntries(); return; }
    SEARCH_STATE.bulkLoading = true;
    loadPageScripts(['assets/js/gallery-bulk.js?v=20261226z84']).then(() => {
      SEARCH_STATE.bulkLoading = false;
      mergeBulkGallery();
      addBulkSearchEntries();
      if (search.classList.contains('is-open') && searchInput.value.trim()) renderSearch(searchInput.value);
    }).catch(() => { SEARCH_STATE.bulkLoading = false; });
  }

  function buildSearchIndex() {
    const items = [];
    const add = (raw) => items.push(makeSearchEntry(raw));
    const staticData = window.JISOO_SEARCH_STATIC || { awards: [], brands: [], fashionMiles: [] };

    // 1) all pages
    const pageAliases = {
      home: ['首页', '主页', 'Home', '首页栏目'], news: ['动态', '最新动态', '新闻', '资讯', 'News', '官方公告'],
      awards: ['荣誉', '获奖与荣誉', '奖项', '获奖记录', 'Awards', 'Honors'],
      fashion: ['时尚', '时尚与代言', '代言', '品牌', 'Fashion', 'Ambassadors'], music: ['音乐', '音乐作品', '专辑', '歌曲', 'Music', 'Albums', 'MV 播放量', '播放量追踪', '播放量统计', 'views'],
      acting: ['影视', '影视作品', '剧集', '电视剧', '电影', 'Acting', 'Dramas', 'Films'], gallery: ['画报', '画报与瞬间', '图集', '照片', 'Gallery', 'Photos'],
      magazine: ['杂志', '杂志封面', '封面', '内页', '封面大片', '杂志大片', 'Magazine', 'Magazines', 'Covers'],
      timeline: ['年表', '时间线', '大事年表', 'Timeline'], letters: ['留言', '留言簿', '留言墙', 'Letters', 'Guestbook']
    };
    const pageSubs = {
      home: '首屏 · 近期焦点 · 关于智秀', news: '自动采集 · 人工审核 · 官方与媒体来源', awards: '勋章、获奖、提名、一位与榜单', fashion: '品牌大使与时尚足迹',
      music: '专辑、单曲、MV 与播放量统计', acting: '剧集与电影作品', gallery: '2815 张高清图集 · 舞台 / 画报 / 日常',
      magazine: '杂志封面与内页大片 · VOGUE / ELLE / BAZAAR / W Korea…',
      timeline: '1995 — 2027 · 精简年表与详细动态', letters: '云端共享留言墙'
    };
    PAGES.forEach((p) => {
      add({ id: 'page:' + p.key, group: '页面', kind: '页面', title: p.label, sub: pageSubs[p.key] || '', aka: pageAliases[p.key] || [], keywords: '页面 栏目 导航 ' + p.file, action: 'page', target: p.file, weight: p.key === 'news' ? 26 : 30 });
    });
    add({ id: 'page:about', group: '页面', kind: '页面', title: '关于智秀', sub: '首页 · 她怎样走到今天', aka: ['关于', 'About', '金智秀', 'JISOO', '介绍'], keywords: '关于 生平 简介 介绍 首页', action: 'page', target: 'index.html#about', weight: 20 });

    // 2) albums + every track inside them
    DATA.music.forEach((m) => {
      const year = m.year || String(m.date || '').slice(0, 4);
      const trackNames = (m.tracks || []).map((t) => t.name).join(' ');
      add({
        id: 'music:' + m.id, group: '音乐', kind: '专辑', title: m.title, sub: `${m.type} · ${m.date} · ${m.status}`,
        aka: [m.aka || [], m.type, m.tags || [], year, '专辑', 'album'],
        keywords: `${m.tagline || ''} ${m.desc || ''} ${trackNames}`,
        year, action: 'music', target: { albumId: m.id }, weight: 25
      });
      (m.tracks || []).forEach((t) => {
        const isCollab = /合作/.test(m.type || '');
        add({
          id: `track:${m.id}:${t.no}`, group: '音乐', kind: isCollab ? '合作歌曲' : (/先行/.test(m.type || '') ? '先行曲' : '歌曲'), title: t.name,
          sub: `《${m.title}》· ${t.len || ''}`.replace(/ · $/, ''),
          aka: [t.aka || [], m.title, m.aka || [], m.type, m.tags || [], t.len || ''],
          keywords: `${m.title} ${m.type} ${m.tagline || ''} ${m.desc || ''} ${isCollab ? '合作 collab with' : ''}`,
          year, action: 'track', target: { albumId: m.id, trackId: `${m.id}:${t.no}` }, weight: 15
        });
      });
    });

    // 3) OST + collaboration + covers (extraTracks)
    if (DATA.ost) {
      const o = DATA.ost;
      add({ id: 'ost:' + o.id, group: '音乐', kind: 'OST', title: o.title, sub: `${o.type} · ${o.date}`, aka: [o.aka || [], 'OST', '影视原声', '原声带', '主题曲'], keywords: o.desc || '', year: String(o.date || '').slice(0, 4), action: 'ost', target: { id: o.id }, weight: 15 });
    }
    (DATA.extraTracks || []).forEach((t) => {
      add({ id: 'extra:' + t.id, group: '音乐', kind: '翻唱', title: t.name, sub: `${t.album} · ${t.albumNote}`, aka: [t.aka || [], t.album, '翻唱', 'cover', 'solo'], keywords: `${t.albumNote || ''} 特别舞台`, year: '', action: 'extra', target: { trackId: `extra:${t.id}` }, weight: 10 });
    });
    // MV 影像
    (DATA.mvs || []).forEach((m) => {
      add({ id: 'mv:' + m.id, group: '音乐', kind: 'MV', title: m.title, sub: `${m.sub || 'Official MV'} · ${m.date || ''}`, aka: [['MV', 'mv', '官方MV', '音乐视频'], m.sub || '', m.id], keywords: m.desc || '', year: String(m.date || '').slice(0, 4), action: 'mv', target: { id: m.id }, weight: 18 });
    });

    // 4) dramas (zh / en / ko / other titles) + character names + film
    DATA.dramas.forEach((d) => {
      const year = String(d.date || '').slice(0, 4);
      const baseAka = [d.en, d.alias, d.aka || [], d.platform, d.genre, '剧集', '电视剧', '韩剧', 'drama'].filter(Boolean);
      add({ id: 'drama:' + d.id, group: '影视', kind: '剧集', title: d.title, sub: `${d.en} · ${d.date} · 饰 ${d.role}`, aka: baseAka, keywords: `${d.role} ${d.tagline || ''} ${d.desc || ''} ${(d.highlights || []).join(' ')} ${d.where || ''}`, year, action: 'drama', target: { id: d.id }, weight: 25 });
      add({ id: 'role:' + d.id, group: '影视', kind: '角色', title: d.role, sub: `《${d.title}》· ${d.en}`, aka: [d.title, d.en, d.alias, d.aka || [], d.platform].filter(Boolean), keywords: `${d.title} ${d.en} 角色 饰演`, year, action: 'drama', target: { id: d.id }, weight: 5 });
    });
    if (DATA.film) {
      const f = DATA.film;
      const year = String(f.date || '').slice(0, 4);
      add({ id: 'film', group: '影视', kind: '电影', title: f.title, sub: `${f.en} · ${f.date} · 饰 ${f.role}`, aka: [f.en, f.aka || [], f.role, '电影', '电影出演', 'film'], keywords: `${f.role} ${f.desc || ''}`, year, action: 'film', target: { sel: '.film-strip' }, weight: 20 });
      add({ id: 'role:film', group: '影视', kind: '角色', title: f.role, sub: `电影《${f.title}》· ${f.en}`, aka: [f.title, f.en, f.aka || []], keywords: `${f.title} ${f.en} 角色 饰演`, year, action: 'film', target: { sel: '.film-strip' }, weight: 3 });
    }

    (DATA.filmCameos || []).forEach((f) => {
      const year = String(f.date || '').slice(0, 4);
      add({ id: 'film:' + f.id, group: '影视', kind: '电影', title: f.title, sub: `${f.en} · ${f.date} · 客串 ${f.role}`, aka: [f.en, f.ko, f.aka || [], f.role, '电影', '客串', 'cameo', 'film'], keywords: `${f.role} ${f.desc || ''}`, year, action: 'film', target: { sel: '#filmCameo' }, weight: 16 });
    });

    // 5) news (title + body keywords)
    DATA.news.forEach((n) => {
      add({ id: 'news:' + n.id, group: '动态', kind: '动态', title: n.title, sub: `${n.date} · ${n.cat}`, aka: [n.cat, n.thumbTitle, n.thumbSub, (n.links || []).map((l) => l.label)], keywords: `${n.body || ''} ${(n.links || []).map((l) => l.label).join(' ')}`, year: String(n.date || '').slice(0, 4), action: 'news', target: { id: n.id }, weight: 10 });
    });

    // 6) timeline events
    DATA.timeline.forEach((t, index) => {
      const cat = timelineCategory(t);
      add({ id: 'timeline:' + index, group: '年表', kind: '年表', title: t.title, sub: `${t.year}.${t.date} · ${cat}`, aka: [t.year, t.date, cat, t.future ? '即将发生' : ''], keywords: t.text || '', year: String(t.year || ''), action: 'timeline', target: { index }, weight: 8 });
    });

    // 7) awards (parsed from the awards page markup by tools/build-pages.js)
    const awardKinds = { medal: '勋章', win: '获奖', nom: '提名', show: '一位', list: '榜单', stat: '统计' };
    (staticData.awards || []).forEach((a, i) => {
      add({ id: 'award:' + a.k + ':' + i, group: '荣誉', kind: awardKinds[a.k] || '荣誉', title: a.title, sub: `${a.year} · ${a.sub}`, aka: [a.year, awardKinds[a.k], a.sub, '获奖', '荣誉', '奖项'], keywords: a.text || '', year: a.year || '', action: 'award', target: { sel: a.sel, idx: a.idx }, weight: 8 });
    });

    // 8) fashion brands + milestones
    (staticData.brands || []).forEach((b, i) => {
      add({ id: 'brand:' + i, group: '时尚', kind: '品牌', title: b.name, sub: `${b.role} · ${b.badge} · ${b.since}`, aka: [b.role, b.badge, b.since, '品牌', '代言', '大使', 'ambassador', 'fashion'], keywords: b.note || '', year: b.year || '', action: 'brand', target: { sel: '.brand-card', idx: b.idx }, weight: 18 });
    });
    (staticData.fashionMiles || []).forEach((m, i) => {
      add({ id: 'mile:' + i, group: '时尚', kind: '时尚足迹', title: m.text, sub: `${m.year} · 时尚足迹`, aka: [m.year, '时尚足迹', '时装周', 'milestone'], keywords: m.text || '', year: m.year || '', action: 'fashion-mile', target: { sel: '.fashion-miles li', idx: m.idx }, weight: 3 });
    });

    // 9) gallery — curated entries now; the bulk captions are appended on first search
    addGallerySearchEntries(items, DATA.gallery.filter((g) => g.cat !== 'bulk'));
    state.searchItems = items;
    if (window.__jisooBulkMerged || Array.isArray(window.JISOO_GALLERY_BULK)) addBulkSearchEntries();
    // 10) V1.2 采集并审核通过的新动态（异步加载完成后会再次调用追加）
    nwAddSearchEntries();
  }

  function searchEntryScore(e, qn, qCompact, tokens) {
    let score = 0;
    if (e.nTitle === qn || (qCompact && e.cTitle === qCompact)) score += 1000;
    else if (e.nTitle.startsWith(qn) || (qCompact && e.cTitle.startsWith(qCompact))) score += 620;
    else if (qn && e.nTitle.includes(qn)) score += 460;
    else if (qCompact && e.cTitle.includes(qCompact)) score += 440;
    if (!score) {
      for (let i = 0; i < e.nAka.length; i++) {
        const a = e.nAka[i];
        const ca = e.cAka[i];
        if (a === qn || (qCompact && ca === qCompact)) { score = 560; break; }
        if (a.startsWith(qn) || (qCompact && ca.startsWith(qCompact))) { score = Math.max(score, 360); }
        else if (a.includes(qn) || (qCompact && ca.includes(qCompact))) { score = Math.max(score, 300); }
      }
    }
    if (!score) {
      const inTitle = tokens.every((t) => {
        const ct = compactText(t);
        return e.nTitle.includes(t) || (ct && e.cTitle.includes(ct));
      });
      score = inTitle ? 380 : 150;
    }
    score += Math.max(0, 36 - Math.min(36, e.nTitle.length));
    if (e.year) { const y = Number(e.year); if (y) score += Math.max(0, Math.min(24, (y - 2015) * 2)); }
    score += e.weight || 0;
    return score;
  }

  function searchEntries(query) {
    const qn = normText(query);
    const tokens = qn.split(' ').filter(Boolean);
    if (!tokens.length) return [];
    const qCompact = compactText(query);
    const out = [];
    const items = state.searchItems;
    for (let i = 0; i < items.length; i++) {
      const e = items[i];
      let hit = false;
      if (qCompact && e.cAll.includes(qCompact)) hit = true;
      else if (e.nAll.includes(qn)) hit = true;
      else if (tokens.every((t) => {
        const ct = compactText(t);
        return e.nAll.includes(t) || (ct && e.cAll.includes(ct));
      })) hit = true;
      if (hit) out.push({ e, score: searchEntryScore(e, qn, qCompact, tokens) });
    }
    out.sort((a, b) => b.score - a.score || String(b.e.year || '').localeCompare(String(a.e.year || '')) || a.e.nTitle.length - b.e.nTitle.length);
    return out;
  }

  // ---- local search history
  function searchHistory() {
    try {
      const raw = JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string' && x.trim()).slice(0, SEARCH_HISTORY_MAX) : [];
    } catch (err) { return []; }
  }
  function saveSearchHistory(term) {
    const t = String(term || '').trim();
    if (!t) return;
    const list = searchHistory().filter((x) => normText(x) !== normText(t));
    list.unshift(t);
    try { localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(list.slice(0, SEARCH_HISTORY_MAX))); } catch (err) { /* ignore */ }
  }
  function clearSearchHistory() {
    try { localStorage.removeItem(SEARCH_HISTORY_KEY); } catch (err) { /* ignore */ }
  }

  function searchChipsHTML(list, cls) {
    return list.map((t) => `<button class="search-chip${cls ? ' ' + cls : ''}" type="button" data-search-term="${escapeHTML(t)}">${escapeHTML(t)}</button>`).join('');
  }

  function renderSearchDiscovery() {
    const hist = searchHistory();
    let html = '';
    if (hist.length) {
      html += `<section class="search-block"><div class="search-block-head"><span>最近搜索</span><button class="search-clear-history" type="button" data-search-clear-history>清除历史</button></div><div class="search-chips">${searchChipsHTML(hist, 'search-chip--history')}</div></section>`;
    }
    html += `<section class="search-block"><div class="search-block-head"><span>热门搜索</span><em>HOT</em></div><div class="search-chips">${searchChipsHTML(SEARCH_HOT)}</div></section>`;
    html += '<section class="search-block search-block--tip"><div class="search-block-head"><span>可以搜什么</span></div><p>专辑与每一首歌曲、合作曲 / OST / 翻唱、剧名与角色名（中英韩与常见译名）、动态、年表事件、奖项、时尚品牌、图集标题与年份——支持中英文与韩文、忽略大小写和标点。</p></section>';
    searchResults.innerHTML = html;
  }

  function renderSearch(query) {
    const raw = String(query == null ? '' : query);
    const q = raw.trim();
    state.searchIndex = 0;
    if (!q) {
      state.searchResults = [];
      if (searchMeta) searchMeta.textContent = '搜索专辑、歌曲、影视、动态、年表、荣誉、品牌与图集';
      renderSearchDiscovery();
      return;
    }
    ensureBulkSearchEntries();
    const hits = searchEntries(q);
    const total = hits.length;
    const groups = new Map();
    hits.forEach((h) => {
      if (!groups.has(h.e.group)) groups.set(h.e.group, []);
      groups.get(h.e.group).push(h);
    });
    // Group order follows each category's best hit (so an exact match always leads), then the fixed category order.
    const groupBest = (g) => groups.get(g)[0].score;
    const groupNames = Array.from(groups.keys()).sort((a, b) => (groupBest(b) - groupBest(a)) || (SEARCH_GROUP_ORDER.indexOf(a) - SEARCH_GROUP_ORDER.indexOf(b)));
    if (searchMeta) {
      searchMeta.innerHTML = total
        ? `找到 <b>${total}</b> 条结果 · 覆盖 ${groupNames.length} 个类别`
        : `没有找到与「${escapeHTML(q)}」相关的内容`;
    }
    if (!total) {
      searchResults.innerHTML = `<div class="search-empty"><b>换个关键词试试</b><span>可以搜索专辑、歌曲、剧名或角色名、动态、年表事件、奖项、品牌与图集，例如：</span><div class="search-chips search-chips--center">${searchChipsHTML(SEARCH_HOT.slice(0, 8))}</div></div>`;
      return;
    }
    const flat = [];
    let html = '';
    groupNames.forEach((g) => {
      const list = groups.get(g);
      const expanded = !!SEARCH_STATE.expanded[g];
      const limit = expanded ? SEARCH_GROUP_LIMIT_MORE : SEARCH_GROUP_LIMIT;
      const shown = list.slice(0, limit);
      html += `<div class="search-group-label"><span>${escapeHTML(g)}</span><em>${list.length}</em></div>`;
      shown.forEach((h) => {
        const e = h.e;
        const idx = flat.length;
        flat.push(e);
        html += `<button class="search-result${idx === 0 ? ' is-selected' : ''}" type="button" data-search-index="${idx}">
          <span class="sr-main"><b>${escapeHTML(e.title)}</b><small>${escapeHTML(e.sub)}</small></span>
          <span class="sr-side"><em class="sr-kind">${escapeHTML(e.kind || e.group)}</em><i class="sr-go">${escapeHTML(SEARCH_ACTION_LABEL[e.action] || '打开')}</i></span>
        </button>`;
      });
      if (list.length > shown.length) {
        html += `<button class="search-more" type="button" data-search-more="${escapeHTML(g)}">显示更多 · 该类别共 ${list.length} 条</button>`;
      }
    });
    state.searchResults = flat;
    searchResults.innerHTML = html;
  }

  function openSearch() {
    search.classList.add('is-open');
    search.setAttribute('aria-hidden', 'false');
    searchInput.value = '';
    SEARCH_STATE.expanded = {};
    renderSearch('');
    syncBodyLock();
    window.setTimeout(() => searchInput.focus({ preventScroll: true }), 80);
  }
  function closeSearch() {
    search.classList.remove('is-open');
    search.setAttribute('aria-hidden', 'true');
    syncBodyLock();
  }
  function moveSearchSelection(delta) {
    const buttons = $$('.search-result', searchResults);
    if (!buttons.length) return;
    state.searchIndex = (state.searchIndex + delta + buttons.length) % buttons.length;
    buttons.forEach((btn, i) => btn.classList.toggle('is-selected', i === state.searchIndex));
    buttons[state.searchIndex].scrollIntoView({ block: 'nearest' });
  }
  function openGalleryById(id) {
    if (!$('#galleryGrid')) return;
    state.galleryFilter = 'all';
    state.galleryYear = 'all';
    const list = visibleGallery();
    const idx = list.findIndex((g) => g.id === id);
    const size = galleryPageSize();
    const page = idx >= 0 ? Math.floor(idx / size) + 1 : 1;
    renderGallery(page);
    if (idx >= 0) openLightbox(idx % size);
  }

  function flashSearchTarget(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
    window.setTimeout(() => el.classList.remove('is-flash'), 2800);
  }

  // Deep-links: each result opens the exact album / track / drama modal / event / image / card.
  function openSearchResult(entry) {
    if (!entry) return;
    saveSearchHistory(searchInput.value.trim());
    closeSearch();
    const t = entry.target || {};
    const later = (fn, ms) => () => window.setTimeout(fn, ms == null ? 320 : ms);
    switch (entry.action) {
      case 'music':
        navigateTo('music.html', later(() => openMusic(t.albumId), 300));
        break;
      case 'track':
        navigateTo('music.html', later(() => {
          openMusic(t.albumId);
          window.setTimeout(() => {
            const row = document.querySelector(`.track-row[data-track-id="${t.trackId}"]`);
            if (row) flashSearchTarget(row);
          }, 180);
        }, 300));
        break;
      case 'ost':
        navigateTo('music.html', later(() => openMusic(t.id), 300));
        break;
      case 'mv':
        navigateTo('music.html', later(() => openMv(t.id), 340));
        break;
      case 'extra':
        navigateTo('music.html', later(() => playTrack(t.trackId), 380));
        break;
      case 'drama':
        navigateTo('acting.html', later(() => openDrama(t.id), 300));
        break;
      case 'film':
        navigateTo('acting.html', later(() => flashSearchTarget(document.querySelector(t.sel || '.film-strip')), 340));
        break;
      case 'news':
        openNewsInTimeline(t.id);
        break;
      case 'live-news':
        openLiveNews(t.id);
        break;
      case 'timeline':
        navigateTo('timeline.html', later(() => {
          setTimelineView('simple', false);
          // 搜索跳转时若年表仍带着分类 / 里程碑筛选，先复位，确保目标条目可见
          if (state.tlCat !== 'all' || state.tlMs) { state.tlCat = 'all'; state.tlMs = false; renderTimeline(); }
          window.setTimeout(() => flashSearchTarget(document.querySelector(`#timelineList .tl-item[data-tl-index="${t.index}"]`)), 140);
        }, 320));
        break;
      case 'award':
        navigateTo('awards.html', later(() => flashSearchTarget(document.querySelectorAll(t.sel)[t.idx]), 360));
        break;
      case 'brand':
      case 'fashion-mile':
        navigateTo('fashion.html', later(() => flashSearchTarget(document.querySelectorAll(t.sel)[t.idx]), 360));
        break;
      case 'gallery':
        navigateTo('gallery.html', later(() => openGalleryById(t.id), 400));
        break;
      default: {
        const [file, hash] = String(entry.target || 'index.html').split('#');
        navigateTo(file || 'index.html', () => { if (hash) window.setTimeout(() => scrollToSection('#' + hash), 420); });
      }
    }
  }

  function activateSearchItem(index) {
    const item = state.searchResults[index];
    if (!item) return;
    openSearchResult(item);
  }

  /* ---------------------------------------------------------
     Mobile nav
     --------------------------------------------------------- */
  function openMobileNav() {
    $('#mobileNav').classList.add('is-open');
    $('#mobileNav').setAttribute('aria-hidden', 'false');
    $('#menuBtn').setAttribute('aria-expanded', 'true');
    $('#mobileClose').focus({ preventScroll: true });
    syncBodyLock();
  }
  function closeMobileNav() {
    if ($('#mobileNav').contains(document.activeElement)) $('#menuBtn').focus({ preventScroll: true });
    $('#mobileNav').classList.remove('is-open');
    $('#mobileNav').setAttribute('aria-hidden', 'true');
    $('#menuBtn').setAttribute('aria-expanded', 'false');
    syncBodyLock();
  }

  function scrollToSection(selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - 66;
    window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  /* ---------------------------------------------------------
     Reveal + scroll spy + header/progress
     --------------------------------------------------------- */
  let revealObserver = null;
  function observeReveals() {
    const nodes = $$('.reveal:not(.in)');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      nodes.forEach((n) => n.classList.add('in'));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    }
    nodes.forEach((n) => revealObserver.observe(n));
  }

  /* ---------------------------------------------------------
     Scroll-linked highlights: timeline nodes light up while scrolling,
     stat numbers count up when they enter the viewport
     --------------------------------------------------------- */
  let tlLitObserver = null;
  function observeTimelineLit() {
    const items = $$('#timelineList .tl-item');
    if (!items.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('is-lit')); return; }
    if (!tlLitObserver) {
      tlLitObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => entry.target.classList.toggle('is-lit', entry.isIntersecting));
      }, { rootMargin: '-16% 0px -22% 0px', threshold: 0 });
    }
    tlLitObserver.disconnect();
    items.forEach((el) => tlLitObserver.observe(el));
  }

  let countObserver = null;
  function observeCountUps() {
    const nodes = $$('[data-count]');
    if (!nodes.length) return;
    const run = (el) => {
      if (el.dataset.counted === '1') return;
      el.dataset.counted = '1';
      const target = Number(el.dataset.count) || 0;
      if (reduceMotion || target <= 1) { el.textContent = String(target); return; }
      const dur = 1200;
      const t0 = performance.now();
      el.textContent = '0';
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    };
    if (reduceMotion || !('IntersectionObserver' in window)) { nodes.forEach(run); return; }
    if (!countObserver) {
      countObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { run(entry.target); obs.unobserve(entry.target); }
        });
      }, { threshold: 0.6 });
    }
    nodes.forEach((n) => { delete n.dataset.counted; countObserver.observe(n); });
  }

  /* ---------------------------------------------------------
     Fan easter eggs (2) — purely visual, no audio / network, reduced-motion aware
     1) FLOWER: type "flower" on a keyboard, or tap the hero title "JISOO"
        five times quickly → rose petals rain down.
     2) HAPPY JISOO DAY: type "0103", or tap the "BORN 1995 · 01·03" hero
        stamp five times quickly → pink & black confetti + a birthday ribbon.
     --------------------------------------------------------- */
  const fxCanvas = $('#fxCanvas');
  const eggRibbon = $('#eggRibbon');
  const PETAL_COLORS = ['#b32636', '#d9a7a0', '#e9c4bd', '#f3d9a4', '#8c2c39', '#c9566a'];
  const CONF_COLORS = ['#ff5fa2', '#ff8fbf', '#f3d9a4', '#1b1414', '#b32636', '#fbeae2'];
  // 集齐四个彩蛋的特殊样式：玫瑰金渐变花瓣 + 金色星光
  const ROSE_GOLD = [['#b32636', '#8c2c39', '#c9566a', '#a82a4a'], ['#f3d9a4', '#f6c9a8', '#e9c4bd', '#ffd98a']];
  const STAR_COLORS = ['#f3d9a4', '#fff3d6', '#f9e3da', '#ffd98a', '#ffffff'];
  const fx = { ctx: null, w: 0, h: 0, dpr: 1, parts: [], raf: 0, running: false, bursts: [], gen: 0, last: 0, ribbonTimer: 0, ribbonAt: 0 };
  let eggBuffer = '';
  const eggTaps = { kind: '', count: 0, at: 0 };

  // 徽章彩蛋（点击 5 次）：播放一次 Jisoo 笑声 + 花瓣雨；仅播放音频，不创建任何可见音频控制条
  const laughAudio = new Audio('assets/audio/jisoo-laugh.mp3');
  laughAudio.preload = 'none';
  laughAudio.volume = 0.95;
  // xiuqi 署名彩蛋（点击 5 次）：播放一次「Jisoo-我爱你」+ 花瓣雨；同样只播声音
  const loveAudio = new Audio('assets/audio/jisoo-love.mp3');
  loveAudio.preload = 'none';
  loveAudio.volume = 0.95;
  function playOneShot(audio, other, onEnded) {
    try {
      if (other) other.pause();
      audio.pause();
      audio.currentTime = 0;
      if (onEnded) {
        let fired = false;
        const dur = (isFinite(audio.duration) && audio.duration > 0) ? audio.duration * 1000 : 4000;
        const finish = () => {
          if (fired) return;
          fired = true;
          audio.removeEventListener('ended', finish);
          window.clearTimeout(timer);
          onEnded();
        };
        const timer = window.setTimeout(finish, dur + 800);
        audio.addEventListener('ended', finish);
        const p = audio.play();
        if (p && p.catch) p.catch(finish);
        return;
      }
      const p = audio.play();
      if (p && p.catch) p.catch(() => { /* 浏览器拦截时忽略 */ });
    } catch (err) { if (onEnded) onEnded(); }
  }
  function playLaugh() { stopFinaleAudio(); playOneShot(laughAudio, loveAudio); }
  function playLove() { stopFinaleAudio(); playOneShot(loveAudio, laughAudio); }
  // 四个彩蛋全部集齐后播放的「隐藏笑声」
  const allEggsAudio = new Audio('assets/audio/jisoo-all-eggs.mp3');
  allEggsAudio.preload = 'none';
  allEggsAudio.volume = 0.95;
  function playAllEggs() {
    try { laughAudio.pause(); loveAudio.pause(); } catch (err) { /* ignore */ }
    playOneShot(allEggsAudio, null);
  }
  // 集齐四个彩蛋时的音效（B 方案 + E 可打断）：
  // · 最后是「笑了」(4.4s 长笑声) → 不再连播两段笑声，直接用集齐笑2 替换它自己的笑声
  // · 最后是「我爱你」(1.4s 短句) → 先播「我爱你」，停 0.35s，再接集齐笑2
  // · 最后是 FLOWER / 生日（无音频）→ 直接播集齐笑2
  // · 播放期间点击页面任意处或按 Esc 立即停止
  let finalePlaying = false;
  let finaleTimer = 0;
  function stopFinaleAudio() {
    finalePlaying = false;
    window.clearTimeout(finaleTimer);
    try { laughAudio.pause(); loveAudio.pause(); allEggsAudio.pause(); } catch (err) { /* ignore */ }
  }
  function playFinaleAudio(kind) {
    stopFinaleAudio();
    finalePlaying = true;
    const done = () => { finalePlaying = false; };
    if (kind === 'love') {
      playOneShot(loveAudio, laughAudio, () => {
        if (!finalePlaying) return;
        finaleTimer = window.setTimeout(() => { if (finalePlaying) playOneShot(allEggsAudio, null, done); }, 350);
      });
      return;
    }
    playOneShot(allEggsAudio, null, done);
  }
  // 集齐 4/4 后：连点「秘密彩蛋 4/4」提示框 5 下，重播集齐笑声（Jisoo笑2）
  function replayFinaleAudio() {
    stopFinaleAudio();
    finalePlaying = true;
    playOneShot(allEggsAudio, null, () => { finalePlaying = false; });
  }
  const hintTaps = { count: 0, at: 0, timer: 0 };
  function handleEggHintTap() {
    if (eggFound.length < EGG_KINDS.length) return;
    const now = performance.now();
    if (now - hintTaps.at < 2600) hintTaps.count += 1; else hintTaps.count = 1;
    hintTaps.at = now;
    const box = $('#eggHint');
    if (box) {
      box.classList.remove('is-tap');
      void box.offsetWidth;
      box.classList.add('is-tap');
      window.clearTimeout(hintTaps.timer);
      hintTaps.timer = window.setTimeout(() => box.classList.remove('is-tap'), 380);
    }
    if (hintTaps.count >= 5) {
      hintTaps.count = 0; hintTaps.at = 0;
      replayFinaleAudio();
      toast('🎉 秘密花园全开 · 再听一次她的笑声', 2600);
    }
  }

  function fxResize() {
    if (!fxCanvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    fx.w = window.innerWidth; fx.h = window.innerHeight; fx.dpr = dpr;
    fxCanvas.width = Math.round(fx.w * dpr);
    fxCanvas.height = Math.round(fx.h * dpr);
  }

  function fxSpawn(kind, burst, gen) {
    const w = fx.w, h = fx.h;
    if (kind === 'finale-petal') {
      fx.parts.push({
        t: 'petal', x: Math.random() * w, y: -30 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 40, vy: 78 + Math.random() * 105,
        rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 1.6,
        s: 8 + Math.random() * 10, sway: 24 + Math.random() * 44, phase: Math.random() * Math.PI * 2,
        c: '#e9c4bd',
        c1: ROSE_GOLD[0][(Math.random() * ROSE_GOLD[0].length) | 0],
        c2: ROSE_GOLD[1][(Math.random() * ROSE_GOLD[1].length) | 0],
        a: 0.82 + Math.random() * 0.18, life: 0,
        gen: gen || fx.gen, fadeAt: Infinity, fadeDur: 1400
      });
      return;
    }
    if (kind === 'finale-star') {
      fx.parts.push({
        t: 'star',
        x: Math.random() * w,
        y: burst ? Math.random() * h * 0.55 : -20 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 18, vy: 34 + Math.random() * 62,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.8,
        s: 4.5 + Math.random() * 7.5, phase: Math.random() * Math.PI * 2,
        c: STAR_COLORS[(Math.random() * STAR_COLORS.length) | 0],
        a: 0.78 + Math.random() * 0.22, life: 0,
        gen: gen || fx.gen, fadeAt: Infinity, fadeDur: 1400
      });
      return;
    }
    if (kind === 'flower') {
      fx.parts.push({
        t: 'petal', x: Math.random() * w, y: -30 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 46, vy: 95 + Math.random() * 130,
        rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 1.8,
        s: 7 + Math.random() * 9, sway: 22 + Math.random() * 46, phase: Math.random() * Math.PI * 2,
        c: PETAL_COLORS[(Math.random() * PETAL_COLORS.length) | 0], a: 0.72 + Math.random() * 0.26, life: 0,
        gen: gen || fx.gen, fadeAt: Infinity, fadeDur: 1200
      });
      return;
    }
    const s = 6 + Math.random() * 7;
    fx.parts.push({
      t: 'confetti',
      x: burst ? w / 2 + (Math.random() - 0.5) * 200 : Math.random() * w,
      y: burst ? h * 0.16 : -20 - Math.random() * 90,
      vx: burst ? (Math.random() - 0.5) * 760 : (Math.random() - 0.5) * 100,
      vy: burst ? -260 - Math.random() * 300 : 130 + Math.random() * 170,
      g: 560, rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 10,
      spin: Math.random() * Math.PI * 2, vs: 7 + Math.random() * 9,
      w: s, h: s * (0.42 + Math.random() * 0.42),
      c: CONF_COLORS[(Math.random() * CONF_COLORS.length) | 0], a: 1, life: 0,
      gen: gen || fx.gen, fadeAt: Infinity, fadeDur: 1200
    });
  }

  function fxFinish() {
    fx.running = false;
    fx.raf = 0;
    fx.parts = [];
    fx.bursts = [];
    fx.gen = 0;
    if (fx.ctx && fxCanvas) fx.ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    if (fxCanvas) fxCanvas.classList.remove('is-on');
  }

  function fxLoop(now) {
    if (!fx.running || !fx.ctx) return;
    const ctx = fx.ctx;
    if (fx.w !== window.innerWidth || fx.h !== window.innerHeight) fxResize();
    const dt = Math.min(0.05, Math.max(0.008, (now - fx.last) / 1000 || 0.016));
    fx.last = now;
    // 每个彩蛋各自发射一段时间（可以叠加），到点后停止发射、交给粒子自然落下
    for (let b = fx.bursts.length - 1; b >= 0; b--) {
      const burst = fx.bursts[b];
      if (now >= burst.emitUntil) { fx.bursts.splice(b, 1); continue; }
      const gap = burst.kind === 'flower' ? 44 : burst.kind === 'finale' ? 30 : 26;
      if (now - burst.nextEmit >= gap) {
        burst.nextEmit = now;
        if (burst.kind === 'finale') {
          if (fx.parts.length < 300) {
            fxSpawn('finale-petal', false, burst.gen);
            for (let k = 0; k < 3; k++) fxSpawn('finale-star', false, burst.gen);
          }
        } else {
          const n = burst.kind === 'flower' ? 2 : 4;
          if (fx.parts.length < 320) for (let i = 0; i < n; i++) fxSpawn(burst.kind, false, burst.gen);
        }
      }
    }
    ctx.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0);
    ctx.clearRect(0, 0, fx.w, fx.h);
    const parts = fx.parts;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.t === 'petal') {
        p.x += (p.vx + Math.sin(p.life * 1.7 + p.phase) * p.sway) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      } else if (p.t === 'star') {
        p.x += (p.vx + Math.sin(p.life * 1.9 + p.phase) * 22) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      } else {
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= (1 - 0.7 * dt);
        p.rot += p.vr * dt;
        p.spin += p.vs * dt;
      }
      if (p.y > fx.h + 50 || p.y < -300 || p.x < -80 || p.x > fx.w + 80) { parts.splice(i, 1); continue; }
      // 旧一轮彩蛋的花瓣不会瞬间消失：按各自的 fadeAt / fadeDur 缓慢淡出
      const fade = p.fadeAt <= now ? Math.max(0, 1 - (now - p.fadeAt) / p.fadeDur) : 1;
      if (fade <= 0) { parts.splice(i, 1); continue; }
      const twinkle = p.t === 'star' ? (0.55 + 0.45 * Math.sin(p.life * 5.2 + p.phase)) : 1;
      ctx.globalAlpha = Math.min(1, p.life * 5) * fade * p.a * twinkle;
      ctx.fillStyle = p.c;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.t === 'petal') {
        const s = p.s;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.bezierCurveTo(s * 0.95, -s * 0.72, s * 0.78, s * 0.56, 0, s);
        ctx.bezierCurveTo(-s * 0.78, s * 0.56, -s * 0.95, -s * 0.72, 0, -s);
        if (p.c1 && p.c2) {
          // 集齐样式：酒红 → 玫瑰金 渐变花瓣
          if (!p.grad) {
            const g = ctx.createLinearGradient(0, -s, 0, s);
            g.addColorStop(0, p.c1);
            g.addColorStop(0.55, p.c2);
            g.addColorStop(1, p.c1);
            p.grad = g;
          }
          ctx.fillStyle = p.grad;
        }
        ctx.fill();
      } else if (p.t === 'star') {
        const s = p.s;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.2, -s * 0.2, s, 0);
        ctx.quadraticCurveTo(s * 0.2, s * 0.2, 0, s);
        ctx.quadraticCurveTo(-s * 0.2, s * 0.2, -s, 0);
        ctx.quadraticCurveTo(-s * 0.2, -s * 0.2, 0, -s);
        ctx.fill();
      } else {
        ctx.scale(1, Math.max(0.18, Math.abs(Math.cos(p.spin))));
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (!fx.bursts.length && !parts.length) { fxFinish(); return; }
    fx.raf = window.requestAnimationFrame(fxLoop);
  }

  function startFx(kind) {
    if (!fxCanvas) return;
    const ctx = fxCanvas.getContext('2d');
    if (!ctx) return;
    fx.ctx = ctx;
    fxResize();
    const now = performance.now();
    if (!fx.running) { fx.parts = []; fx.bursts = []; fx.gen = 0; }
    fx.gen += 1;
    const gen = fx.gen;
    // 连续触发时：已有花瓣进入缓慢淡出（1.5s，不重置正在淡出的那批），新一批同时落下 → 叠加但不无限堆积
    fx.parts.forEach((p) => { if (p.fadeAt === Infinity) { p.fadeAt = now; p.fadeDur = 1500; } });
    if (fx.parts.length > 360) fx.parts.splice(0, fx.parts.length - 360);
    fx.bursts.push({ kind, gen, emitUntil: now + (kind === 'flower' ? 3200 : kind === 'finale' ? 3600 : 1700), nextEmit: 0 });
    if (fx.bursts.length > 3) fx.bursts.splice(0, fx.bursts.length - 3);
    fxCanvas.classList.add('is-on');
    fx.last = now;
    if (kind === 'birthday') for (let i = 0; i < 64; i++) fxSpawn('confetti', true, gen);
    if (kind === 'finale') for (let i = 0; i < 26; i++) fxSpawn('finale-star', true, gen);
    if (!fx.running) { fx.running = true; fx.raf = window.requestAnimationFrame(fxLoop); }
  }

  function hideEggRibbon() {
    if (!eggRibbon) return;
    eggRibbon.classList.remove('is-show');
    window.clearTimeout(fx.ribbonTimer);
  }

  // 彩蛋收集计数：按「本次访问的发现顺序」动态编号 —— 无论先点哪一个都是 1/4，再点另一个是 2/4…
  // 只在本次页面会话内累计（不写 localStorage，刷新页面后从 1/4 重新开始；旧版本留下的记录顺手清掉）
  const EGG_KINDS = ['flower', 'birthday', 'laugh', 'love'];
  const eggFound = [];
  try { localStorage.removeItem('jisoo_eggs_found_v1'); } catch (err) { /* ignore */ }
  let eggJustCompleted = false;
  function eggOrdinal(kind) {
    const k = EGG_KINDS.includes(kind) ? kind : 'flower';
    let idx = eggFound.indexOf(k);
    eggJustCompleted = false;
    if (idx < 0) {
      eggFound.push(k);
      idx = eggFound.length - 1;
      if (eggFound.length === EGG_KINDS.length) eggJustCompleted = true;
    }
    eggUpdateUI();
    return Math.min(idx + 1, EGG_KINDS.length);
  }
  // 找到彩蛋后的提示语：显示编号并告诉还有几个没找到
  function eggToastSuffix(n) {
    if (n >= EGG_KINDS.length) return `（${n}/4 · 已全部找到 🎉）`;
    return `（${n}/4 · 还有 ${EGG_KINDS.length - n} 个）`;
  }
  // 同步首屏「秘密彩蛋」入口与线索面板里的进度 / 打勾状态
  function eggUpdateUI() {
    const n = eggFound.length;
    const complete = n >= EGG_KINDS.length;
    $$('[data-egg-progress]').forEach((el) => { el.textContent = `${n}/4`; });
    const box = $('#eggHint');
    if (box) {
      box.classList.toggle('has-found', n > 0);
      box.classList.toggle('is-complete', complete);
      if (complete) box.title = '连点 5 下，再听一次她的笑声'; else box.removeAttribute('title');
    }
  }
  function showEggRibbon(kind, finale) {
    if (!eggRibbon) return;
    if (finale) {
      eggRibbon.className = 'egg-ribbon is-finale';
      eggRibbon.innerHTML = '<span class="egg-ribbon-kicker">ALL 4 FOUND · SECRET GARDEN</span><b>秘密花园全开</b><span class="egg-ribbon-sub">四个秘密彩蛋已全部找到 · 谢谢你这么懂她</span>';
    } else {
      const isFlower = kind === 'flower';
      eggRibbon.className = `egg-ribbon ${isFlower ? 'is-flower' : 'is-birthday'}`;
      eggRibbon.innerHTML = isFlower
        ? '<span class="egg-ribbon-kicker">SECRET GARDEN · 2023.03.31</span><b>FLOWER</b><span class="egg-ribbon-sub">花瓣落下的地方，都是她的花园</span>'
        : '<span class="egg-ribbon-kicker">0103 · SINCE 1995</span><b>HAPPY JISOO DAY</b><span class="egg-ribbon-sub">1995.01.03 · 果川市 · 永远的主角</span>';
    }
    eggRibbon.classList.remove('is-show');
    void eggRibbon.offsetWidth;
    eggRibbon.classList.add('is-show');
    fx.ribbonAt = performance.now();
    window.clearTimeout(fx.ribbonTimer);
    // Auto-dismiss after a few seconds; any click / tap / Esc dismisses it sooner.
    fx.ribbonTimer = window.setTimeout(hideEggRibbon, finale ? 5400 : 4800);
  }
  // 集齐四个彩蛋：中心光环（三圈错开扩散）
  function finaleRings() {
    if (reduceMotion) return;
    const layer = document.createElement('div');
    layer.className = 'egg-rings';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<i></i><i></i><i></i>';
    document.body.appendChild(layer);
    window.setTimeout(() => layer.remove(), 2000);
  }
  function startFinale() {
    showEggRibbon('', true);
    if (reduceMotion) return;
    startFx('finale');
    finaleRings();
  }
  function runEgg(kind) {
    const eggNo = eggOrdinal(kind);
    const completed = eggJustCompleted;
    const isAudioEgg = kind === 'laugh' || kind === 'love';
    const isFlower = kind === 'flower';
    if (completed) {
      // 集齐四个：特殊样式（金粉星光 + 玫瑰金花瓣 + 中心光环 + 集齐横幅）+ B/E 音效
      startFinale();
      playFinaleAudio(kind);
    } else if (isAudioEgg) {
      // 徽章 / xiuqi 署名彩蛋：只播一次音频 + 散落花瓣，不弹横幅、不显示音频控制条
      if (kind === 'laugh') playLaugh(); else playLove();
      if (!reduceMotion) startFx('flower');
    } else {
      showEggRibbon(kind, false);
      if (!reduceMotion) startFx(kind);
    }
    if (isAudioEgg) {
      toast(kind === 'laugh' ? `😆 Jisoo 笑了 · 秘密彩蛋${eggToastSuffix(eggNo)}` : `🥰 Jisoo：我爱你 · 秘密彩蛋${eggToastSuffix(eggNo)}`);
    } else {
      toast(isFlower ? `🌹 FLOWER · 秘密花园已开启${eggToastSuffix(eggNo)}` : `🎂 0103 · HAPPY JISOO DAY${eggToastSuffix(eggNo)}`);
    }
  }

  function handleEggKey(key) {
    if (!key || key.length !== 1) return;
    eggBuffer = (eggBuffer + key.toLowerCase()).slice(-24);
    if (/flower$/.test(eggBuffer)) { eggBuffer = ''; runEgg('flower'); }
    else if (/0103$/.test(eggBuffer)) { eggBuffer = ''; runEgg('birthday'); }
  }

  // 彩蛋点击范围：只认 JISOO 文字实际字形所在范围（外扩 6px），标题右侧/上下空白区域不再触发
  function heroTitleTextHit(x, y) {
    const el = document.querySelector('.hero-title-main');
    if (!el) return false;
    const box = el.getBoundingClientRect();
    if (x < box.left - 6 || x > box.right + 6 || y < box.top - 8 || y > box.bottom + 8) return false;
    const rects = [];
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      const list = range.getClientRects();
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        if (r.width > 1 && r.height > 1) rects.push(r);
      }
    } catch (err) { /* ignore */ }
    if (!rects.length) rects.push(box);
    const pad = 6;
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return true;
    }
    return false;
  }

  function handleEggTap(el) {
    const kind = el.classList.contains('hero-stamp') ? 'birthday'
      : el.classList.contains('about-seal') ? 'laugh'
      : el.classList.contains('about-sign') ? 'love'
      : 'flower';
    const now = performance.now();
    if (eggTaps.kind === kind && now - eggTaps.at < 2600) eggTaps.count += 1;
    else { eggTaps.kind = kind; eggTaps.count = 1; }
    eggTaps.at = now;
    el.classList.remove('is-tap');
    void el.offsetWidth;
    el.classList.add('is-tap');
    window.setTimeout(() => el.classList.remove('is-tap'), 360);
    if (eggTaps.count >= 5) { eggTaps.count = 0; eggTaps.kind = ''; runEgg(kind); }
  }

  let refreshScrollUI = () => {};
  // Home hero parallax targets (re-bound on every mount; null on sub-pages)
  const homeFx = { frame: null, wm: null };

  function updateHeroParallax(y) {
    if (!homeFx.frame || reduceMotion || window.innerWidth <= 960) return;
    const vh = Math.max(1, window.innerHeight);
    if (y > vh * 1.35) return;
    const p = Math.min(1, Math.max(0, y / vh));
    homeFx.frame.style.setProperty('--py', `${(p * -28).toFixed(1)}px`);
    if (homeFx.wm) homeFx.wm.style.setProperty('--py', `${(p * 64).toFixed(1)}px`);
  }

  // z111 · 子导航吸顶位置 = 主导航实际底边（首屏高度 / 压缩后 64 / 手机 56 / 安全区均以实测为准）。
  // 写入 :root 的 --subnav-top，供 style.css 里各子栏的 top 使用；移动端主导航滚动方向收起（.is-tucked）时，
  // 子栏改由 CSS 状态滑到安全区顶部（top: env(safe-area-inset-top)），恢复时回到 --subnav-top。
  // 用 offsetHeight（布局高度，不受收起 translateY 影响）+ 计算后的 top 偏移，避免收起/恢复瞬间读到负值。
  function syncSubnavTop() {
    const header = $('#siteHeader');
    if (!header) return 0;
    const bottom = Math.max(0, Math.round(header.offsetHeight + (parseFloat(getComputedStyle(header).top) || 0)));
    document.documentElement.style.setProperty('--subnav-top', bottom + 'px');
    return bottom;
  }

  function initScrollUI() {
    const header = $('#siteHeader');
    const progress = $('#progress');
    const toTop = $('#toTop');
    let ticking = false;
    let tuckSync = null;
    syncSubnavTop();
    if (header) {
      header.addEventListener('transitionend', (e) => { if (e.propertyName === 'height') syncSubnavTop(); });
    }
    window.addEventListener('resize', syncSubnavTop, { passive: true });
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY || window.pageYOffset;
        if (header) header.classList.toggle('is-scrolled', y > 24);
        if (tuckSync) tuckSync(y);
        // 吸顶筛选条状态（滚动到列表中部时加强投影/描边，让悬浮条更明显）
        const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 76;
        const navBottom = syncSubnavTop();
        document.querySelectorAll('#magazineToolbar, #galleryToolbar, .music-jump, .nw-tools, .timeline-detail .news-toolbar, .tl-years').forEach((bar) => {
          if (bar.hidden) { bar.classList.remove('is-stuck'); return; }
          const r = bar.getBoundingClientRect();
          bar.classList.toggle('is-stuck', r.height > 0 && r.top <= navBottom + 0.5);
          if (bar.classList.contains('music-jump')) {
            const links = $$('[data-jump]', bar);
            let current = links[0];
            for (const link of links) {
              const target = document.getElementById(link.dataset.jump);
              if (target && !target.hidden && target.getBoundingClientRect().top <= hh + 70) current = link;
            }
            for (const link of links) {
              if (link.classList.contains('is-active') === (link === current)) continue;
              link.classList.toggle('is-active', link === current);
              if (link === current) link.setAttribute('aria-current', 'location');
              else link.removeAttribute('aria-current');
            }
          }
        });
        if (toTop) toTop.classList.toggle('is-show', y > 720);
        if (progress) {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          progress.style.width = `${max > 0 ? Math.min(100, (y / max) * 100) : 0}%`;
        }
        updateHeroParallax(y);
        tlSyncYearActive();
        scheduleGalleryFloatRefresh();
        tlHitCache = new WeakMap();
        ticking = false;
      });
    };
    refreshScrollUI = () => { ticking = false; onScroll(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

    // z111 · 手机端主导航滚动方向收起（用户批准方案；静止不自动收起）
    // · 累计向下 ≥64px：只收起主导航（.is-tucked），子导航始终可用，并由 CSS 同步滑到安全区顶部；
    // · 累计向上 ≥24px（或回到顶部附近）：恢复主导航，子导航同步回到其底边；微小滚动不触发；
    // · 弹层 / 菜单 / 筛选面板打开、键盘焦点在导航内、横滑子导航时冻结自动收起；
    // · 桌面端始终显示，仅保留既有 is-scrolled 紧凑效果。
    if (header) {
      const isMobile = () => window.matchMedia('(max-width: 960px)').matches;
      const HIDE_DOWN = 64, SHOW_UP = 24, TOP_GUARD = 72, HSCROLL_FREEZE = 600;
      const BAR_SEL = '.music-jump, .gallery-toolbar, #mzControls, .nw-tools, .timeline-detail .news-toolbar, .tl-years';
      const OPEN_SEL = '.mz-sheet.is-open, .nw-sheet.is-open, .fb-modal.is-open, .lw-modal.is-open, .mz-menu:not([hidden]), .nw-menu:not([hidden]), .mz-field.is-open, .nw-field.is-open, .tl-tip.is-open, #galleryYears.is-open';
      let lastY = window.scrollY || 0;
      let accDown = 0, accUp = 0, hScrollAt = 0;
      let touchOnBar = false, touchX = 0, touchY = 0;
      const inNav = (el) => !!(el && el.closest && el.closest('#siteHeader, ' + BAR_SEL));
      const setTucked = (tuck) => {
        const on = !!tuck;
        if (header.classList.contains('is-tucked') === on) return;
        header.classList.toggle('is-tucked', on);
      };
      const isFrozen = () => {
        if (document.body.classList.contains('is-locked')) return true;
        if (document.querySelector(OPEN_SEL)) return true;
        if (hScrollAt && (performance.now() - hScrollAt) < HSCROLL_FREEZE) return true;
        const ae = document.activeElement;
        return !!(ae && ae.matches && ae.matches(':focus-visible') && inNav(ae));
      };
      // 横滑子导航（触摸）：横向位移占优即视为横滑，冻结自动收起
      document.addEventListener('touchstart', (e) => {
        const t = e.target;
        touchOnBar = !!(t && t.closest && t.closest(BAR_SEL));
        if (touchOnBar && e.touches && e.touches[0]) { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }
      }, { passive: true });
      document.addEventListener('touchmove', (e) => {
        if (!touchOnBar || !e.touches || !e.touches[0]) return;
        const dx = Math.abs(e.touches[0].clientX - touchX), dy = Math.abs(e.touches[0].clientY - touchY);
        if (dx > 6 && dx > dy) hScrollAt = performance.now();
      }, { passive: true });
      document.addEventListener('touchend', () => { touchOnBar = false; }, { passive: true });
      document.addEventListener('touchcancel', () => { touchOnBar = false; }, { passive: true });
      // 横滑子导航（滚轮 / 触控板 / 惯性）：子栏或其内部滚动容器发生滚动即冻结
      document.addEventListener('scroll', (e) => {
        const t = e.target;
        if (t && t.closest && t.closest(BAR_SEL)) hScrollAt = performance.now();
      }, true);
      // 键盘焦点进入主导航时先恢复主导航，避免焦点落在不可见处
      document.addEventListener('focusin', (e) => {
        const t = e.target;
        if (t && t.closest && t.closest('#siteHeader')) setTucked(false);
      });
      window.addEventListener('resize', () => {
        if (isMobile()) return;
        setTucked(false); accDown = 0; accUp = 0; lastY = window.scrollY || 0;
      }, { passive: true });

      tuckSync = (y) => {
        if (!isMobile()) {
          setTucked(false); accDown = 0; accUp = 0; lastY = y;
          return;
        }
        const dy = y - lastY;
        lastY = y;
        const tucked = header.classList.contains('is-tucked');
        // 回到顶部附近：始终恢复主导航（含 Home 键 / 脚本直达）
        if (y <= 8) { if (tucked) setTucked(false); accDown = 0; accUp = 0; return; }
        // 整屏跳转（锚点直达 / 脚本滚动 / 刷新后位置恢复）不计入累计，避免误收起
        if (Math.abs(dy) > 400) { accDown = 0; accUp = 0; return; }
        if (dy > 0) { accDown += dy; accUp = 0; }
        else if (dy < 0) { accUp += -dy; accDown = 0; }
        if (tucked) {
          if (accUp >= SHOW_UP) { setTucked(false); accDown = 0; accUp = 0; }
        } else if (accDown >= HIDE_DOWN && y > TOP_GUARD) {
          if (isFrozen()) accDown = 0;
          else { setTucked(true); accDown = 0; accUp = 0; }
        }
      };
    }
  }

  /* ---------------------------------------------------------
     Elastic bounce at the bottom of every page (desktop wheel + touch)
     · Home (z108): the boundary is the top of the footer entering the viewport.
       Only the first deliberate slow downward crossing near the boundary peeks
       the dark footer ~40px and plays a 14px decorative lip bounce on a fixed
       layer (never transforms main/footer, never changes page height); it then
       settles back at most once. A second independent gesture, upward moves,
       hard flings, keyboard / anchor / programmatic scrolls, multi-touch,
       overlays and reduced-motion all pass straight through.
     · Sub-pages (hidden footer): the boundary is the very end of the page — the
       content stretches up like a rubber band and springs back on release.
     --------------------------------------------------------- */
  function initBottomBounce() {
    const MAX = 64;
    const footerEl = () => { const f = document.querySelector('.site-footer'); return f && !f.hidden ? f : null; };
    const targets = () => [$('#main'), footerEl()].filter(Boolean);
    const reduceMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const legacyOverlayOpen = () => isOpen('#lightbox') || isOpen('#modal') || isOpen('#search') || isOpen('#mobileNav');
    const homeOverlayOpen = () => {
      const letter = $('#letterOverlay');
      return !!(letter && !letter.classList.contains('is-hidden'))
        || ['#lightbox', '#modal', '#mzModal', '#lwModal', '#fbModal', '#newsDetail', '#search', '#mobileNav', '#mzSheet', '#newsSheet', '#mvPlayer'].some((sel) => isOpen(sel))
        || !!document.querySelector('#flowerRun[open]');
    };
    // inner scrollable areas (player queue, menus, sheet bodies) always keep their own scroll
    const scrollableAncestor = (target) => {
      let el = target && target.nodeType === 1 ? target : (target && target.parentElement);
      while (el && el !== document.body && el !== document.documentElement) {
        const cs = window.getComputedStyle(el);
        if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2) return el;
        el = el.parentElement;
      }
      return null;
    };

    /* ---------- legacy end-of-page stretch (sub-pages without footer) ---------- */
    let offset = 0;
    let idleTimer = null;
    let springing = false;
    let armed = false;
    let barrierCache = null;
    let lastWheelAt = 0;
    const paint = (v) => {
      const value = v > 0.05 ? `translate3d(0, ${(-v).toFixed(1)}px, 0)` : '';
      targets().forEach((el) => { el.style.transform = value; });
    };
    const springBack = () => {
      if (offset <= 0.05 || springing) { offset = 0; paint(0); return; }
      springing = true;
      const els = targets();
      els.forEach((el) => { el.style.transition = 'transform .62s cubic-bezier(.2,1.35,.35,1)'; });
      offset = 0;
      paint(0);
      window.setTimeout(() => {
        springing = false;
        els.forEach((el) => { el.style.transition = ''; });
      }, 680);
    };
    const push = (delta) => {
      if (springing) return false;
      const next = Math.min(MAX, offset + delta);
      if (next <= offset + 0.05) return false;
      offset = next;
      paint(offset);
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(springBack, 150);
      return true;
    };
    const clampToBarrier = (b) => {
      if (Math.abs((window.scrollY || 0) - b) <= 1) return;
      const root = document.documentElement;
      const prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, b);
      root.style.scrollBehavior = prev;
    };
    // scrollY of the bounce point: footer top on home, page end on sub-pages
    const barrier = () => {
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const footer = footerEl();
      if (footer) {
        // Home never uses the legacy transform: clear any leftover sub-page stretch.
        if (offset > 0.5 || springing) {
          offset = 0; springing = false; armed = false;
          window.clearTimeout(idleTimer);
          targets().forEach((el) => { el.style.transform = ''; el.style.transition = ''; });
        }
        const top = footer.getBoundingClientRect().top + (window.scrollY || 0);
        const b = top - window.innerHeight;
        barrierCache = (b > 12 && b < max - 12) ? b : null;
        return barrierCache;
      }
      if (offset > 0.5 && barrierCache != null) return barrierCache;
      barrierCache = max > 240 ? max : null;
      return barrierCache;
    };

    /* ---------- home boundary: footer peek + decorative lip bounce ---------- */
    const PEEK = 40;          // dark footer reveal (32–48px)
    const BOUNCE_MS = 320;    // decorative lip bounce (260–350ms)
    const WHEEL_GAP = 150;    // wheel / trackpad burst gap (120–180ms)
    const WHEEL_HOLD = 200;   // first-crossing light hold (180–240ms)
    const TOUCH_HOLD = 200;   // finite hold from the first touch interception (180–240ms)
    const OVER_MAX = 100;     // inertia overshoot still gently corrected (80–120px)
    const SETTLE_MS = 160;    // quiet time after release / inertia before one correction
    const FLING_V = 1.25;     // px/ms — a faster swipe passes through untouched
    const FLING_DY = 140;     // single-event jump that passes through untouched
    let homeArmed = false;    // a bounce was just handled → next independent gesture passes
    let wheelLastAt = 0;
    let wheelBurstAt = 0;
    let wheelHandled = false;
    let wheelPassed = false;
    let touchActive = false;
    let touchLastY = 0;
    let touchLastT = 0;
    let touchVel = 0;
    let touchAllowPass = false; // snapshot at touchstart from the previous gesture
    let touchHandled = false;
    let touchNative = false;    // crossed natively (fast / non-cancelable) → settle only if overshoot is small
    let touchHoldUntil = 0;     // hard cap for the single touch hold; after it the gesture scrolls natively
    let settleTimer = 0;
    let pendingSettle = false;
    let correcting = false;
    let correctRaf = 0;
    let correctTimer = 0;
    let bounceLayer = null;
    let bounceTimer = 0;

    const cancelCorrection = () => {
      if (correctRaf) { window.cancelAnimationFrame(correctRaf); correctRaf = 0; }
      window.clearTimeout(correctTimer);
      correcting = false;
    };
    const cancelSettle = () => { pendingSettle = false; window.clearTimeout(settleTimer); };
    const ensureLayer = () => {
      if (!bounceLayer || !bounceLayer.isConnected) {
        bounceLayer = document.createElement('div');
        bounceLayer.className = 'bb-bounce';
        bounceLayer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(bounceLayer);
      }
      return bounceLayer;
    };
    const updateLayerEdge = (footer) => {
      if (!bounceLayer) return;
      const top = footer.getBoundingClientRect().top;
      bounceLayer.style.setProperty('--bb-edge', `${Math.max(0, Math.min(window.innerHeight, top))}px`);
    };
    const playBounce = () => {
      const footer = footerEl();
      if (!footer) return;
      const el = ensureLayer();
      updateLayerEdge(footer);
      el.classList.remove('is-bounce');
      void el.offsetWidth;
      el.classList.add('is-bounce');
      window.clearTimeout(bounceTimer);
      bounceTimer = window.setTimeout(() => { el.classList.remove('is-bounce'); }, BOUNCE_MS + 40);
    };
    const stopBounce = () => {
      window.clearTimeout(bounceTimer);
      if (bounceLayer) bounceLayer.classList.remove('is-bounce');
    };
    const peekScroll = (b) => {
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const target = Math.min(max, b + PEEK);
      const root = document.documentElement;
      const prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, target);
      root.style.scrollBehavior = prev;
    };
    const gentleCorrect = (b) => {
      if (correcting) return;
      const from = window.scrollY || 0;
      const dist = b - from;
      if (Math.abs(dist) < 0.5) return;
      const DURATION = 280;
      const startAt = performance.now();
      const root = document.documentElement;
      correcting = true;
      const step = (now) => {
        if (!correcting) { correctRaf = 0; return; }
        const t = Math.min(1, (now - startAt) / DURATION);
        const eased = 1 - Math.pow(1 - t, 3);
        const prev = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, from + dist * eased);
        root.style.scrollBehavior = prev;
        if (t < 1) {
          correctRaf = window.requestAnimationFrame(step);
        } else {
          correctRaf = 0;
          correcting = false;
        }
      };
      correctRaf = window.requestAnimationFrame(step);
      window.clearTimeout(correctTimer);
      correctTimer = window.setTimeout(() => {
        if (correctRaf) { window.cancelAnimationFrame(correctRaf); correctRaf = 0; }
        correcting = false;
      }, DURATION + 400);
    };
    const scheduleSettle = (delay) => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        settleTimer = 0;
        if (!pendingSettle) return;
        if (touchActive) return; // finger still down: touchend reschedules
        pendingSettle = false;
        if (correcting || homeOverlayOpen() || reduceMotion()) return;
        const footer = footerEl();
        const b = barrier();
        if (!footer || b == null) return;
        const over = (window.scrollY || 0) - b;
        if (over > 1 && over <= OVER_MAX) {
          homeArmed = true;
          gentleCorrect(b);
        } else if (over > OVER_MAX) {
          homeArmed = false;
        }
      }, delay || SETTLE_MS);
    };
    const homeDirty = () => homeArmed || touchActive || touchHandled || touchAllowPass || touchNative
      || pendingSettle || correcting || wheelHandled || wheelPassed
      || !!(bounceLayer && bounceLayer.classList.contains('is-bounce'));
    const homeReset = () => {
      homeArmed = false;
      cancelSettle();
      cancelCorrection();
      stopBounce();
      touchActive = false; touchAllowPass = false; touchHandled = false; touchNative = false; touchHoldUntil = 0;
      wheelHandled = false; wheelPassed = false; wheelBurstAt = 0; wheelLastAt = 0;
    };
    const homeTouchCleanup = (reset) => {
      touchActive = false; touchAllowPass = false; touchHandled = false; touchNative = false; touchHoldUntil = 0;
      if (reset) { homeArmed = false; cancelSettle(); cancelCorrection(); stopBounce(); }
    };

    // re-arm whenever the user clearly leaves the boundary zone
    window.addEventListener('scroll', () => {
      const footer = footerEl();
      if (footer) {
        if (bounceLayer && bounceLayer.classList.contains('is-bounce')) updateLayerEdge(footer);
        if (correcting) return;
        const b = barrier();
        if (b == null) { homeArmed = false; pendingSettle = false; window.clearTimeout(settleTimer); return; }
        const y = window.scrollY || 0;
        if (y < b - 14 || y > b + OVER_MAX) homeArmed = false;
        if (y > b + OVER_MAX) pendingSettle = false;
        if (pendingSettle && !touchActive && !wheelHandled) scheduleSettle();
        return;
      }
      if (homeDirty()) homeReset();
      if (offset > 0.5) return;
      const b = barrier();
      if (b == null) { armed = false; return; }
      const y = window.scrollY || 0;
      if (y < b - 14 || y > b + 70) armed = false;
    }, { passive: true });

    // desktop wheel / trackpad
    window.addEventListener('wheel', (event) => {
      const footer = footerEl();
      if (!footer) {
        if (homeDirty()) homeReset();
        if (event.ctrlKey || legacyOverlayOpen() || event.deltaY <= 0) return;
        const b = barrier();
        if (b == null) return;
        const y = window.scrollY || 0;
        if (y > b + 1) return; // already inside the footer
        const wouldCross = y + event.deltaY >= b - 0.5;
        if (!wouldCross) return;
        const now = performance.now();
        const freshGesture = now - lastWheelAt > 300;
        lastWheelAt = now;
        const hasFooter = !!footerEl();
        if (hasFooter && armed && freshGesture) return; // second, deliberate scroll enters the footer
        if (event.cancelable) event.preventDefault();
        clampToBarrier(b);
        if (hasFooter) armed = true;
        push(Math.max(34, event.deltaY * 0.42));
        return;
      }
      if (event.ctrlKey || homeOverlayOpen() || reduceMotion() || scrollableAncestor(event.target)) { homeReset(); return; }
      if (event.deltaY <= 0) { homeReset(); return; }
      const b = barrier();
      if (b == null) { homeReset(); return; }
      const y = window.scrollY || 0;
      const now = performance.now();
      const fresh = now - wheelLastAt > WHEEL_GAP;
      wheelLastAt = now;
      if (fresh) {
        wheelBurstAt = now; wheelHandled = false; wheelPassed = false;
        cancelCorrection();
        if (y > b + 1 || (homeArmed && y >= b - 2)) {
          // already inside the footer, or a second independent gesture: pass straight in
          homeArmed = false; cancelSettle(); stopBounce(); wheelPassed = true;
          return;
        }
      }
      if (wheelPassed) return;
      if (wheelHandled) {
        if (now - wheelBurstAt < WHEEL_HOLD) {
          if (event.cancelable) event.preventDefault();
        } else {
          wheelPassed = true; homeArmed = false; cancelSettle(); cancelCorrection(); stopBounce();
        }
        return;
      }
      if (y > b + 1) return;
      if (y + event.deltaY < b - 0.5) return;
      if (event.deltaY > 160) return; // hard wheel / big jump passes naturally
      if (y + event.deltaY > b + OVER_MAX) return; // would land far inside the footer: pass naturally
      if (event.cancelable) event.preventDefault();
      peekScroll(b);
      wheelHandled = true; wheelBurstAt = now; homeArmed = true; // hold counts from the crossing
      playBounce();
      pendingSettle = true;
      scheduleSettle(WHEEL_HOLD + 40);
    }, { passive: false });

    // touch drag (mobile)
    let touchY = 0;
    let touching = false;
    let allowPass = false;
    window.addEventListener('touchstart', (event) => {
      const footer = footerEl();
      if (!footer) {
        if (homeDirty()) homeReset();
        if (event.touches.length !== 1 || legacyOverlayOpen()) { touching = false; return; }
        touching = true;
        touchY = event.touches[0].clientY;
        const b = barrier();
        allowPass = armed && b != null && Math.abs((window.scrollY || 0) - b) < 2;
        return;
      }
      if (event.touches.length !== 1 || homeOverlayOpen() || reduceMotion() || scrollableAncestor(event.target)) { homeTouchCleanup(true); return; }
      const b = barrier();
      if (b == null) { homeTouchCleanup(true); return; }
      const y = window.scrollY || 0;
      cancelSettle(); cancelCorrection();
      touchActive = true; touchHandled = false; touchNative = false; touchHoldUntil = 0;
      touchLastY = event.touches[0].clientY;
      touchLastT = event.timeStamp || performance.now();
      touchVel = 0;
      touchAllowPass = homeArmed && y >= b - 2; // snapshot only; never re-read mid-gesture
    }, { passive: true });
    window.addEventListener('touchmove', (event) => {
      const footer = footerEl();
      if (!footer) {
        if (homeDirty()) homeReset();
        if (!touching || event.touches.length !== 1) return;
        const dy = touchY - event.touches[0].clientY;
        touchY = event.touches[0].clientY;
        if (dy <= 0) return;
        const b = barrier();
        if (b == null) return;
        const y = window.scrollY || 0;
        if (y > b + 1) return;
        if (y + dy < b - 1) return; // still above the boundary
        const hasFooter = !!footerEl();
        if (hasFooter && (allowPass || armed)) return; // fresh swipe passes into the footer
        if (event.cancelable) event.preventDefault();
        clampToBarrier(b);
        if (hasFooter) armed = true;
        push(Math.max(30, dy * 0.5));
        return;
      }
      if (!touchActive || event.touches.length !== 1 || homeOverlayOpen()) { homeTouchCleanup(true); return; }
      if (reduceMotion()) { homeTouchCleanup(true); return; }
      const nowT = event.timeStamp || performance.now();
      const yNow = event.touches[0].clientY;
      const dy = touchLastY - yNow;
      const dt = nowT - touchLastT;
      touchLastY = yNow;
      touchLastT = nowT;
      if (dy <= 0) { homeTouchCleanup(true); return; } // upward: pass and clean up
      if (dt > 0) touchVel = dy / Math.max(dt, 4);
      else if (dy > 24) touchVel = Math.max(touchVel, dy / 4);
      if (touchAllowPass) {
        // second independent gesture: consume the pass and scroll natively into the footer
        homeArmed = false; stopBounce();
        return;
      }
      if (touchHandled) {
        // finite hold only (max 180–240ms from the first interception); after that the rest
        // of this same gesture scrolls natively, with no further correction or repeated pull-back
        if (performance.now() < touchHoldUntil) {
          if (event.cancelable) event.preventDefault();
          return;
        }
        touchHandled = false;
        touchNative = true;
        homeArmed = false;
        cancelSettle();
        cancelCorrection();
        stopBounce();
        return;
      }
      if (touchNative) return;
      const b = barrier();
      if (b == null) return;
      const y = window.scrollY || 0;
      if (y > b + 1) return;
      if (y + dy < b - 1) return; // still above the boundary
      const fast = dy > FLING_DY || touchVel > FLING_V;
      if (!fast && y >= b - 32 && event.cancelable) {
        event.preventDefault();
        peekScroll(b);
        touchHandled = true; touchHoldUntil = performance.now() + TOUCH_HOLD; homeArmed = true;
        playBounce();
        return;
      }
      // hard fling / far jump / non-cancelable scroll: pass natively; only a near
      // crossing may get one gentle correction after inertia ends
      if (y >= b - 32) {
        touchNative = true;
        pendingSettle = true;
        homeArmed = true;
        playBounce();
      }
    }, { passive: false });
    const endDrag = () => {
      if (!touching) return;
      touching = false;
      window.clearTimeout(idleTimer);
      springBack();
    };
    const finishHomeTouch = (cancelled) => {
      if (!touchActive) return;
      const handled = touchHandled;
      const native = touchNative;
      touchActive = false; touchAllowPass = false; touchHandled = false; touchNative = false;
      if (handled || (native && homeArmed && !cancelled)) {
        pendingSettle = true;
        scheduleSettle();
        return;
      }
      // a tap / aborted pass while the page is still peeking: settle back once
      const b = barrier();
      const over = b == null ? 0 : (window.scrollY || 0) - b;
      if (homeArmed && over > 1 && over <= OVER_MAX) {
        pendingSettle = true;
        scheduleSettle();
      } else {
        pendingSettle = false;
        window.clearTimeout(settleTimer);
        if (cancelled) homeArmed = false;
      }
    };
    window.addEventListener('touchend', (event) => {
      if (!footerEl()) { endDrag(); return; }
      if (!touchActive) return;
      if (event.touches && event.touches.length > 0) { homeTouchCleanup(true); return; }
      finishHomeTouch(false);
    }, { passive: true });
    window.addEventListener('touchcancel', () => {
      if (!footerEl()) { endDrag(); return; }
      finishHomeTouch(true);
    }, { passive: true });

    // keyboard / anchor / programmatic scroll: pass directly and clean up home state
    window.addEventListener('keydown', (event) => {
      if (!footerEl()) return;
      const k = event.key;
      if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'PageUp' || k === 'PageDown' || k === 'Home' || k === 'End' || k === ' ' || k === 'Spacebar') homeReset();
    }, { passive: true });
    document.addEventListener('click', (event) => {
      if (!footerEl()) return;
      const a = event.target && event.target.closest && event.target.closest('a[href^="#"]');
      if (a) homeReset();
    }, { passive: true });
    window.addEventListener('hashchange', () => { if (footerEl()) homeReset(); }, { passive: true });
    window.addEventListener('resize', () => {
      barrierCache = null;
      const footer = footerEl();
      if (!footer) return;
      updateLayerEdge(footer);
      homeArmed = false;
      if (!touchActive && !wheelHandled && pendingSettle && !correcting) scheduleSettle();
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     Multi-page navigation (soft navigation keeps the audio player alive)
     --------------------------------------------------------- */
  const pageCache = new Map();
  const loadedPageScripts = new Set();
  let navToken = 0;
  const navMessage = '正在加载下一页…';
  function cancelPendingNavigation() {
    ++navToken;
    const main = $('#main');
    if (main) main.classList.remove('is-leaving');
    const status = $('#toast');
    if (status && status.textContent === navMessage) status.classList.remove('is-show');
  }
  let renderedFile = ''; // the page currently mounted in <main> (location may already point elsewhere during popstate)
  const waitMs = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  function setActiveNav(key) {
    const file = PAGE_FILE_BY_KEY[key] || 'index.html';
    $$('.desktop-nav a, #mobileNav nav a').forEach((a) => {
      const href = (a.getAttribute('href') || '').split('#')[0];
      a.classList.toggle('is-active', href === file);
      if (href === file) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  function loadPageScripts(srcs) {
    const pending = (srcs || []).filter((src) => src && !loadedPageScripts.has(src));
    return pending.reduce((chain, src) => chain.then(() => new Promise((resolve, reject) => {
      const el = document.createElement('script');
      const fail = () => {
        clearTimeout(timer);
        el.onload = el.onerror = null;
        el.remove();
        reject(new Error('Page script unavailable'));
      };
      const timer = setTimeout(fail, 12000);
      el.src = src;
      el.onload = () => { clearTimeout(timer); loadedPageScripts.add(src); resolve(); };
      el.onerror = fail;
      document.body.appendChild(el);
    })), Promise.resolve());
  }

  async function fetchPage(url) {
    const key = url.split('#')[0];
    if (pageCache.has(key)) return pageCache.get(key);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(key, { credentials: 'same-origin', signal: controller.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();
      const doc = new DOMParser().parseFromString(text, 'text/html');
      const main = doc.querySelector('#main');
      if (!main) throw new Error('missing main');
      const data = {
        title: doc.title,
        desc: (doc.querySelector('meta[name="description"]') || {}).content || '',
        page: main.dataset.page || 'home',
        html: main.innerHTML,
        scripts: Array.from(main.querySelectorAll('script[data-page-script]')).map((sc) => sc.getAttribute('src'))
      };
      pageCache.set(key, data);
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  // Close page-specific overlays only after a soft navigation is confirmed and right before <main> is replaced.
  // Failed / cancelled navigations never reach this point. Other still-open overlays (letter, search, mobile nav,
  // brand modal, etc.) keep their own state; syncBodyLock recomputes is-locked from what is truly still open.
  function closePageOverlaysForNav() {
    if (typeof nwCloseForNav === 'function') nwCloseForNav();
    if (typeof window.JISOO_MAGAZINE_CLOSE_OVERLAYS === 'function') {
      try { window.JISOO_MAGAZINE_CLOSE_OVERLAYS(); } catch (_e) { /* ignore */ }
    }
    if (typeof window.JISOO_LITTLE_WORLD_CLOSE === 'function') {
      try { window.JISOO_LITTLE_WORLD_CLOSE({ silent: true }); } catch (_e) { /* ignore */ }
    }
    closeLightboxSilent();
    closeGalleryYearMenu();
    syncBodyLock();
  }

  function navigateTo(url, after, opts = {}) {
    const mainEl = $('#main');
    if (!mainEl) { window.location.href = url; return; }
    const [rawFile, hash] = String(url).split('#');
    const file = rawFile || 'index.html';
    cancelPendingNavigation();
    if (file === (renderedFile || currentPageFile())) {
      if (hash) scrollToSection('#' + hash);
      if (typeof after === 'function') after();
      return;
    }
    const token = navToken;
    const prompt = setTimeout(() => {
      if (token === navToken) toast(navMessage);
    }, 1500);
    fetchPage(file).then(async (data) => {
      if (token !== navToken) return;
      await loadPageScripts(data.scripts);
      return data;
    }).then(async (data) => {
      clearTimeout(prompt);
      if (token !== navToken) return;
      const status = $('#toast');
      if (status && status.textContent === navMessage) status.classList.remove('is-show');
      mainEl.classList.add('is-leaving');
      await waitMs(reduceMotion ? 0 : 150);
      if (token !== navToken) return;
      closePageOverlaysForNav(); // navigation confirmed: silently clear old-page overlays before replacing <main>
      mainEl.innerHTML = data.html;
      hideTimelineTip(true);
      mainEl.dataset.page = data.page;
      renderedFile = file;
      mainEl.querySelectorAll('script[data-page-script]').forEach((sc) => sc.remove());
      document.title = data.title;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', data.desc);
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.setAttribute('content', data.title);
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute('content', data.desc);
      if (!opts.pop) {
        try { history.pushState({ url: file + (hash ? '#' + hash : '') }, '', file + (hash ? '#' + hash : '')); } catch (err) { /* ignore */ }
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      mainEl.classList.remove('is-leaving');
      mergeBulkGallery();
      mountPage();
      mainEl.classList.add('is-entering');
      window.setTimeout(() => mainEl.classList.remove('is-entering'), 520);
      refreshScrollUI();
      if (hash) window.setTimeout(() => scrollToSection('#' + hash), 420);
      if (typeof after === 'function') after();
    }).catch(() => {
      clearTimeout(prompt);
      if (token !== navToken) return;
      mainEl.classList.remove('is-leaving');
      // Keep the working page when a mobile connection stalls mid-navigation.
      if (!opts.pop && renderedFile !== file) {
        toast('页面暂时加载不了，请检查网络后再点一次。', 4500);
        return;
      }
      window.location.href = url;
    });
  }

  function initPjax() {
    renderedFile = currentPageFile();
    document.querySelectorAll('main script[data-page-script]').forEach((sc) => loadedPageScripts.add(sc.getAttribute('src')));
    try { history.replaceState({ url: renderedFile + location.search + location.hash }, '', location.href); } catch (err) { /* ignore */ }

    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href]');
      if (!link) return;
      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download') || link.id === 'lbSave') return;
      const href = link.getAttribute('href') || '';
      if (!href || href.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(href)) return;
      if (/^(https?:)?\/\//i.test(href)) return;
      const url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      const file = url.pathname.split('/').pop() || 'index.html';
      if (!/\.html?$/i.test(file)) return;
      if (link.closest('#mobileNav')) closeMobileNav();
      const hash = url.hash || '';
      event.preventDefault();
      if (file === (renderedFile || currentPageFile())) {
        cancelPendingNavigation();
        if (hash) scrollToSection(hash); else window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        return;
      }
      navigateTo(file + hash);
    });

    window.addEventListener('popstate', (event) => {
      const stateUrl = event.state && event.state.url;
      const file = ((stateUrl || currentPageFile()).split('#')[0].split('?')[0]) || 'index.html';
      const hash = location.hash || '';
      if (file === (renderedFile || currentPageFile())) {
        cancelPendingNavigation();
        if (hash) scrollToSection(hash);
        return;
      }
      navigateTo(file + hash, null, { pop: true });
    });
  }

  /* ---------------------------------------------------------
     Global events
     --------------------------------------------------------- */
  function initEvents() {
    // Click delegation
    document.addEventListener('click', (event) => {
      const volWrap = $('#playerVolWrap');
      if (volWrap && volWrap.classList.contains('is-open') && !event.target.closest('#playerVolWrap')) toggleVolPopover(false);

      // any click / tap dismisses the easter-egg ribbon (small grace window so the triggering tap doesn't hide it)
      if (eggRibbon && eggRibbon.classList.contains('is-show') && performance.now() - fx.ribbonAt > 450) hideEggRibbon();

      // opening letter: reopen from the footer
      if (event.target.closest('[data-reopen-letter]')) { event.preventDefault(); openLetter(); return; }
      // home news → timeline detail view
      const homeNewsBtn = event.target.closest('[data-open-news]');
      if (homeNewsBtn) { openNewsInTimeline(homeNewsBtn.dataset.openNews); return; }
      // V1.2 采集动态 → 动态页对应卡片
      const liveNewsBtn = event.target.closest('[data-open-live-news]');
      if (liveNewsBtn) { openLiveNews(liveNewsBtn.dataset.openLiveNews); return; }
      const newsAll = event.target.closest('[data-news-all]');
      if (newsAll) {
        event.preventDefault();
        navigateTo('timeline.html', () => window.setTimeout(() => setTimelineView('detail', false), 240));
        return;
      }
      // 集齐 4/4 后：连点「秘密彩蛋 4/4」提示框 5 下重播集齐笑声
      if (event.target.closest('#eggHint') && currentPageKey() === 'home') { handleEggHintTap(); return; }

      // fan easter eggs: five quick taps on the hero title / the "BORN 1995 · 01·03" stamp
      const eggTarget = event.target.closest('.hero-title-main, .hero-stamp, .about-seal, .about-sign');
      if (eggTarget && currentPageKey() === 'home') {
        // 标题彩蛋只认 JISOO 文字本身，右侧空白区域不触发
        if (!eggTarget.classList.contains('hero-title-main') || heroTitleTextHit(event.clientX, event.clientY)) {
          handleEggTap(eggTarget);
          return;
        }
      }

      // timeline detail popover: close button / related-news card / node tap
      if (event.target.closest('[data-tip-close]')) { hideTimelineTip(true); return; }
      const tipNews = event.target.closest('[data-tip-news]');
      if (tipNews) { openNewsInTimeline(tipNews.dataset.tipNews); return; }
      const tlNode = event.target.closest('#timelineList .tl-item');
      if (tlNode) {
        // 触屏：只在文字附近轻点才打开；刚滑动过页面（手指移动 > 12px）不触发，避免误触
        if (tipIsTouch()) {
          if (tlTouchStart && (Math.abs(event.clientX - tlTouchStart.x) > 12 || Math.abs(event.clientY - tlTouchStart.y) > 12)) return;
          if (!tlPointNear(tlNode, event.clientX, event.clientY, 10)) return;
        }
        const tlData = DATA.timeline[Number(tlNode.dataset.tlIndex)];
        if (tlData) {
          const samePinned = tipState.pinned && tipState.anchor === tlNode;
          if (samePinned) { tipState.pinned = false; hideTimelineTip(true); }
          else { tipState.pinned = true; showTimelineTip(tlData, tlNode, 0, 0, 'pin'); }
        }
        return;
      }
      if (tipState.pinned && tlTip && !event.target.closest('#tlTip')) hideTimelineTip(true);

      const jumpLink = event.target.closest('[data-jump]');
      if (jumpLink) {
        const target = document.getElementById(jumpLink.dataset.jump);
        if (target) {
          event.preventDefault();
          target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        }
        return;
      }
      const mvtToggle = event.target.closest('[data-mvt-toggle]');
      if (mvtToggle) {
        const card = mvtToggle.closest('.mvt-card');
        if (card) {
          const willOpen = !card.classList.contains('is-open');
          // 手风琴互斥：展开当前 MV 的明细前，先收起其它已展开的明细
          if (willOpen) {
            document.querySelectorAll('.mvt-card.is-open').forEach((other) => {
              if (other === card) return;
              other.classList.remove('is-open');
              const ot = other.querySelector('[data-mvt-toggle]');
              if (ot) { ot.setAttribute('aria-expanded', 'false'); ot.textContent = '展开明细'; }
              const od = other.querySelector('.mvt-detail');
              if (od) od.hidden = true;
            });
          }
          card.classList.toggle('is-open', willOpen);
          mvtToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          mvtToggle.textContent = willOpen ? '收起明细' : '展开明细';
          const detail = card.querySelector('.mvt-detail');
          if (detail) detail.hidden = !willOpen;
        }
        return;
      }
      if (event.target.closest('[data-mvt-retry]')) { MVT.loaded = false; loadMvTrack(); return; }
      const openMusicBtn = event.target.closest('[data-open-music]');
      if (openMusicBtn) {
        closeMobileNav();
        openMusic(openMusicBtn.dataset.openMusic);
        return;
      }
      const mvOpen = event.target.closest('[data-mv-open]');
      if (mvOpen) {
        closeMobileNav();
        openMv(mvOpen.dataset.mvOpen);
        return;
      }
      if (event.target.closest('.mv-close') || event.target.id === 'mvPlayer') {
        mvClosePlayer();
        return;
      }
      const openDramaBtn = event.target.closest('[data-open-drama]');
      if (openDramaBtn) {
        closeMobileNav();
        openDrama(openDramaBtn.dataset.openDrama);
        return;
      }
      const openFilmBtn = event.target.closest('[data-open-film]');
      if (openFilmBtn) {
        closeMobileNav();
        openFilm(openFilmBtn.dataset.openFilm);
        return;
      }
      const openTvCameoBtn = event.target.closest('[data-open-tvcameo]');
      if (openTvCameoBtn) {
        closeMobileNav();
        openTvCameo(openTvCameoBtn.dataset.openTvcameo);
        return;
      }

      // floating player
      const playTrackBtn = event.target.closest('[data-play-track]');
      if (playTrackBtn) { playTrack(playTrackBtn.dataset.playTrack); return; }
      if (event.target.closest('#playerToggle')) { togglePlay(); return; }
      if (event.target.closest('#playerPrev')) { stepTrack(-1); return; }
      if (event.target.closest('#playerNext')) { stepTrack(1); return; }
      if (event.target.closest('#playerClose')) { closePlayer(); return; }
      if (event.target.closest('#playerMini')) {
        if (playerEl) {
          const before = playerEl.offsetHeight;
          const mini = playerEl.classList.toggle('is-mini');
          syncPlayerMini();
          if (!mini && !reduceMotion && playerEl.animate) {
            // Slide up with the pager instead of briefly covering it.
            const delta = playerEl.offsetHeight - before;
            playerEl.animate([{ transform: 'translateY(' + delta + 'px)' }, { transform: 'none' }],
              { duration: 200, easing: 'ease' });
          }
        }
        return;
      }
      if (event.target.closest('#playerMute')) { toggleVolPopover(); return; }
      if (event.target.closest('#playerListBtn')) { toggleQueue(); return; }
      if (event.target.closest('[data-close-modal]')) { closeModal(); return; }

      // video tabs

      // magazine filters / open magazine gallery lightbox
      const magYear = event.target.closest('[data-magazine-year]');
      if (magYear) {
        state.magazineYear = magYear.dataset.magazineYear;
        renderMagazine();
        // 移动端年份条横向滑动：把当前选中的年份滚到可见区域中间
        const activeYear = document.querySelector('#magazineYears .is-active');
        if (activeYear && activeYear.scrollIntoView) activeYear.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        return;
      }
      const magFilter = event.target.closest('[data-magazine-filter]');
      if (magFilter) {
        state.magazineFilter = magFilter.dataset.magazineFilter;
        state.magazineBrandsOpen = false; // 选完品牌自动收起，保持筛选条紧凑（选中项会保留显示）
        renderMagazine();
        // 移动端品牌条横向滑动：把选中的品牌滚到可见区域中间
        const activeBrand = document.querySelector('#magazineFilters .is-active');
        if (activeBrand && activeBrand.scrollIntoView) activeBrand.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        return;
      }
      const magMore = event.target.closest('[data-magazine-more]');
      if (magMore) {
        state.magazineBrandsOpen = !state.magazineBrandsOpen;
        const box = $('#magazineFilters');
        if (box) box.innerHTML = magazineBrandChipsHTML(magazineItems());
        return;
      }
      const magOpen = event.target.closest('[data-magazine-open]');
      if (magOpen) {
        openMagazineLightbox(magOpen.dataset.magazineOpen);
        return;
      }

      // gallery filters
      if (event.target.closest('[data-gallery-year-toggle]')) {
        toggleGalleryYearMenu(event.detail === 0);
        return;
      }
      if (event.target.closest('[data-gallery-year-close]')) {
        closeGalleryYearMenu();
        return;
      }
      const gFilter = event.target.closest('[data-gallery-filter]');
      if (gFilter) {
        closeGalleryYearMenu();
        state.galleryFilter = gFilter.dataset.galleryFilter;
        state.galleryYear = 'all';
        state.galleryPage = 1;
        renderGallery(1);
        return;
      }
      const gYear = event.target.closest('[data-gallery-year]');
      if (gYear) {
        state.galleryYear = gYear.dataset.galleryYear;
        state.galleryPage = 1;
        closeGalleryYearMenu();
        renderGallery(1);
        // 选单选项随重渲染移除后，把焦点还给年份按钮（不滚动页面）
        const yBtn = $('[data-gallery-year-toggle]');
        if (yBtn) { try { yBtn.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
        return;
      }
      const gNav = event.target.closest('[data-gallery-nav]');
      if (gNav) {
        if (gNav.disabled) return;
        const dir = gNav.dataset.galleryNav === 'prev' ? -1 : 1;
        const size = galleryPageSize();
        const totalPages = Math.max(1, Math.ceil(visibleGallery().length / size));
        const target = state.galleryPage + dir;
        if (target < 1 || target > totalPages) return;
        renderGallery(target);
        scrollToGalleryTop();
        return;
      }
      const gItem = event.target.closest('[data-gallery-index]');
      if (gItem) {
        openLightbox(Number(gItem.dataset.galleryIndex));
        return;
      }
      const gRandom = event.target.closest('[data-gallery-random]');
      if (gRandom) {
        closeGalleryYearMenu();
        const list = visibleGallery();
        if (!list.length) return;
        const pick = Math.floor(Math.random() * list.length);
        const size = galleryPageSize();
        const page = Math.floor(pick / size) + 1;
        if (page !== state.galleryPage) { renderGallery(page); scrollToGalleryTop(); }
        openLightbox(pick - (page - 1) * size);
        return;
      }

      // timeline view switch (simple / detail)
      const tlView = event.target.closest('[data-timeline-view]');
      if (tlView) {
        setTimelineView(tlView.dataset.timelineView);
        return;
      }

      // timeline year quick jump
      const tlYearBtn = event.target.closest('[data-tl-year]');
      if (tlYearBtn) {
        tlScrollToYear(tlYearBtn.dataset.tlYear);
        return;
      }
      // timeline category / milestone filters
      const tlCatBtn = event.target.closest('[data-tl-cat]');
      if (tlCatBtn) {
        state.tlCat = tlCatBtn.dataset.tlCat;
        renderTimeline();
        refreshScrollUI();
        return;
      }
      if (event.target.closest('#tlMsToggle')) {
        state.tlMs = !state.tlMs;
        renderTimeline();
        refreshScrollUI();
        return;
      }
      if (event.target.closest('[data-tl-reset]')) {
        state.tlCat = 'all';
        state.tlMs = false;
        renderTimeline();
        refreshScrollUI();
        return;
      }

      // news filters
      const nFilter = event.target.closest('[data-news-filter]');
      if (nFilter) {
        state.newsFilter = nFilter.dataset.newsFilter;
        renderNews();
        return;
      }

      // lightbox
      if (event.target.closest('#lbClose')) { closeLightbox(); return; }
      if (event.target.closest('#lbPrev')) { stepLightbox(-1); return; }
      if (event.target.closest('#lbNext')) { stepLightbox(1); return; }
      const lbRoot = event.target.closest('#lightbox');
      if (lbRoot) {
        const justSwiped = Date.now() - Number(lbRoot.dataset.swipeAt || 0) <= 500;
        if (event.target.closest('#lbSave') || justSwiped) return;
        if (event.target.closest('#lbImg')) {
          // 单张模式（首页小画框）：再点一下照片即关闭；画廊多图模式点图片不关闭
          if (lbRoot.classList.contains('is-single')) closeLightbox();
          return;
        }
        // 点空白区域（含图注、四周暗色背景）关闭
        closeLightbox();
        return;
      }

      // home hero mini polaroid / about small photos → single-photo lightbox (no prev/next)
      const zoomFig = event.target.closest('.hero-mini, .about-photo--still, .about-photo--daily');
      if (zoomFig) { openFigureLightbox(zoomFig); return; }

      // search
      if (event.target.closest('#searchBtn')) { openSearch(); return; }
      if (event.target.closest('[data-close-search]')) { closeSearch(); return; }
      const sTerm = event.target.closest('[data-search-term]');
      if (sTerm) {
        searchInput.value = sTerm.dataset.searchTerm || '';
        SEARCH_STATE.expanded = {};
        renderSearch(searchInput.value);
        searchInput.focus({ preventScroll: true });
        return;
      }
      if (event.target.closest('[data-search-clear-history]')) {
        clearSearchHistory();
        renderSearch(searchInput.value);
        return;
      }
      const sMore = event.target.closest('[data-search-more]');
      if (sMore) {
        SEARCH_STATE.expanded[sMore.dataset.searchMore] = true;
        renderSearch(searchInput.value);
        return;
      }
      const sResult = event.target.closest('.search-result');
      if (sResult) { activateSearchItem(Number(sResult.dataset.searchIndex)); return; }

      // mobile nav
      if (event.target.closest('#menuBtn')) { openMobileNav(); return; }
      if (event.target.closest('#mobileClose') || event.target.closest('#mobileNavBackdrop')) { closeMobileNav(); return; }
      const mobileLink = event.target.closest('#mobileNav nav a');
      if (mobileLink) {
        closeMobileNav();
        // let native anchor jump / smooth scroll; close overlay first
        return;
      }
    });

    // Rapid clicks on the hero title / birthday stamp / about badge / xiuqi signature (easter egg taps) must not select text or focus.
    document.addEventListener('mousedown', (event) => {
      const eggPrevent = event.target.closest && event.target.closest('.hero-title-main, .hero-stamp, .about-seal, .about-sign');
      if (!eggPrevent) return;
      if (eggPrevent.classList.contains('hero-title-main') && !heroTitleTextHit(event.clientX, event.clientY)) return;
      event.preventDefault();
    });

    // Search input
    searchInput.addEventListener('input', () => {
      SEARCH_STATE.expanded = {};
      renderSearch(searchInput.value);
    });
    searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') { event.preventDefault(); moveSearchSelection(1); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); moveSearchSelection(-1); }
      else if (event.key === 'Enter') {
        event.preventDefault();
        const selected = $('.search-result.is-selected', searchResults);
        const idx = selected ? Number(selected.dataset.searchIndex) : 0;
        activateSearchItem(idx);
      }
    });

    // Lightbox swipe (touch): swipe left → next, swipe right → previous
    const lightboxEl = $('#lightbox');
    if (lightboxEl) {
      let sx = 0, sy = 0, tracking = false;
      lightboxEl.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1 || !lightboxEl.classList.contains('is-open')) return;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
      }, { passive: true });
      lightboxEl.addEventListener('touchend', (e) => {
        if (!tracking) return;
        tracking = false;
        const t = e.changedTouches[0];
        const dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          lightboxEl.dataset.swipeAt = String(Date.now());
          stepLightbox(dx < 0 ? 1 : -1);
        }
      }, { passive: true });
    }

    // 触屏手势：记录起点；悬浮窗打开时在页面其它位置滑动 → 立即关闭（在悬浮窗内部滚动不关闭）
    document.addEventListener('touchstart', (event) => {
      const t = event.touches && event.touches[0];
      tlTouchStart = t ? { x: t.clientX, y: t.clientY, at: Date.now() } : null;
    }, { passive: true });
    document.addEventListener('touchmove', (event) => {
      if (!tlTip || !tlTip.classList.contains('is-open')) return;
      if (event.target.closest && event.target.closest('#tlTip')) {
        // 悬浮窗内部：内容可滚动时允许内部滚动；内容没有溢出时，上下滑动视为滚动页面 → 关闭悬浮窗
        if (tlTip.scrollHeight > tlTip.clientHeight + 2) return;
        hideTimelineTip(true);
        return;
      }
      hideTimelineTip(true);
    }, { passive: true });

    // Timeline popover: pointer-follow on hover devices, anchored on keyboard focus
    document.addEventListener('pointermove', (event) => {
      if (!tlTip) return;
      if (event.pointerType === 'touch' || !tipCanHover()) return;
      if (tipState.pinned) return;
      tipState.lastX = event.clientX;
      tipState.lastY = event.clientY;
      const rawNode = event.target.closest ? event.target.closest('#timelineList .tl-item') : null;
      const node = rawNode && tlPointNear(rawNode, event.clientX, event.clientY, 6) ? rawNode : null;
      const hoverOpen = tipState.mode === 'hover' && tlTip.classList.contains('is-open');
      if (node) {
        window.clearTimeout(tipState.hideTimer);
        tipState.hideTimer = 0;
        // Already showing this node's hover card → just move it with the cursor (rAF, transform only).
        if (tipState.hoverNode === node && hoverOpen) {
          scheduleTipPlace();
          return;
        }
        const data = DATA.timeline[Number(node.dataset.tlIndex)];
        if (!data) return;
        if (hoverOpen) {
          // 悬浮窗已打开时切换到另一个条目：立即换内容，不再等待防抖，避免"卡一下"才更新
          window.clearTimeout(tipState.timer);
          tipState.timer = 0;
          tipState.pendingNode = null;
          tipState.hoverNode = node;
          showTimelineTip(data, null, tipState.lastX, tipState.lastY, 'hover');
          return;
        }
        // 从关闭状态首次打开：保留 110ms 防抖，避免鼠标划过时闪烁；计时器触发时总是取最新的节点
        if (tipState.timer) return;
        tipState.pendingNode = node;
        tipState.timer = window.setTimeout(() => {
          tipState.timer = 0;
          const n = tipState.pendingNode;
          tipState.pendingNode = null;
          if (!n || !document.contains(n)) return;
          const d = DATA.timeline[Number(n.dataset.tlIndex)];
          if (!d) return;
          if (tipState.pinned) return;
          tipState.hoverNode = n;
          showTimelineTip(d, null, tipState.lastX, tipState.lastY, 'hover');
        }, 110);
        return;
      }
      // 未命中文字行（空白区域 / 条目之间的空隙）：取消打开计时，稍作停留后关闭悬浮窗
      window.clearTimeout(tipState.timer);
      tipState.timer = 0;
      tipState.pendingNode = null;
      if (!hoverOpen) return;
      if (!tipState.hideTimer) {
        tipState.hideTimer = window.setTimeout(() => {
          tipState.hideTimer = 0;
          hideTimelineTip();
        }, 130);
      }
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      if (!tipState.pinned) hideTimelineTip();
    });
    document.addEventListener('focusin', (event) => {
      const t = event.target;
      if (!t || !t.closest) return;
      if (t.closest('#tlTip')) { window.clearTimeout(tipState.hideTimer); return; }
      // 触屏轻点条目也会让 tabindex 元素获得焦点：交给 click 处理（只在文字附近才打开），避免点空白误触
      if (tlTouchStart && Date.now() - tlTouchStart.at < 900) return;
      const node = t.closest('#timelineList .tl-item');
      if (!node) return;
      const data = DATA.timeline[Number(node.dataset.tlIndex)];
      if (!data) return;
      if (tipState.pinned && tipState.anchor !== node) tipState.pinned = false;
      window.clearTimeout(tipState.timer);
      tipState.timer = 0;
      window.clearTimeout(tipState.hideTimer);
      showTimelineTip(data, node, 0, 0, 'focus');
    });
    document.addEventListener('focusout', (event) => {
      const t = event.target;
      if (!t || !t.closest || tipState.pinned) return;
      if (!t.closest('#timelineList .tl-item')) return;
      window.clearTimeout(tipState.hideTimer);
      tipState.hideTimer = window.setTimeout(() => {
        const active = document.activeElement;
        if (active && active.closest && (active.closest('#tlTip') || active.closest('#timelineList .tl-item'))) return;
        hideTimelineTip();
      }, 160);
    });
    window.addEventListener('scroll', () => {
      // 滚动后缓存的文字命中区域会过期，先清掉，下次悬停重新测量
      tlHitCache = new WeakMap();
      if (!tlTip || !tlTip.classList.contains('is-open')) return;
      // 悬浮窗打开时页面上下滚动 → 默认关闭（触屏滑动 / 鼠标滚轮 / 键盘滚动都一样）
      hideTimelineTip(true);
    }, { passive: true });
    window.addEventListener('resize', () => {
      tlHitCache = new WeakMap();
      if (!tlTip || !tlTip.classList.contains('is-open')) return;
      measureTimelineTip();
      if (tipState.mode === 'hover') { hideTimelineTip(); return; }
      if (tipState.anchor) placeTimelineTip(0, 0, tipState.anchor);
    }, { passive: true });

    // Music cards: 3D tilt + cover shine follow the pointer (fine pointers only)
    let tiltCard = null;
    const clearTilt = () => {
      if (!tiltCard) return;
      tiltCard.style.removeProperty('--rx'); tiltCard.style.removeProperty('--ry');
      tiltCard.style.removeProperty('--mx'); tiltCard.style.removeProperty('--my');
      tiltCard = null;
    };
    document.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || reduceMotion || !tipCanHover()) { clearTilt(); return; }
      const card = event.target.closest ? event.target.closest('.music-card') : null;
      if (!card) { clearTilt(); return; }
      const r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = (event.clientX - r.left) / r.width;
      const py = (event.clientY - r.top) / r.height;
      card.style.setProperty('--ry', `${((px - 0.5) * 9).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${((0.5 - py) * 8).toFixed(2)}deg`);
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      tiltCard = card;
    }, { passive: true });
    document.addEventListener('pointerleave', clearTilt);

    // Gallery relayout when the column count changes
    let galleryResizeTimer = null;
    window.addEventListener('resize', () => {
      if (isGalleryYearMenuOpen()) closeGalleryYearMenu();
      window.clearTimeout(galleryResizeTimer);
      galleryResizeTimer = window.setTimeout(() => {
        if (!$('#galleryGrid') || !DATA.gallery.length) return;
        if (galleryColCount() !== state.galleryCols || galleryPageSize() !== state.galleryPageSize || galleryGap() !== state.galleryGap) renderGallery(state.galleryPage);
      }, 180);
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (event) => {
      const target = event.target;
      if (event.key === 'Tab' && isOpen('#mobileNav')) {
        const first = $('#mobileClose');
        const last = $('#mobileNav nav a:last-child');
        if ((event.shiftKey && target === first) || (!event.shiftKey && target === last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
        return;
      }
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (!typing && !event.ctrlKey && !event.metaKey && !event.altKey) handleEggKey(event.key);

      if (event.key === 'Escape') {
        const consumeEscape = () => {
          event.preventDefault();
          if (event.stopImmediatePropagation) event.stopImmediatePropagation();
        };
        if (finalePlaying) { consumeEscape(); stopFinaleAudio(); return; }
        if (isGalleryYearMenuOpen()) { consumeEscape(); closeGalleryYearMenu(true); return; }
        if (MV_STATE.openId) { consumeEscape(); mvClosePlayer(); return; }
        if (eggRibbon && eggRibbon.classList.contains('is-show')) { consumeEscape(); hideEggRibbon(); return; }
        if (tlTip && tlTip.classList.contains('is-open')) { consumeEscape(); hideTimelineTip(true); return; }
        if (search.classList.contains('is-open')) { consumeEscape(); closeSearch(); return; }
        if ($('#lightbox').classList.contains('is-open')) { consumeEscape(); closeLightbox(); return; }
        if (modal.classList.contains('is-open')) { consumeEscape(); closeModal(); return; }
        if ($('#mobileNav').classList.contains('is-open')) { consumeEscape(); closeMobileNav(); return; }
        if (letterOverlay && !letterOverlay.classList.contains('is-hidden')) { consumeEscape(); closeLetter('skip'); return; }
      }

      if ($('#lightbox').classList.contains('is-open')) {
        if (event.key === 'ArrowLeft') { stepLightbox(-1); }
        if (event.key === 'ArrowRight') { stepLightbox(1); }
        return;
      }

      if ((event.key === 'Enter' || event.key === ' ') && target && target.classList && target.classList.contains('tl-item')) {
        event.preventDefault();
        const tlData = DATA.timeline[Number(target.dataset.tlIndex)];
        if (tlData) {
          const samePinned = tipState.pinned && tipState.anchor === target;
          if (samePinned) { tipState.pinned = false; hideTimelineTip(true); }
          else { tipState.pinned = true; showTimelineTip(tlData, target, 0, 0, 'pin'); }
        }
        return;
      }

      if ((event.key === 'Enter' || event.key === ' ') && target && target.classList && target.classList.contains('track-row') && target.dataset.playTrack) {
        event.preventDefault();
        playTrack(target.dataset.playTrack);
        return;
      }

      if ((event.key === 'Enter' || event.key === ' ') && target && target.classList && target.matches && target.matches('.hero-mini, .about-photo--still, .about-photo--daily')) {
        event.preventDefault();
        openFigureLightbox(target);
        return;
      }

      if ((event.key === 'Enter' || event.key === ' ') && target && target.classList && (target.classList.contains('about-seal') || target.classList.contains('about-sign'))) {
        event.preventDefault();
        handleEggTap(target);
        return;
      }

      if (!typing && (event.key === '/' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'))) {
        event.preventDefault();
        if (!search.classList.contains('is-open')) openSearch();
      }
    });

    initPjax();
  }

  /* ---------------------------------------------------------
     V2.0 智能动态 · 前端读取与展示层
     · 读取顺序：Supabase 云端数据库（RLS 只返回已发布）→ 静态快照
       assets/data/news-live.json（GitHub Actions 定时采集）→ data.js 历史归档。
     · 展示层用 assets/js/news-core.js（与采集端同一份规则）按事件合并去重、
       选重要动态、来源实名；不显示 wb_echo / google_news_ko 等内部代码。
     · 首页最新动态：最多 4 条（1 条重要 + 3 条最新；无重要动态时按最新时间 4 条）。
     · 动态页：重要官宣最多 1 条 + 按日期分组的紧凑单列流；详情弹窗 / 手机底部详情面板。
     --------------------------------------------------------- */
  const NC = window.JISOO_NEWS_CORE || {};
  const NW_TZ = { cn: 8 * 3600000, kr: 9 * 3600000 };
  const NW = {
    cfg: window.JISOO_NEWS || {},
    mode: 'legacy',          // 'db' | 'feed' | 'legacy'
    ready: false,
    loading: null,           // 正在进行的加载 / 刷新 Promise
    checking: false,
    lastFetchAt: 0,
    lastNewCount: 0,
    refreshTimer: 0,
    timerCreates: 0,
    visBound: false,
    rawCount: 0,             // 原始已发布条数（去重前，用于判断是否有新内容）
    pendingCount: 0,         // 自动检查发现的新增条数（等待用户点击查看）
    srcMap: {},
    live: [],                // 已发布的采集动态（按事件去重合并后）
    archive: [],             // data.js 历史动态
    items: [],               // 合并后的全部动态（按发布时间倒序）
    sources: [],
    meta: { lastCheckedAt: 0, lastPublishedAt: 0, lastReviewedAt: 0, lastContentAt: 0 },
    state: { tab: '全部', source: 'all', date: 'all', kw: '', sort: 'desc', shown: 0 },
    TABS: ['全部', '官方公告', '社交媒体', '音乐', '影视', '时尚', '舞台', '综艺', '荣誉', '公开行程'],
    SOCIAL: ['instagram', 'x', 'twitter', 'weibo', 'tiktok', 'facebook', 'threads'],
    VERIFY: { official: '官方发布', verified: '已核实', reported: '媒体报道', unverified: '待核实', archived: '本站归档' },
    PLATFORM: { youtube: 'YouTube', website: '官方网站', wikipedia: '维基百科', news_rss: '新闻 RSS', instagram: 'Instagram', x: 'X', twitter: 'X', weibo: '微博', tiktok: 'TikTok', naver: 'Naver', brand: '品牌', archive: '历史归档' },
    menu: '', sheetOpen: false, sheetDraft: null, searchOpen: false,
    detailId: '', detailScroll: 0
  };
  NW.CATS = NW.TABS.slice(1);
  NW.REFRESH_MS = 4 * 60 * 1000;   // 页面可见时每 4 分钟轻量检查一次更新
  NW.PAGE = () => NW.cfg.pageSize || 10;
  const nwGlobal = { bound: false, kwTimer: 0 };

  function nwParts(ms, offset) {
    const d = new Date(ms + offset);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes() };
  }
  function nwDateStr(ms, offset) {
    if (!ms) return '';
    const p = nwParts(ms, offset);
    return `${p.y}.${pad2(p.m)}.${pad2(p.d)}`;
  }
  function nwDateTimeStr(ms, offset) {
    if (!ms) return '';
    const p = nwParts(ms, offset);
    return `${p.y}.${pad2(p.m)}.${pad2(p.d)} ${pad2(p.hh)}:${pad2(p.mm)}`;
  }
  function nwShortTime(ms) {
    if (!ms) return '';
    const p = nwParts(ms, NW_TZ.cn);
    return `${pad2(p.hh)}:${pad2(p.mm)}`;
  }
  function nwMonthDayTime(ms) {
    if (!ms) return '';
    const p = nwParts(ms, NW_TZ.cn);
    return `${pad2(p.m)}.${pad2(p.d)} ${pad2(p.hh)}:${pad2(p.mm)}`;
  }
  function nwDayKey(ms) {
    const p = nwParts(ms, NW_TZ.cn);
    return `${p.y}-${pad2(p.m)}-${pad2(p.d)}`;
  }
  function nwDayLabel(key) {
    const now = Date.now();
    if (key === nwDayKey(now)) return '今天';
    if (key === nwDayKey(now - 86400000)) return '昨天';
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!m) return key;
    const curY = nwParts(now, NW_TZ.cn).y;
    return (+m[1] === curY ? '' : m[1] + ' 年 ') + `${+m[2]} 月 ${+m[3]} 日`;
  }
  function nwCat(c) {
    const v = String(c || '').trim();
    if (v === '活动' || v === '行程') return '公开行程';
    return NW.CATS.includes(v) ? v : '公开行程';
  }
  function nwLegacyMs(date) {
    const str = String(date || '').trim();
    const m = /^(\d{4})\.(\d{1,2})\.(\d{1,2})$/.exec(str);
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], 0, 0, 0) - NW_TZ.kr;
    // Month-only legacy dates (e.g. 2011.07) use the month's first instant ONLY as a sorting key;
    // display keeps the real YYYY.MM string and never fabricates a day.
    const ym = /^(\d{4})\.(\d{1,2})$/.exec(str);
    if (ym) return Date.UTC(+ym[1], +ym[2] - 1, 1, 0, 0, 0) - NW_TZ.kr;
    return 0;
  }
  function nwUrlKey(u) {
    try {
      const x = new URL(u);
      const host = x.hostname.replace(/^www\./i, '').toLowerCase();
      if (/(^|\.)youtube\.com$/.test(host) || host === 'youtu.be') {
        const v = x.searchParams.get('v') || (x.pathname.split('/').filter(Boolean).pop() || '');
        return 'yt:' + v;
      }
      return host + x.pathname.replace(/\/+$/, '').toLowerCase();
    } catch (err) { return ''; }
  }
  function nwTitleKey(t) {
    return compactText(String(t || '').replace(/(jisoo|金智秀|blackpink|지수)/gi, ' '));
  }
  function nwBigrams(s) {
    const out = new Set();
    for (let i = 0; i < s.length - 1; i++) out.add(s.slice(i, i + 2));
    return out;
  }
  function nwDice(a, b) {
    if (a.length < 2 || b.length < 2) return 0;
    const A = nwBigrams(a), B = nwBigrams(b);
    let hit = 0;
    A.forEach((g) => { if (B.has(g)) hit += 1; });
    return (2 * hit) / (A.size + B.size);
  }
  function nwSameEvent(a, b) {
    if (a.uKey && b.uKey && a.uKey === b.uKey) return true;
    const ta = a.tKey, tb = b.tKey;
    if (!ta || !tb) return false;
    if (ta === tb) return true;
    const short = ta.length <= tb.length ? ta : tb;
    const long = short === ta ? tb : ta;
    if (short.length >= 12 && long.indexOf(short) !== -1) return true;
    if (short.length >= 10 && nwDice(ta, tb) >= 0.78) return true;
    return false;
  }
  function nwCleanSummary(s) {
    return String(s || '')
      .replace(/https?:\/\/\S+/gi, ' ')
      .replace(/(?:^|\s)www\.\S+/gi, ' ')
      .replace(/\s*[/|｜·,，、]\s*(?=\s|$)/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
  // 只有标题 / 「来源 报道：标题」壳不算摘要，不编造正文
  function nwIsShellText(text, title) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t) return true;
    const stripped = t.replace(/^[^：:]{1,40}(报道|報導|report(?:s|ed)?)[：:]\s*/i, '').trim();
    const clean = (x) => String(x || '').replace(/https?:\/\/\S+/gi, '').replace(/[·\-—|｜:：\s]+/g, '');
    const a = clean(stripped), b = clean(title);
    return a === b || (!!b && (a === b || a.indexOf(b) === 0 && a.length - b.length <= 6));
  }
  function nwDetailSummary(it) {
    const s = nwCleanSummary(it.summary);
    if (s && !nwIsShellText(s, it.title)) return s;
    if (it.origin === 'legacy') return nwCleanSummary(it.summary);
    const raw = nwCleanSummary(it.originalText);
    if (raw && !nwIsShellText(raw, it.title) && raw.length >= 24) return raw;
    return '';
  }
  function nwRefName(r) {
    const pub = String((r && r.publisher) || '').trim();
    const sid = String((r && r.source_id) || '');
    const plat = String((r && r.source_platform) || '').toLowerCase();
    const isAgg = plat === 'news_rss' || /^google_news/i.test(sid);
    if (pub && !/^google\s*news$/i.test(pub)) return isAgg ? `${pub}（Google News）` : pub;
    if (sid && NC.sourceLabelOf) return NC.sourceLabelOf(sid, NW.srcMap);
    if (plat === 'weibo') return '微博' + (r.source_account ? ' ' + r.source_account : '');
    if (plat === 'news_rss') return 'Google News';
    return (NW.PLATFORM[plat] || '公开来源') + (r.source_account ? ' ' + r.source_account : '');
  }
  function nwRefs(raw) {
    const arr = Array.isArray(raw.references) ? raw.references : (Array.isArray(raw.news_references) ? raw.news_references : []);
    const seen = new Set();
    const out = [];
    arr.forEach((r) => {
      if (!r || !r.source_url || seen.has(r.source_url)) return;
      seen.add(r.source_url);
      out.push({ name: nwRefName(r), url: r.source_url, title: r.original_title || '', platform: String(r.source_platform || '').toLowerCase() });
    });
    return out;
  }
  // 公开元信息在数据库模式下不返回来源列表：用与 news-sources.json 一致的展示名兜底（不显示内部 ID）
  const NW_SOURCE_NAMES = (NC.SOURCE_LABELS && Object.assign({}, NC.SOURCE_LABELS)) || {
    yt_jisoo: 'JISOO 官方 YouTube', yt_blackpink: 'BLACKPINK 官方 YouTube', blissoo_site: 'BLISSOO 官方网站',
    wikipedia_en: 'Wikipedia · Jisoo (EN)', google_news_en: 'Google News · JISOO (EN)', google_news_ko: 'Google News · 지수 (KO)',
    wb_echo: '微博 · @金智秀_KimJisooEcho', wb_official: '微博 · @sooyaaa_智秀（官方）', wb_stardust: '微博 · @KimJisoo金智秀_StarDust',
    x_blissoo: 'X · @officialBLISSOO', ig_sooyaaa: 'Instagram · @sooyaaa__', naver_news: 'Naver News · 지수', archive: '本站历史归档'
  };
  function nwSourceNameOf(raw, srcMap) {
    const name = String(raw.source_name || '').trim();
    if (name && !/^[a-z0-9_\-]+$/i.test(name)) return name;
    if (NC.displaySourceOf) {
      const d = NC.displaySourceOf(raw, srcMap);
      if (d && !/^[a-z0-9_\-]+$/i.test(d)) return d;
    }
    const src = srcMap[raw.source_id] || {};
    return src.name || NW_SOURCE_NAMES[raw.source_id] || '公开来源';
  }
  function nwNormLive(raw, srcMap) {
    const src = srcMap[raw.source_id] || {};
    const platform = String(raw.source_platform || src.platform || '').toLowerCase();
    const title = raw.title_zh || raw.original_title || '（无标题）';
    const url = raw.source_url || '';
    const publishedMs = Date.parse(raw.published_at || '') || Date.parse(raw.fetched_at || '') || 0;
    return {
      id: String(raw.id), origin: 'live',
      title, originalTitle: raw.original_title || '', summary: raw.summary_zh || '', originalText: raw.original_text || '',
      category: nwCat(raw.category),
      sourceId: raw.source_id || '', sourceName: nwSourceNameOf(raw, srcMap), publisher: raw.publisher || '',
      platform, platformLabel: NW.PLATFORM[platform] || raw.source_platform || '来源',
      account: raw.source_account || src.account || '',
      verify: raw.verification_status || 'unverified',
      tier: raw.source_tier || (NC.tierOfSource ? NC.tierOfSource({ source_id: raw.source_id, source_type: src.sourceType }) : 'D'),
      url, uKey: nwUrlKey(url), tKey: nwTitleKey(title),
      refs: nwRefs(raw), cover: (window.JISOO_NEWS_COVERS || {})[String(raw.id)] || raw.cover_url || '',
      published_at: raw.published_at || new Date(publishedMs || 0).toISOString(),
      publishedMs, eventAt: raw.event_at || '', fetchedMs: Date.parse(raw.fetched_at || '') || 0,
      updatedMs: Date.parse(raw.updated_at || '') || 0,
      reviewedMs: Date.parse(raw.reviewed_at || '') || 0,
      featured: !!raw.is_featured, lang: raw.language || '', trans: raw.translation_status || 'fallback',
      importance: typeof raw.importance === 'number' ? raw.importance : (NC.importanceScore ? NC.importanceScore(raw) : 0),
      mergedCount: raw.merged_count || 1, mergedIds: Array.isArray(raw.merged_ids) ? raw.merged_ids.map(String) : [],
      legacyDate: '', thumbTitle: '', thumbSub: ''
    };
  }
  function nwNormLegacy(n) {
    const links = (n.links || []).filter((l) => l && l.url);
    const url = links.length ? links[0].url : '';
    return {
      id: String(n.id), origin: 'legacy',
      title: n.title || '', originalTitle: '', summary: n.body || '', originalText: '',
      category: nwCat(n.cat),
      sourceId: 'archive', sourceName: n.sourceName || '本站历史归档',
      platform: 'archive', platformLabel: '历史归档', account: '',
      verify: n.verify || 'archived', tier: n.tier || 'A', eventAt: n.eventAt || '',
      url, uKey: nwUrlKey(url), tKey: nwTitleKey(n.title || ''),
      refs: links.map((l) => ({ name: l.label || '原文', url: l.url, title: '', platform: '' })),
      cover: n.img || '',
      published_at: new Date(nwLegacyMs(n.date) || 0).toISOString(),
      publishedMs: nwLegacyMs(n.date), fetchedMs: 0, updatedMs: 0, reviewedMs: 0,
      featured: false, lang: 'zh', trans: 'manual', importance: 0, mergedCount: 1, mergedIds: [],
      thumbTitle: n.thumbTitle || '', thumbSub: n.thumbSub || '', legacyDate: n.date || ''
    };
  }
  function nwNormSource(s) {
    return {
      id: s.id, name: s.name || s.id, platform: String(s.platform || '').toLowerCase(),
      account: s.account || '',
      sourceType: s.source_type || s.sourceType || 'media',
      tier: s.tier || '',
      enabled: s.enabled !== false,
      autoPublish: !!(s.auto_publish || s.autoPublish),
      interval: s.interval_minutes || s.intervalMinutes || 0,
      lastCheckedAt: Date.parse(s.last_checked_at || s.lastCheckedAt || '') || 0,
      lastContentAt: Date.parse(s.last_content_at || s.lastContentAt || '') || 0,
      failureCount: Number(s.failure_count || s.failureCount || 0),
      lastError: s.last_error || s.lastError || '',
      itemCount: s.item_count || s.itemCount || 0
    };
  }
  function nwSort(list) {
    return list.sort((a, b) => (b.publishedMs - a.publishedMs) || (a.origin === 'live' ? -1 : 1));
  }
  function nwMerge(live, archive) {
    const out = live.slice();
    archive.forEach((it) => { if (!out.some((o) => nwSameEvent(o, it))) out.push(it); });
    return nwSort(out);
  }
  function nwApplyLive(mode, rawItems, rawSources, meta) {
    const srcMap = {};
    (rawSources || []).forEach((s) => { if (s && s.id) srcMap[s.id] = s; });
    NW.srcMap = srcMap;
    NW.mode = mode;
    NW.sources = (rawSources || []).filter((s) => s && s.id).map(nwNormSource);
    const pubRaw = (rawItems || []).filter((r) => r && (!r.publish_status || r.publish_status === 'published'));
    NW.rawCount = pubRaw.length;
    // 展示层按事件合并去重（与采集端同一份 news-core 规则）：同事件多来源只显示一条，其他链接作为参考来源
    let mergedRaw = pubRaw;
    if (NC.mergeDuplicates) {
      try { mergedRaw = NC.mergeDuplicates(pubRaw, srcMap).list || pubRaw; } catch (_e) { mergedRaw = pubRaw; }
    }
    NW.live = mergedRaw.map((r) => nwNormLive(r, srcMap)).filter((it) => it.publishedMs && it.title);
    const srcChecked = NW.sources.reduce((m, s) => Math.max(m, s.lastCheckedAt), 0);
    const fetched = NW.live.reduce((m, it) => Math.max(m, it.fetchedMs), 0);
    // 最近内容发布时间 = 已发布内容里最新一条的原文发布时间；最近采集检查时间单独记录（不用审核 / 修改时间冒充）
    const liveNewest = NW.live.reduce((m, it) => Math.max(m, it.publishedMs), 0);
    const archiveNewest = NW.archive.reduce((m, it) => Math.max(m, it.publishedMs), 0);
    const reviewed = NW.live.reduce((m, it) => Math.max(m, it.reviewedMs), 0);
    const published = liveNewest || archiveNewest;
    NW.meta = {
      lastCheckedAt: (meta && meta.lastCheckedAt) || srcChecked || fetched,
      lastPublishedAt: published,
      lastReviewedAt: (meta && meta.lastReviewedAt) || reviewed,
      lastContentAt: published
    };
    NW.items = nwMerge(NW.live, NW.archive);
  }

  function nwHeaders(auth) {
    const key = (NW.cfg.supabase && NW.cfg.supabase.anonKey) || '';
    const h = { apikey: key, Accept: 'application/json' };
    if (auth) h.Authorization = 'Bearer ' + auth;
    else if (/^eyJ/.test(key)) h.Authorization = 'Bearer ' + key;
    return h;
  }
  function nwFetchJSON(url, opts, timeoutMs) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? window.setTimeout(() => ctrl.abort(), timeoutMs || 6500) : 0;
    const options = Object.assign({}, opts || {});
    if (ctrl) options.signal = ctrl.signal;
    return window.fetch(url, options).then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).finally(() => { if (timer) window.clearTimeout(timer); });
  }
  function nwDbReady() {
    return !!(NW.cfg.supabase && NW.cfg.supabase.url && NW.cfg.supabase.anonKey && NW.cfg.rpc && NW.cfg.tables);
  }
  const NW_DB_CACHE_KEY = 'jisoo_nw_db_v1';
  const NW_DB_CACHE_TTL = 120000;
  function nwReadDbCache() {
    try {
      const raw = sessionStorage.getItem(NW_DB_CACHE_KEY);
      if (!raw) return null;
      const j = JSON.parse(raw);
      if (!j || !j.t || Date.now() - j.t > NW_DB_CACHE_TTL || !j.meta || !Array.isArray(j.rows) || !j.rows.length) return null;
      return { meta: j.meta, rows: j.rows };
    } catch (_e) { return null; }
  }
  function nwWriteDbCache(meta, rows) {
    try { sessionStorage.setItem(NW_DB_CACHE_KEY, JSON.stringify({ t: Date.now(), meta, rows })); } catch (_e) { /* ignore */ }
  }
  function nwClearDbCache() {
    try { sessionStorage.removeItem(NW_DB_CACHE_KEY); } catch (_e) { /* ignore */ }
  }
  function nwLoadDb() {
    const cached = nwReadDbCache();
    if (cached) return Promise.resolve(cached);
    const base = String(NW.cfg.supabase.url || '').replace(/\/+$/, '');
    const tables = NW.cfg.tables, rpc = NW.cfg.rpc;
    const metaP = nwFetchJSON(`${base}/rest/v1/rpc/${rpc.meta}`, { method: 'POST', headers: Object.assign(nwHeaders(), { 'Content-Type': 'application/json' }), body: '{}' });
    const listP = nwFetchJSON(`${base}/rest/v1/${tables.news}?select=*,news_references(*)&publish_status=eq.published&order=is_featured.desc,published_at.desc&limit=200`, { headers: nwHeaders() });
    return Promise.all([metaP, listP]).then(([meta, rows]) => {
      if (!meta || !Array.isArray(rows) || !rows.length) throw new Error('no published rows');
      nwWriteDbCache(meta, rows);
      return { meta, rows };
    });
  }
  function nwLoadFeed() {
    const url = NW.cfg.staticFeed || 'assets/data/news-live.json';
    return nwFetchJSON(url, { cache: 'no-cache' }).then((feed) => {
      if (!feed || !Array.isArray(feed.items)) throw new Error('bad feed');
      const published = feed.items.filter((it) => it && it.publish_status === 'published');
      return { feed, published };
    });
  }
  function nwMetaFromDb(meta) {
    return {
      lastCheckedAt: Date.parse(meta.last_checked_at || '') || 0,
      lastPublishedAt: Date.parse(meta.last_published_at || meta.last_content_at || '') || 0,
      lastReviewedAt: Date.parse(meta.last_reviewed_at || '') || 0
    };
  }
  function nwMetaFromFeed(feed) {
    return {
      lastCheckedAt: Date.parse(feed.lastCheckedAt || '') || 0,
      lastPublishedAt: Date.parse(feed.lastPublishedAt || feed.lastContentAt || '') || 0,
      lastReviewedAt: Date.parse(feed.lastReviewedAt || '') || 0
    };
  }

  // 读取最新动态：db → feed → data.js 三级回退（仅首次加载时逐级回退）。
  // 已经处于 db / feed 模式时的「刷新失败」不会降级覆盖现有数据。
  function loadLiveNews(opts) {
    if (NW.loading) return NW.loading;
    const silent = !!(opts && opts.silent);
    NW.checking = true;
    NW.loading = (async () => {
      const prevMode = NW.mode, prevReady = NW.ready;
      const prevIds = new Set(NW.live.map((it) => it.id));
      let dbErr = '';
      if (nwDbReady()) {
        try {
          const { meta, rows } = await nwLoadDb();
          nwApplyLive('db', rows, meta.sources || [], nwMetaFromDb(meta));
          NW.ready = true;
          NW.error = '';
          return nwFinishLoad(prevIds, prevReady, silent);
        } catch (err) { dbErr = String((err && err.message) || err); }
      }
      if (prevReady && (prevMode === 'db' || prevMode === 'feed')) {
        NW.error = dbErr || 'refresh failed';
        return NW;
      }
      try {
        const { feed, published } = await nwLoadFeed();
        nwApplyLive('feed', published, feed.sources || [], nwMetaFromFeed(feed));
        NW.ready = true;
        NW.error = dbErr ? `db: ${dbErr}` : '';
      } catch (err) {
        NW.mode = 'legacy';
        NW.error = dbErr ? `${dbErr}; feed failed` : String((err && err.message) || err);
        NW.live = [];
        NW.sources = [];
        NW.rawCount = 0;
        NW.items = nwMerge([], NW.archive);
        NW.meta = { lastCheckedAt: 0, lastPublishedAt: NW.archive.reduce((m, it) => Math.max(m, it.publishedMs), 0), lastReviewedAt: 0, lastContentAt: 0 };
        NW.ready = true;
      }
      return nwFinishLoad(prevIds, prevReady, silent);
    })().finally(() => { NW.loading = null; NW.checking = false; NW.lastFetchAt = Date.now(); });
    return NW.loading;
  }
  function nwFinishLoad(prevIds, prevReady, silent) {
    NW.lastNewCount = prevReady ? NW.live.filter((it) => !prevIds.has(it.id)).length : 0;
    nwAfterLoad({ silent: !!silent });
    return NW;
  }
  function nwAfterLoad(opts) {
    const silent = !!(opts && opts.silent);
    nwAddSearchEntries();
    if (search && search.classList.contains('is-open') && searchInput && searchInput.value.trim()) renderSearch(searchInput.value);
    // 自动检查（silent）：不重排首页 / 动态页，避免阅读位置跳动；只更新状态条并提示有新动态
    if (silent) {
      if ($('#newsStatus')) nwRenderStatus();
      return;
    }
    if ($('#newsPageGrid')) nwRenderAll();
    if ($('#homeNewsGrid')) renderHomeNews();
    if ($('#newsGrid')) renderNews();
    const detailCount = $('[data-tl-count="detail"]');
    if (detailCount) detailCount.textContent = String(NW.items.length);
  }

  // 轻量检查：只读元信息 / 小快照；只有确实变化时才重新读取（无新消息保持原状，不重复提示）
  async function nwPeekChanged() {
    if (nwDbReady()) {
      try {
        const base = String(NW.cfg.supabase.url || '').replace(/\/+$/, '');
        const meta = await nwFetchJSON(`${base}/rest/v1/rpc/${NW.cfg.rpc.meta}`, { method: 'POST', headers: Object.assign(nwHeaders(), { 'Content-Type': 'application/json' }), body: '{}' }, 5000);
        if (NW.mode !== 'db') return true;
        const latest = Date.parse((meta && meta.last_published_at) || '') || 0;
        const count = Number(meta && meta.published_count);
        if (latest && latest !== NW.meta.lastPublishedAt) return true;
        if (Number.isFinite(count) && count !== NW.rawCount) return true;
        return false;
      } catch (err) { /* 数据库暂时不可达：继续尝试快照比较 */ }
    }
    if (NW.mode === 'feed') {
      try {
        const { feed, published } = await nwLoadFeed();
        const latest = Date.parse(feed.lastPublishedAt || feed.lastContentAt || '') || 0;
        return latest !== NW.meta.lastPublishedAt || published.length !== NW.rawCount;
      } catch (err) { return false; }
    }
    if (NW.mode === 'legacy') {
      try { const { published } = await nwLoadFeed(); return published.length > 0; } catch (err) { return false; }
    }
    return false;
  }

  async function refreshLiveNews(opts) {
    const manual = !!(opts && opts.manual);
    if (NW.loading) return NW.loading;
    const btn = manual ? $('[data-nw-refresh]') : null;
    if (btn) { btn.classList.add('is-spinning'); btn.disabled = true; }
    const before = { mode: NW.mode, count: NW.live.length, raw: NW.rawCount, last: NW.meta.lastPublishedAt };
    try {
      if (!manual && NW.ready) {
        const changed = await nwPeekChanged();
        if (!changed) { NW.lastFetchAt = Date.now(); return { changed: false, added: 0 }; }
        // 自动检查发现更新：静默拉取，不立即重排页面；提示用户点击查看（保持阅读位置）
        nwClearDbCache();
        await loadLiveNews({ silent: true });
        const added = Math.max(0, NW.live.length - before.count);
        const changedNow = NW.mode !== before.mode || NW.live.length !== before.count || NW.meta.lastPublishedAt !== before.last || NW.rawCount !== before.raw;
        if (changedNow && added > 0) {
          NW.pendingCount = added;
          nwShowNotice(added);
        }
        return { changed: changedNow, added };
      }
      nwClearDbCache();
      await loadLiveNews();
      const added = NW.mode === before.mode ? Math.max(0, NW.live.length - before.count) : 0;
      const changed = NW.mode !== before.mode || NW.live.length !== before.count || NW.meta.lastPublishedAt !== before.last;
      const failed = !!NW.error && NW.mode === before.mode && !changed;
      if (manual) {
        NW.pendingCount = 0; nwHideNotice();
        toast(failed ? '刷新失败，已保留当前内容' : (changed ? (added ? `已更新：新增 ${added} 条动态` : '已更新到最新内容') : '已是最新，没有新动态'));
      }
      return { changed, added, failed };
    } catch (err) {
      if (manual) toast('刷新失败，请稍后再试');
      return { changed: false, added: 0, failed: true };
    } finally {
      if (btn) { btn.classList.remove('is-spinning'); btn.disabled = false; }
    }
  }

  function nwShowNotice(count) {
    const host = $('#newsStatus') || $('#homeNewsGrid');
    if (!host || !host.parentNode) return;
    let bar = document.querySelector('.nw-notice');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'nw-notice';
      bar.setAttribute('role', 'status');
      host.parentNode.insertBefore(bar, host);
    }
    bar.innerHTML = `<span class="nw-notice-text">有 ${count} 条新动态</span><button class="nw-notice-btn" type="button" data-nw-apply-update>查看更新</button><button class="nw-notice-btn nw-notice-btn--ghost" type="button" data-nw-notice-ok>稍后</button>`;
    bar.classList.add('is-show');
    window.clearTimeout(nwShowNotice.timer);
    nwShowNotice.timer = window.setTimeout(() => bar.classList.remove('is-show'), 15000);
  }
  function nwHideNotice() {
    const bar = $('.nw-notice');
    if (bar) bar.classList.remove('is-show');
  }
  function nwApplyPendingUpdate() {
    NW.pendingCount = 0;
    nwHideNotice();
    if ($('#newsPageGrid')) nwRenderAll();
    if ($('#homeNewsGrid')) renderHomeNews();
  }

  // 自动刷新：单个定时器 + 页面可见性 / 网络恢复监听；不会重复创建定时器
  function nwStartAutoRefresh() {
    if (NW.refreshTimer) return;
    NW.timerCreates = (NW.timerCreates || 0) + 1;
    const onNewsSurface = () => !!($('#newsPageGrid') || $('#homeNewsGrid') || $('#newsGrid'));
    NW.refreshTimer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (NW.loading || NW.checking) return;
      if (!onNewsSurface()) return;
      if (Date.now() - NW.lastFetchAt < 60000) return;
      refreshLiveNews({ manual: false }).catch(() => {});
    }, NW.REFRESH_MS || 240000);
    if (NW.visBound) return;
    NW.visBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (NW.loading || !NW.ready) return;
      if (!($('#newsPageGrid') || $('#homeNewsGrid') || $('#newsGrid'))) return;
      if (Date.now() - NW.lastFetchAt < 45000) return;
      refreshLiveNews({ manual: false }).catch(() => {});
    });
    window.addEventListener('online', () => {
      if (NW.loading || !NW.ready) return;
      if (!($('#newsPageGrid') || $('#homeNewsGrid') || $('#newsGrid'))) return;
      if (Date.now() - NW.lastFetchAt < 30000) return;
      refreshLiveNews({ manual: false }).catch(() => {});
    });
  }

  function nwAddSearchEntries() {
    if (!Array.isArray(state.searchItems) || !state.searchItems.length) return;
    const seen = new Set(state.searchItems.map((e) => e.id));
    NW.live.forEach((it) => {
      const id = 'live-news:' + it.id;
      if (seen.has(id)) return;
      state.searchItems.push(makeSearchEntry({
        id, group: '动态', kind: '动态', title: it.title,
        sub: `${nwDateStr(it.publishedMs, NW_TZ.cn)} · ${it.category} · ${it.sourceName}`,
        aka: [it.category, it.sourceName, it.platformLabel, it.originalTitle, '最新动态', 'news'],
        keywords: `${it.summary} ${it.originalTitle} ${it.refs.map((r) => r.name).join(' ')}`,
        year: String(nwParts(it.publishedMs, NW_TZ.cn).y || ''),
        action: 'live-news', target: { id: it.id }, weight: 14
      }));
      seen.add(id);
    });
  }

  // 首页最新动态：最多 4 条 = 1 条重要动态 + 3 条最新动态；无重要动态则按最新时间 4 条；同事件不重复；不足按实际数量
  function nwHomeList() {
    const list = NW.ready ? NW.items : nwSort(NW.archive.slice());
    if (NC.pickHomeNews) {
      try {
        const picked = NC.pickHomeNews(list, 4);
        return picked.map((p) => list.find((x) => x.id === p.id)).filter(Boolean);
      } catch (_e) { /* fall through */ }
    }
    return list.slice(0, 4);
  }

  function nwTabMatch(it, tab) {
    if (tab === '全部') return true;
    if (tab === '官方公告') return it.category === '官方公告' || it.verify === 'official';
    if (tab === '社交媒体') return it.category === '社交媒体' || NW.SOCIAL.includes(String(it.platform || '').toLowerCase());
    return it.category === tab;
  }
  function nwFiltered() {
    const st = NW.state;
    const kw = normText(st.kw || '');
    const now = Date.now();
    const days = st.date === 'all' ? 0 : (Number(st.date) || 0);
    const cutoff = days ? now - days * 86400000 : 0;
    const list = NW.items.filter((it) => {
      if (!nwTabMatch(it, st.tab)) return false;
      if (st.source !== 'all' && it.sourceId !== st.source) return false;
      if (cutoff && it.publishedMs < cutoff) return false;
      if (kw) {
        const hay = normText(`${it.title} ${it.summary} ${it.originalTitle} ${it.sourceName} ${it.category}`);
        if (hay.indexOf(kw) === -1) return false;
      }
      return true;
    });
    if (st.sort === 'asc') list.sort((a, b) => a.publishedMs - b.publishedMs);
    else list.sort((a, b) => b.publishedMs - a.publishedMs);
    return list;
  }
  function nwIsDefaultView() {
    const st = NW.state;
    return st.tab === '全部' && st.source === 'all' && st.date === 'all' && !String(st.kw || '').trim();
  }

  // 普通访客只看到：最新内容发布时间、最近采集检查时间、动态总数、刷新按钮
  function nwRenderStatus() {
    const box = $('#newsStatus');
    if (!box) return;
    box.dataset.nwMode = NW.mode;
    const lastPub = NW.meta.lastPublishedAt;
    const updated = lastPub ? nwDateTimeStr(lastPub, NW_TZ.cn) : '暂无更新';
    const checked = NW.meta.lastCheckedAt ? nwDateTimeStr(NW.meta.lastCheckedAt, NW_TZ.cn) : '—';
    box.innerHTML = `<div class="nw-status-bar">
        <div class="nw-status-main">
          <span class="nw-status-item"><b>最新内容</b><em>${escapeHTML(updated)}</em><small>发布时间 · 北京时间</small></span>
          <span class="nw-status-sep" aria-hidden="true"></span>
          <span class="nw-status-item"><b>最近采集检查</b><em>${escapeHTML(checked)}</em><small>北京时间</small></span>
          <span class="nw-status-sep" aria-hidden="true"></span>
          <span class="nw-status-item"><b>收录动态</b><em><strong>${NW.items.length}</strong> 条</em></span>
        </div>
        <button class="nw-refresh" type="button" data-nw-refresh aria-label="刷新动态" title="刷新动态">
          <span>刷新</span>
        </button>
      </div>`;
  }

  // ---------- 筛选控件（电脑端单行下拉工具栏；手机端 44px 紧凑栏 + 底部筛选面板） ----------
  function nwTabOptions() {
    const counts = {};
    NW.items.forEach((it) => { NW.TABS.forEach((t) => { if (nwTabMatch(it, t)) counts[t] = (counts[t] || 0) + 1; }); });
    return NW.TABS.filter((t) => t === '全部' || (counts[t] || 0) > 0).map((t) => ({ key: t, label: t === '全部' ? '全部分类' : t, count: counts[t] || 0 }));
  }
  function nwSourceOptions() {
    const counts = {};
    NW.items.forEach((it) => { counts[it.sourceId] = (counts[it.sourceId] || 0) + 1; });
    const nameOf = (id) => {
      const s = NW.sources.find((x) => x.id === id);
      return s ? s.name : (NW_SOURCE_NAMES[id] || '公开来源');
    };
    const ids = Object.keys(counts).sort((a, b) => (counts[b] - counts[a]) || a.localeCompare(b));
    return [{ key: 'all', label: '全部来源', count: NW.items.length }].concat(ids.map((id) => ({ key: id, label: nameOf(id), count: counts[id] })));
  }
  const NW_TIME_OPTIONS = [
    { key: 'all', label: '全部时间' }, { key: '1', label: '今天（24 小时内）' }, { key: '7', label: '最近 7 天' },
    { key: '30', label: '最近 30 天' }, { key: '365', label: '最近一年' }
  ];
  const NW_SORT_OPTIONS = [{ key: 'desc', label: '最新优先' }, { key: 'asc', label: '最早优先' }];
  function nwOptionsFor(dim) {
    if (dim === 'tab') return nwTabOptions();
    if (dim === 'source') return nwSourceOptions();
    if (dim === 'date') return NW_TIME_OPTIONS;
    if (dim === 'sort') return NW_SORT_OPTIONS;
    return [];
  }
  function nwCurrentLabel(dim) {
    const cur = String(NW.state[dim] == null ? '' : NW.state[dim]);
    const opts = nwOptionsFor(dim);
    for (let i = 0; i < opts.length; i++) if (String(opts[i].key) === cur) return opts[i].label;
    return opts[0] ? opts[0].label : '';
  }
  function nwMenuOptionsHTML(dim) {
    const cur = String(NW.state[dim] == null ? '' : NW.state[dim]);
    return nwOptionsFor(dim).map((o) => {
      const on = String(o.key) === cur;
      return `<button class="nw-opt${on ? ' is-active' : ''}" type="button" role="option" aria-selected="${on}" data-nw-opt="${dim}" data-nw-val="${escapeHTML(o.key)}">` +
        `<span class="nw-opt-check" aria-hidden="true">${on ? '✓' : ''}</span>` +
        `<span class="nw-opt-label">${escapeHTML(o.label)}</span>` +
        (o.count != null ? `<span class="nw-opt-count">${o.count}</span>` : '') +
      '</button>';
    }).join('');
  }
  function nwRenderBar() {
    const tabs = nwTabOptions();
    if (NW.state.tab !== '全部' && !tabs.some((t) => t.key === NW.state.tab)) NW.state.tab = '全部';
    const srcs = nwSourceOptions();
    if (NW.state.source !== 'all' && !srcs.some((o) => o.key === NW.state.source)) NW.state.source = 'all';
    const fields = $('#newsBarFields');
    if (fields) {
      const dims = [['tab', '分类'], ['source', '来源'], ['date', '时间']];
      fields.innerHTML = dims.map(([dim, label]) => {
        const scroll = dim === 'source' ? ' nw-menu--scroll' : '';
        return `<div class="nw-field" data-nw-field="${dim}">` +
          `<span class="nw-field-label">${label}</span>` +
          `<button class="nw-field-btn" type="button" data-nw-menu="${dim}" aria-haspopup="listbox" aria-expanded="false" aria-controls="nwMenu-${dim}">` +
            `<span class="nw-field-val">${escapeHTML(nwCurrentLabel(dim))}</span>` +
          '</button>' +
          `<div class="nw-menu${scroll}" id="nwMenu-${dim}" role="listbox" aria-label="按${label}筛选" hidden><div class="nw-menu-list">${nwMenuOptionsHTML(dim)}</div></div>` +
        '</div>';
      }).join('') +
      `<label class="nw-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="M16 16l4.5 4.5"></path></svg>` +
        `<input id="newsKeyword" type="search" placeholder="搜索标题、摘要或来源…" autocomplete="off" aria-label="搜索动态" value="${escapeHTML(NW.state.kw || '')}"></label>` +
      `<span class="nw-result" id="newsCountTotal">共 ${nwFiltered().length} 条</span>`;
    }
    const mob = $('#newsCountM'); if (mob) mob.textContent = '共 ' + nwFiltered().length + ' 条';
    const sortBtn = $('#newsSortBtn');
    if (sortBtn) sortBtn.innerHTML = escapeHTML(nwCurrentLabel('sort'));
    const sortMenu = $('#nwSortMenu'); if (sortMenu) sortMenu.innerHTML = nwMenuOptionsHTML('sort');
    const srow = $('#newsSearchRow');
    if (srow) srow.classList.toggle('is-open', !!NW.searchOpen);
    NW.menu = '';
    nwRenderSheetBody();
  }
  function nwUpdateCounts() {
    const n = nwFiltered().length;
    const total = $('#newsCountTotal'); if (total) total.textContent = '共 ' + n + ' 条';
    const mob = $('#newsCountM'); if (mob) mob.textContent = '共 ' + n + ' 条';
  }
  function nwCloseMenus() {
    NW.menu = '';
    $$('#newsBar .nw-menu, #nwSortMenu').forEach((m) => { m.hidden = true; });
    $$('#newsBar [data-nw-menu], #newsSortBtn').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    $$('#newsBar .nw-field.is-open, .nw-sort-wrap.is-open').forEach((el) => el.classList.remove('is-open'));
  }
  function nwToggleMenu(dim, btn) {
    if (NW.menu === dim) { nwCloseMenus(); return; }
    nwCloseMenus();
    const panel = dim === 'sort' ? $('#nwSortMenu') : $('#nwMenu-' + dim);
    if (!panel || !btn) return;
    NW.menu = dim;
    panel.hidden = false;
    const wrap = btn.closest('.nw-field') || btn.closest('.nw-sort-wrap');
    if (wrap) wrap.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    const act = panel.querySelector('.nw-opt.is-active');
    if (act && act.scrollIntoView) { try { act.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ } }
  }
  function nwToggleMobileSearch() {
    NW.searchOpen = !NW.searchOpen;
    const row = $('#newsSearchRow');
    if (row) row.classList.toggle('is-open', NW.searchOpen);
    const inp = $('#newsSearchM');
    if (NW.searchOpen && inp) { inp.value = NW.state.kw || ''; window.setTimeout(() => { try { inp.focus(); } catch (e) { /* ignore */ } }, 30); }
  }
  function nwResetFilters() {
    NW.state.tab = '全部'; NW.state.source = 'all'; NW.state.date = 'all'; NW.state.kw = ''; NW.state.sort = 'desc'; NW.state.shown = 0;
    nwCloseMenus();
    nwRenderAll();
  }
  function nwRenderSheetBody() {
    const body = $('#newsSheetBody');
    if (!body || !NW.sheetDraft) return;
    const d = NW.sheetDraft;
    const tabs = nwTabOptions(), srcs = nwSourceOptions();
    body.innerHTML =
      '<section class="nw-sheet-sec"><h4 class="nw-sheet-label">分类</h4><div class="nw-sheet-chips" id="newsSheetTabs" role="group" aria-label="按分类筛选">' +
        tabs.map((o) => `<button class="nw-sheet-chip${d.tab === o.key ? ' is-active' : ''}" type="button" data-nw-draft="tab" data-nw-val="${escapeHTML(o.key)}" aria-pressed="${d.tab === o.key}">${escapeHTML(o.label)}<i>${o.count}</i></button>`).join('') +
      '</div></section>' +
      '<section class="nw-sheet-sec"><h4 class="nw-sheet-label">时间</h4><div class="nw-sheet-chips" id="newsSheetDates" role="group" aria-label="按时间筛选">' +
        NW_TIME_OPTIONS.map((o) => `<button class="nw-sheet-chip${d.date === o.key ? ' is-active' : ''}" type="button" data-nw-draft="date" data-nw-val="${escapeHTML(o.key)}" aria-pressed="${d.date === o.key}">${escapeHTML(o.label)}</button>`).join('') +
      '</div></section>' +
      '<section class="nw-sheet-sec"><label class="nw-sheet-label" for="newsSheetSource">来源</label><div class="nw-sheet-select">' +
        '<select id="newsSheetSource" data-nw-draft-select="source">' + srcs.map((o) => `<option value="${escapeHTML(o.key)}"${d.source === o.key ? ' selected' : ''}>${escapeHTML(o.label)}（${o.count}）</option>`).join('') + '</select>' +
      '</div></section>';
    nwUpdateSheetApply();
  }
  function nwDraftCount() {
    const d = NW.sheetDraft || { tab: '全部', source: 'all', date: 'all' };
    const now = Date.now(); const days = d.date === 'all' ? 0 : (Number(d.date) || 0); const cutoff = days ? now - days * 86400000 : 0;
    return NW.items.filter((it) => nwTabMatch(it, d.tab) && (d.source === 'all' || it.sourceId === d.source) && (!cutoff || it.publishedMs >= cutoff)).length;
  }
  function nwUpdateSheetApply() {
    const btn = $('#newsSheetApply'); if (btn) btn.textContent = '查看 ' + nwDraftCount() + ' 条';
  }
  function nwOpenSheet() {
    if (window.innerWidth > 960) return;
    const sheet = $('#newsSheet'); if (!sheet) return;
    NW.sheetDraft = { tab: NW.state.tab, source: NW.state.source, date: NW.state.date };
    nwCloseMenus();
    nwRenderSheetBody();
    if (sheet.parentNode !== document.body) document.body.appendChild(sheet);
    sheet.classList.add('is-open'); sheet.setAttribute('aria-hidden', 'false');
    NW.sheetOpen = true;
    document.body.classList.add('nw-locked');
    const btn = $('#newsFilterBtn'); if (btn) btn.setAttribute('aria-expanded', 'true');
    const closeBtn = sheet.querySelector('.nw-sheet-close'); if (closeBtn) { try { closeBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  function nwCloseSheet() {
    const sheet = document.getElementById('newsSheet');
    if (!sheet || !sheet.classList.contains('is-open')) return;
    sheet.classList.remove('is-open'); sheet.setAttribute('aria-hidden', 'true');
    NW.sheetOpen = false;
    document.body.classList.remove('nw-locked');
    const btn = $('#newsFilterBtn'); if (btn) { btn.setAttribute('aria-expanded', 'false'); try { btn.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  function nwApplySheet() {
    const d = NW.sheetDraft || { tab: '全部', source: 'all', date: 'all' };
    NW.state.tab = d.tab; NW.state.source = d.source; NW.state.date = d.date; NW.state.shown = 0;
    nwCloseSheet();
    nwRenderAll();
  }

  // ---------- 动态流（重要官宣最多 1 条 + 按日期分组的紧凑单列列表） ----------
  function nwThumbHTML(it, cls) {
    if (!it.cover) return '';
    return `<span class="${cls}"><img src="${escapeHTML(it.cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>`;
  }
  function nwRowHTML(it) {
    const when = it.origin === 'live' ? nwShortTime(it.publishedMs) : (it.legacyDate || '');
    return `<article class="nw-row${it.cover ? ' has-thumb' : ''}" data-nw-detail="${escapeHTML(it.id)}" tabindex="0" role="button" aria-label="查看详情：${escapeHTML(it.title)}">
      <div class="nw-row-body">
        <div class="nw-row-meta"><span class="nw-tag">${escapeHTML(it.category)}</span><span class="nw-row-time">${escapeHTML(when)}</span><span class="nw-row-src">${escapeHTML(it.sourceName)}</span></div>
        <h3 class="nw-row-title">${escapeHTML(it.title)}</h3>
      </div>
      ${nwThumbHTML(it, 'nw-thumb')}
    </article>`;
  }
  function nwFeatureHTML(it) {
    const when = it.origin === 'live' ? nwMonthDayTime(it.publishedMs) : (it.legacyDate || '');
    const summary = nwDetailSummary(it);
    return `<article class="nw-feature${it.cover ? '' : ' is-text'}" data-nw-detail="${escapeHTML(it.id)}" tabindex="0" role="button" aria-label="查看详情：${escapeHTML(it.title)}">
      ${it.cover ? `<div class="nw-feature-media"><img src="${escapeHTML(it.cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>` : ''}
      <div class="nw-feature-body">
        <div class="nw-feature-kicker"><span class="nw-kicker">重要动态</span><span class="nw-tag">${escapeHTML(it.category)}</span></div>
        <h3 class="nw-feature-title">${escapeHTML(it.title)}</h3>
        ${summary ? `<p class="nw-feature-sum">${escapeHTML(summary)}</p>` : ''}
        <div class="nw-row-meta"><span class="nw-row-src">${escapeHTML(it.sourceName)}</span><span class="nw-row-time">${escapeHTML(when)}</span></div>
      </div>
    </article>`;
  }
  function nwRenderFeed() {
    const grid = $('#newsPageGrid');
    if (!grid) return;
    const list = nwFiltered();
    const size = NW.PAGE();
    const shown = NW.state.shown || size;
    if (!list.length) {
      grid.innerHTML = `<div class="nw-empty"><b>没有符合条件的动态</b><span>试试切换分类、放宽时间范围，或清空关键词。</span><button class="nw-btn" type="button" data-nw-reset>重置筛选</button></div>`;
      return;
    }
    const slice = list.slice(0, shown);
    let feature = null;
    if (nwIsDefaultView()) {
      const threshold = NC.IMPORTANT_THRESHOLD || 24;
      const cands = list.filter((it) => it.origin === 'live' && it.importance >= threshold);
      if (cands.length) {
        cands.sort((a, b) => (b.importance - a.importance) || (b.publishedMs - a.publishedMs));
        feature = cands[0];
      }
    }
    const rest = feature ? slice.filter((it) => it.id !== feature.id) : slice;
    let html = feature ? nwFeatureHTML(feature) : '';
    let curKey = '';
    rest.forEach((it) => {
      const key = it.origin === 'live' ? nwDayKey(it.publishedMs) : 'legacy';
      if (key !== curKey) {
        html += `<h3 class="nw-day">${escapeHTML(it.origin === 'live' ? nwDayLabel(key) : '更早')}</h3>`;
        curKey = key;
      }
      html += nwRowHTML(it);
    });
    if (list.length > shown) {
      html += `<div class="nw-more-wrap"><button class="nw-more" type="button" data-nw-more>加载更多（还有 ${list.length - shown} 条）</button></div>`;
    }
    grid.innerHTML = html;
  }
  function nwRenderNote() {
    const note = $('#newsPageNote');
    if (note) note.innerHTML = '动态由编辑整理与审核后发布，同事件多来源已合并为一条并在详情保留全部来源链接；如发现内容有误，欢迎到 <a href="letters.html">留言墙</a> 告诉我们。 · <a href="feed.xml" target="_blank" rel="noopener">订阅更新（Atom / RSS）</a>';
  }
  function nwRenderAll() {
    nwRenderStatus();
    nwRenderBar();
    nwRenderFeed();
    nwRenderNote();
  }

  // ---------- 详情弹窗（电脑弹窗 / 手机底部详情面板）：完整摘要、北京时间与韩国时间、全部来源、原文、分享 ----------
  function nwDetailHTML(it) {
    const refs = it.refs || [];
    const sources = [];
    const seen = new Set();
    const push = (name, url, title, primary) => {
      const key = url || ('name:' + name);
      if (seen.has(key)) return;
      seen.add(key);
      sources.push({ name: name || '公开来源', url: url || '', title: title || '', primary: !!primary });
    };
    if (it.url) push(it.sourceName, it.url, it.originalTitle, true);
    else push(it.sourceName, '', it.originalTitle, true);
    refs.forEach((r) => push(r.name, r.url, r.title, false));
    const summary = nwDetailSummary(it);
    const eventMs = it.eventAt ? Date.parse(it.eventAt) : 0;
    const eventTime = eventMs
      ? `<span><b>事件时间</b>${nwDateTimeStr(eventMs, NW_TZ.cn)} 北京时间（${nwDateTimeStr(eventMs, NW_TZ.kr)} 韩国时间）</span>`
      : '';
    const times = it.origin === 'live'
      ? `<div class="nw-detail-times"><span><b>发布时间</b>${nwDateTimeStr(it.publishedMs, NW_TZ.cn)}</span><span><b>韩国时间</b>${nwDateTimeStr(it.publishedMs, NW_TZ.kr)}</span>${eventTime}</div>`
      : `<div class="nw-detail-times"><span><b>发布日期</b>${escapeHTML(it.legacyDate || '')}</span>${eventTime || '<span class="nw-detail-note">历史资料仅记录日期</span>'}</div>`;
    return `<div class="nw-detail-kicker"><span class="nw-tag">${escapeHTML(it.category)}</span><span class="nw-verify nw-verify--${escapeHTML(it.verify)}">${escapeHTML(NW.VERIFY[it.verify] || it.verify)}</span>${it.featured ? '<span class="nw-pin">置顶</span>' : ''}</div>
      <h3 class="nw-detail-title">${escapeHTML(it.title)}</h3>
      ${times}
      <div class="nw-detail-sec"><h4>摘要</h4>${summary ? `<p>${escapeHTML(summary)}</p>` : '<p class="nw-detail-empty">该条动态暂无更多摘要，请查看原文。</p>'}</div>
      ${it.originalTitle && it.originalTitle !== it.title ? `<div class="nw-detail-sec"><h4>原文标题</h4><p class="nw-detail-orig">${escapeHTML(it.originalTitle)}</p></div>` : ''}
      <div class="nw-detail-sec"><h4>全部来源（${sources.length}）</h4><ul class="nw-detail-sources">${sources.map((s) => `<li><div class="nw-detail-src-main"><span class="nw-detail-srcname">${escapeHTML(s.name)}${s.primary ? '<em>主来源</em>' : ''}</span>${s.title ? `<small>${escapeHTML(s.title)}</small>` : ''}</div>${s.url ? `<a href="${escapeHTML(s.url)}" target="_blank" rel="noopener noreferrer">查看原文</a>` : ''}</li>`).join('')}</ul></div>
      <div class="nw-detail-actions">${it.url ? `<a class="nw-btn nw-btn--primary" href="${escapeHTML(it.url)}" target="_blank" rel="noopener noreferrer">查看原文</a>` : ''}<button class="nw-btn" type="button" data-nw-share="${escapeHTML(it.id)}">分享</button></div>
      <p class="nw-detail-foot">动态由编辑整理与审核后发布；如发现内容有误，欢迎到 <a href="letters.html">留言墙</a> 告诉我们。</p>`;
  }
  function nwOpenDetail(id) {
    const key = String(id || '');
    const it = NW.items.find((x) => x.id === key || (x.mergedIds || []).indexOf(key) !== -1);
    const box = $('#newsDetail'), body = $('#newsDetailBody');
    if (!it || !box || !body) return false;
    NW.detailId = it.id;
    NW.detailScroll = window.scrollY || window.pageYOffset || 0;
    body.innerHTML = nwDetailHTML(it);
    box.classList.add('is-open');
    box.setAttribute('aria-hidden', 'false');
    document.body.classList.add('nw-locked');
    const closeBtn = box.querySelector('.nw-detail-close');
    if (closeBtn) { try { closeBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    return true;
  }
  function nwCloseDetail() {
    const box = $('#newsDetail');
    if (!box || !box.classList.contains('is-open')) return;
    box.classList.remove('is-open');
    box.setAttribute('aria-hidden', 'true');
    NW.detailId = '';
    if (!NW.sheetOpen) document.body.classList.remove('nw-locked');
    window.scrollTo(0, NW.detailScroll || 0); // 关闭后保持原浏览位置
  }
  // Soft-navigation cleanup: clear the old page's news overlays/state without scrollTo/focus.
  function nwCloseForNav() {
    const box = document.getElementById('newsDetail');
    if (box) { box.classList.remove('is-open'); box.setAttribute('aria-hidden', 'true'); }
    NW.detailId = '';
    NW.detailScroll = 0;
    NW.sheetOpen = false;
    const sheet = document.getElementById('newsSheet');
    if (sheet) { sheet.classList.remove('is-open'); sheet.setAttribute('aria-hidden', 'true'); }
    $$('body > #newsSheet').forEach((el) => el.remove());
    const btn = document.getElementById('newsFilterBtn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nw-locked');
  }

  function nwFocus(id) {
    if (!id) return false;
    if (NW.items.some((it) => it.id === id || (it.mergedIds || []).indexOf(id) !== -1)) return nwOpenDetail(id);
    return false;
  }
  function nwHandleHash() {
    const m = /^#nw-(.+)$/.exec(location.hash || '');
    if (m) nwFocus(decodeURIComponent(m[1]));
  }
  function nwCopyFallback(text, done) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      done(ok);
    } catch (err) { toast('复制失败，请手动复制地址栏链接'); }
  }
  function nwShare(id) {
    const it = NW.items.find((x) => x.id === id);
    if (!it) return;
    let url = '';
    try {
      const hasSharePage = !!(window.JISOO_SHARE_PAGES && window.JISOO_SHARE_PAGES[id]);
      url = new URL(hasSharePage ? 'share/' + encodeURIComponent(id) + '.html' : 'news.html#nw-' + encodeURIComponent(id), location.href).href;
    } catch (err) { url = location.href; }
    const data = { title: it.title, text: `${it.title} · JISOO ARCHIVE`, url };
    const nativeShare = typeof navigator.share === 'function' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (nativeShare) {
      navigator.share(data).then(() => {}).catch(() => { /* 用户取消分享 */ });
      return;
    }
    const done = (ok) => toast(ok ? '链接已复制，快去分享吧' : '复制失败，请手动复制地址栏链接');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => done(true)).catch(() => nwCopyFallback(url, done));
    } else {
      nwCopyFallback(url, done);
    }
  }
  function openLiveNews(id) {
    if (currentPageKey() === 'news') { nwFocus(id); return; }
    navigateTo('news.html#nw-' + encodeURIComponent(id), () => window.setTimeout(() => nwFocus(id), 120));
  }

  function nwBindGlobal() {
    if (nwGlobal.bound) return;
    nwGlobal.bound = true;
    document.addEventListener('click', (e) => {
      const t = e.target;
      if (!t || !t.closest) return;
      const menuBtn = t.closest('[data-nw-menu]');
      if (menuBtn) { nwToggleMenu(menuBtn.getAttribute('data-nw-menu'), menuBtn); return; }
      const opt = t.closest('[data-nw-opt]');
      if (opt) {
        const dim = opt.getAttribute('data-nw-opt'), val = opt.getAttribute('data-nw-val');
        nwCloseMenus();
        if (dim === 'sort') NW.state.sort = val; else NW.state[dim] = val;
        NW.state.shown = 0;
        if (dim === 'tab' || dim === 'source' || dim === 'date') NW.sheetDraft = { tab: NW.state.tab, source: NW.state.source, date: NW.state.date };
        nwRenderAll();
        return;
      }
      const share = t.closest('[data-nw-share]');
      if (share) { nwShare(share.getAttribute('data-nw-share')); return; }
      if (t.closest('[data-nw-refresh]')) { refreshLiveNews({ manual: true }); return; }
      if (t.closest('[data-nw-notice-ok]')) { nwHideNotice(); return; }
      if (t.closest('[data-nw-apply-update]')) { nwApplyPendingUpdate(); return; }
      if (t.closest('[data-nw-more]')) { NW.state.shown = (NW.state.shown || NW.PAGE()) + NW.PAGE(); nwRenderFeed(); return; }
      if (t.closest('[data-nw-reset]')) { nwResetFilters(); return; }
      if (t.closest('#newsFilterBtn')) { nwOpenSheet(); return; }
      if (t.closest('[data-nw-sheet-close]')) { nwCloseSheet(); return; }
      if (t.closest('#newsSheetReset')) { NW.sheetDraft = { tab: '全部', source: 'all', date: 'all' }; nwRenderSheetBody(); return; }
      if (t.closest('#newsSheetApply')) { nwApplySheet(); return; }
      const chip = t.closest('[data-nw-draft]');
      if (chip) { const d = chip.getAttribute('data-nw-draft'); if (NW.sheetDraft) NW.sheetDraft[d] = chip.getAttribute('data-nw-val'); nwRenderSheetBody(); return; }
      if (t.closest('#newsSearchBtn')) { nwToggleMobileSearch(); return; }
      if (t.closest('[data-nw-detail-close]')) { nwCloseDetail(); return; }
      const open = t.closest('[data-nw-detail]');
      if (open) { nwOpenDetail(open.getAttribute('data-nw-detail')); return; }
      if (NW.menu && !t.closest('#newsBar')) nwCloseMenus();
    });
    document.addEventListener('change', (e) => {
      const sel = e.target;
      if (sel && sel.id === 'newsSheetSource' && NW.sheetDraft) { NW.sheetDraft.source = sel.value; nwUpdateSheetApply(); }
    });
    document.addEventListener('input', (e) => {
      const el = e.target;
      if (!el || (el.id !== 'newsKeyword' && el.id !== 'newsSearchM')) return;
      const v = el.value;
      const other = el.id === 'newsKeyword' ? $('#newsSearchM') : $('#newsKeyword');
      if (other && other.value !== v) other.value = v;
      window.clearTimeout(nwGlobal.kwTimer);
      nwGlobal.kwTimer = window.setTimeout(() => { NW.state.kw = v; NW.state.shown = 0; nwRenderFeed(); nwUpdateCounts(); nwRenderSheetBody(); }, 140);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (NW.detailId) { nwCloseDetail(); return; }
        if (NW.sheetOpen) { nwCloseSheet(); return; }
        if (NW.menu) { nwCloseMenus(); return; }
      }
      if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.closest) {
        const card = e.target.closest('[data-nw-detail]');
        if (card && e.target === card) { e.preventDefault(); nwOpenDetail(card.getAttribute('data-nw-detail')); }
      }
      if (NW.menu && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        const panel = NW.menu === 'sort' ? $('#nwSortMenu') : $('#nwMenu-' + NW.menu);
        if (!panel || !panel.contains(document.activeElement)) return;
        const items = $$('.nw-opt', panel);
        const i = items.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
    });
    // 外链封面加载失败：隐藏缩略图，不留空白 / 破图占位
    document.addEventListener('error', (e) => {
      const img = e.target;
      if (!img || img.tagName !== 'IMG') return;
      const box = img.closest && img.closest('.hn-item-thumb, .hn-lead-media, .nw-thumb, .nw-feature-media');
      if (box) box.classList.add('is-broken');
    }, true);
  }

  function renderNewsPage() {
    const grid = $('#newsPageGrid');
    if (!grid) return;
    nwBindGlobal();
    if (!NW.ready) {
      nwRenderStatus();
      grid.innerHTML = Array.from({ length: 5 }, () => '<div class="nw-skel" aria-hidden="true"><i></i><i></i></div>').join('')
        + '<div class="nw-loading-line" role="status"><span class="nw-spin" aria-hidden="true">✿</span>正在读取最新动态…</div>';
      loadLiveNews().then(() => {
        if (!$('#newsPageGrid')) return;
        nwRenderAll();
        nwHandleHash();
        document.documentElement.classList.add('page-ready');
      });
      return;
    }
    nwRenderAll();
    nwHandleHash();
    document.documentElement.classList.add('page-ready');
  }

  // data.js 历史动态先作为兜底数据进入统一模型，采集结果到达后再合并去重
  NW.archive = nwSort((DATA.news || []).map(nwNormLegacy));
  NW.items = nwMerge([], NW.archive);
  // 只读调试摘要（供本地 QA 与排查数据源使用，不暴露任何密钥或写入能力）
  window.JISOO_NEWS_DEBUG = () => ({
    mode: NW.mode, ready: NW.ready, live: NW.live.length, rawCount: NW.rawCount, archive: NW.archive.length, items: NW.items.length,
    mergedArchiveIds: NW.archive.filter((a) => !NW.items.includes(a)).map((a) => a.id),
    lastCheckedAt: NW.meta.lastCheckedAt, lastPublishedAt: NW.meta.lastPublishedAt, lastReviewedAt: NW.meta.lastReviewedAt, lastContentAt: NW.meta.lastContentAt,
    lastFetchAt: NW.lastFetchAt, lastNewCount: NW.lastNewCount, pendingCount: NW.pendingCount, refreshTimer: !!NW.refreshTimer, timerCreates: NW.timerCreates || 0, checking: NW.checking, error: NW.error || '',
    sources: NW.sources.map((s) => ({ id: s.id, enabled: s.enabled, tier: s.tier, lastCheckedAt: s.lastCheckedAt, failureCount: s.failureCount, lastError: s.lastError }))
  });
  // 供本地 QA 与手动调试使用（等同于点击「刷新」按钮）
  window.JISOO_NEWS_REFRESH = (manual) => refreshLiveNews({ manual: manual !== false });
  window.JISOO_NEWS_OPEN = (id) => nwOpenDetail(id);
  window.JISOO_NEWS_HOME = () => nwHomeList().map((it) => ({ id: it.id, title: it.title, category: it.category, source: it.sourceName, importance: it.importance, featured: it.featured }));

  /* ---------------------------------------------------------
     Boot
     --------------------------------------------------------- */
  const DARK_TOP_PAGES = ['music', 'awards', 'timeline', 'gallery'];

  function mountPage() {
    const key = currentPageKey();
    document.body.classList.toggle('theme-dark-top', DARK_TOP_PAGES.includes(key));
    // z112 / z115：荣誉 / 画报 / 音乐 / 年表深色页主导航禁用悬停滑块，仅保留轻微文字提亮
    document.body.classList.toggle('nav-plain-hover', ['awards', 'gallery', 'music', 'timeline'].includes(key));
    // The full site footer (brand + link directory + disclaimer) lives on the home page only.
    const footerEl = $('.site-footer');
    if (footerEl) footerEl.hidden = key !== 'home';
    // Home hero parallax targets (null on sub-pages so the scroll handler stays idle)
    homeFx.frame = key === 'home' ? $('#home .hero-frame') : null;
    homeFx.wm = key === 'home' ? $('#home .hero-watermark') : null;
    if (homeFx.frame) { homeFx.frame.style.removeProperty('--py'); }
    if (homeFx.wm) { homeFx.wm.style.removeProperty('--py'); }
    if (key !== 'gallery') updateGalleryFloat(1, 1, 0);
    setActiveNav(key);
    renderMusic();
    renderDramas();
    renderGallery();
    renderMagazine();
    renderFeaturedNews();
    renderNews();
    renderOfficialStrip();
    renderFooterLinks();
    renderTimeline();
    if (key === 'timeline') {
      let saved = 'simple';
      try { saved = localStorage.getItem('jisoo_timeline_view') || 'simple'; } catch (err) { saved = 'simple'; }
      setTimelineView(saved, false);
    }
    if (key === 'letters') initGuestbook();
    renderNow();
    renderHomeNews();
    renderNewsPage();
    eggUpdateUI();
    // 年表页（详细视图）也使用统一动态模型：首次进入时拉取一次采集动态
    if (!NW.ready && !NW.loading && $('#newsGrid')) loadLiveNews().catch(() => {});
    renderMusicStats();
    renderMvTrack();
    renderSeasonTag();
    syncAwardStats();
    // Background music: the floating mini controller lives on every page now.
    document.body.classList.toggle('on-gallery', key === 'gallery');
    bgmMaybeStart();
    observeReveals();
    observeCountUps();
    updateCountdowns();
    // 首屏内容就绪标记：动态页等数据到达后再显示翻页条 / 底部说明，避免异步内容把下方元素顶下去（CLS）
    document.documentElement.classList.toggle('page-ready', !($('#newsPageGrid') && !NW.ready));
    initHeroMinis(key);
  }

  /* ---------------------------------------------------------
     Home hero: 两张小画框轮播（每 3–5 分钟换一组，中间大图不变）
     --------------------------------------------------------- */
  const HERO_MINI_POOL = [
    { img: 'assets/img/hero-ins-mini1.webp', cap: 'CARTIER', alt: 'Jisoo 身着 Cartier 白色礼服的写真' },
    { img: 'assets/img/hero-ins-mini2.webp', cap: 'DEC. 2026', alt: 'Jisoo 身着 Dior 黑色珍珠装饰外套的冬日写真' },
    { img: 'assets/img/p07.webp', cap: 'CARTIER NIGHT', alt: 'Cartier 之夜' },
    { img: 'assets/img/p01.webp', cap: 'COFFEE BREAK', alt: '舞台之后 · 一杯咖啡' },
    { img: 'assets/img/p04.webp', cap: 'GOLDEN', alt: 'Golden · 香槟金礼服' },
    { img: 'assets/img/p10.webp', cap: 'WHITE FEATHER', alt: '白色羽衣' },
    { img: 'assets/img/p13.webp', cap: 'ROSE', alt: '粉色褶皱' },
    { img: 'assets/img/p14.webp', cap: 'VOGUE', alt: '灰调针织与蓝宝石' },
    { img: 'assets/img/p16.webp', cap: 'SIDE PROFILE', alt: '黑发侧颜' },
    { img: 'assets/img/p19.webp', cap: 'COLD BEANIE', alt: '黑色冷帽' },
    { img: 'assets/img/p21.webp', cap: 'DESSERT', alt: '一个人的甜点时间' },
    { img: 'assets/img/p23.webp', cap: 'CARTIER SELFIE', alt: 'Cartier 之夜 · 自拍' }
  ];
  let heroMiniTimer = 0;
  let heroMiniPtr = 0;
  const heroMiniDelay = () => 180000 + Math.floor(Math.random() * 120001); // 3–5 分钟随机
  function heroMiniApply(figs, a, b) {
    [[figs[0], a], [figs[1], b]].forEach(([fig, item]) => {
      if (!fig || !item) return;
      const img = fig.querySelector('img');
      const cap = fig.querySelector('figcaption');
      if (img) { img.src = item.img; img.alt = item.alt; }
      if (cap) cap.textContent = item.cap;
    });
  }
  function heroMiniSwap(force) {
    const figs = $$('.hero-mini');
    if (figs.length < 2) return;
    if (!force && (document.hidden || figs.some((f) => f.matches(':hover')))) {
      heroMiniTimer = window.setTimeout(() => heroMiniSwap(false), 20000);
      return;
    }
    const pool = HERO_MINI_POOL;
    const n = pool.length;
    heroMiniPtr = (heroMiniPtr + 2) % n;
    const a = pool[heroMiniPtr], b = pool[(heroMiniPtr + 1) % n];
    [a, b].forEach((it) => { const im = new Image(); im.src = it.img; });
    figs.forEach((f) => f.classList.add('is-swapping'));
    window.setTimeout(() => {
      const cur = $$('.hero-mini');
      if (cur.length < 2) return;
      heroMiniApply(cur, a, b);
      cur.forEach((f) => f.classList.remove('is-swapping'));
    }, 380);
    if (!force) heroMiniTimer = window.setTimeout(() => heroMiniSwap(false), heroMiniDelay());
  }
  function initHeroMinis(key) {
    window.clearTimeout(heroMiniTimer);
    heroMiniTimer = 0;
    if (key !== 'home') return;
    const figs = $$('.hero-mini');
    if (figs.length < 2) return;
    heroMiniPtr = 0;

    heroMiniTimer = window.setTimeout(() => heroMiniSwap(false), heroMiniDelay());
  }
  window.JISOO_HERO_DEBUG = () => ({ pool: HERO_MINI_POOL.length, ptr: heroMiniPtr, timer: !!heroMiniTimer });
  window.JISOO_HERO_NEXT = () => heroMiniSwap(true);

  /* ---------------------------------------------------------
     Home extras: seasonal pill, latest news, music stats, award stats
     --------------------------------------------------------- */
  function renderSeasonTag() {
    const now = Date.now();
    const p = kstParts(now);
    const md = `${pad2(p.m)}-${pad2(p.d)}`;
    const tags = Array.isArray(DATA.seasonTags) ? DATA.seasonTags : [];
    let active = null;
    for (let i = 0; i < tags.length; i++) {
      const tag = tags[i];
      if (!tag || !tag.label || !tag.from || !tag.to) continue;
      const inRange = tag.from <= tag.to ? (md >= tag.from && md <= tag.to) : (md >= tag.from || md <= tag.to);
      if (inRange) { active = tag; break; }
    }
    const label = active ? active.label : (DATA.defaultSeasonTag || '✿ JISOO ARCHIVE');
    $$('[data-season-pill]').forEach((el) => { if (el.textContent !== label) el.textContent = label; });
  }

  function renderHomeNews() {
    const box = $('#homeNewsGrid');
    if (!box) return;
    if (!document.getElementById('flowerCorner')) {
      const corner = document.createElement('aside');
      corner.id = 'flowerCorner';
      corner.innerHTML = `<img loading="lazy" alt="" width="52" height="52" src="assets/img/little-world/shumon/official_character_png/SH-land-finalsh-P-001.png">
        <div><small>互动角落</small><strong>小灰尘 · 花路跳跳</strong></div>
        <button type="button" aria-haspopup="dialog">玩一局</button>`;
      box.parentElement.append(corner);
      const play = corner.querySelector('button');
      play.onclick = async () => {
        if (play.dataset.loading) return;
        play.dataset.loading = '1';
        try {
          const game = await import('./flower-run.js?v=20261231z105');
          if (play.isConnected) game.openRun(play);
        } catch (error) {
          console.error(error);
          play.textContent = '重新加载';
        } finally { delete play.dataset.loading; }
      };
    }
    const list = nwHomeList();
    if (!list.length) { box.innerHTML = ''; return; }
    const lead = list[0];
    const rest = list.slice(1);
    const leadMedia = lead.cover
      ? `<div class="hn-lead-media"><img src="${escapeHTML(lead.cover)}" alt="${escapeHTML(lead.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>`
      : '';
    const leadMeta = [lead.sourceName, lead.origin === 'live' ? nwMonthDayTime(lead.publishedMs) : lead.legacyDate].filter(Boolean).join(' · ');
    const leadHTML = `<article class="hn-lead${lead.cover ? '' : ' is-text'}" data-nw-detail="${escapeHTML(lead.id)}" tabindex="0" role="button" aria-label="查看详情：${escapeHTML(lead.title)}">
      ${leadMedia}
      <div class="hn-lead-body">
        <div class="hn-flags"><span class="hn-kicker">重要动态</span><span class="hn-tag">${escapeHTML(lead.category)}</span></div>
        <h3 class="hn-lead-title">${escapeHTML(lead.title)}</h3>
        <div class="hn-meta">${escapeHTML(leadMeta)}</div>
      </div>
    </article>`;
    const sideHTML = rest.map((it) => {
      const when = it.origin === 'live' ? nwShortTime(it.publishedMs) : (it.legacyDate || '');
      return `<article class="hn-item" data-nw-detail="${escapeHTML(it.id)}" tabindex="0" role="button" aria-label="查看详情：${escapeHTML(it.title)}">
        <div class="hn-item-body">
          <h4 class="hn-item-title">${escapeHTML(it.title)}</h4>
          <div class="hn-meta"><span class="hn-tag">${escapeHTML(it.category)}</span><span class="hn-src">${escapeHTML(it.sourceName)}</span>${when ? `<span class="hn-meta-time">${escapeHTML(when)}</span>` : ''}</div>
        </div>
        ${it.cover ? `<span class="hn-item-thumb"><img src="${escapeHTML(it.cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>` : ''}
      </article>`;
    }).join('');
    box.innerHTML = leadHTML + (rest.length ? `<div class="hn-side">${sideHTML}</div>` : '');
    nwBindGlobal();
    if (!NW.ready && !NW.loading) loadLiveNews().then(() => { if ($('#homeNewsGrid')) renderHomeNews(); });
  }

  // 音乐作品数量统计：全部由 data.js 实时计算，避免手写数字与内容脱节
  function musicStatsData() {
    const list = (DATA.music || []);
    const count = (re) => list.filter((m) => re.test(m.type || '')).length;
    const released = list.filter((m) => /已发行/.test(m.status || '')).length;
    const presale = list.filter((m) => /预售|即将/.test(m.status || '')).length;
    const tracks = list.reduce((n, m) => n + (m.tracks || []).filter((t) => t && t.name).length, 0);
    const extras = (DATA.extraTracks || []).length + (DATA.ost ? 1 : 0);
    return [
      { label: '正规专辑', value: count(/正规专辑/) },
      { label: '迷你专辑', value: count(/迷你专辑/) },
      { label: '单曲', value: count(/单曲/) },
      { label: '已发行', value: released },
      { label: '预售中', value: presale },
      { label: '收录曲', value: tracks, unit: '首' },
      { label: 'OST / 翻唱', value: extras, unit: '首' }
    ];
  }
  function renderMusicStats() {
    const box = $('#musicStats');
    if (!box) return;
    const stats = musicStatsData();
    box.innerHTML = stats.map((s) => `<div class="ms-item"><b>${s.value}<small>${s.unit || '张'}</small></b><span>${s.label}</span></div>`).join('')
      + '<p class="ms-note">以上数字由作品数据实时计算（含预售中的《blur》；OST 与翻唱单独计数）。</p>';
  }

  // 获奖页「一位总数 / 五台冠军歌曲」改为从一位列表实时统计，避免写死
  function syncAwardStats() {
    const items = $$('.award-show-list li');
    if (!items.length) return;
    let total = 0;
    let perfect = 0;
    items.forEach((li) => {
      const em = li.querySelector('em');
      const n = parseInt((em && em.textContent) || '', 10);
      if (isFinite(n)) total += n;
      if (/五台冠军/.test(li.textContent || '')) perfect += 1;
    });
    const stats = $$('.award-stat b[data-count]');
    if (stats[0] && total) stats[0].dataset.count = String(total);
    if (stats[1]) stats[1].dataset.count = String(perfect);
  }

  function boot() {
    initImageUpgrades();
    if (!DATA) return; // Leave the static homepage, early controls and retry link usable.
    document.addEventListener('pointerdown', () => { if (finalePlaying) stopFinaleAudio(); }, true);
    initLetter();
    initPlayer();
    initMvPlayer();
    initBgm();
    buildSearchIndex();
    initScrollUI();
    initBottomBounce();
    initEvents();
    mountPage();
    document.dispatchEvent(new Event('jisoo:ready'));
    nwStartAutoRefresh();
    window.addEventListener('hashchange', () => { if (currentPageKey() === 'news') nwHandleHash(); });
    refreshScrollUI();
    if (eventList().length) {
      // Use exact boundaries in foreground tabs, with the shared tick as a fallback.
      for (const time of [DAY_START, DAY_END]) {
        const delay = time - Date.now();
        if (delay > 0 && delay < 2147483647) window.setTimeout(updateCountdowns, delay);
      }
      const reconcile = () => { updateCountdowns(); renderSeasonTag(); };
      document.addEventListener('visibilitychange', reconcile);
      window.addEventListener('focus', reconcile);
      window.addEventListener('pageshow', event => {
        if (event.persisted && dayActive(Date.now())) {
          restoreDaySession();
          syncBgmUI();
          bgmMaybeStart();
          if ($('#nowGrid')) renderNow();
        }
        reconcile();
      });
      let lastKstDay = kstDateKey(Date.now());
      const tickCountdown = () => {
        updateCountdowns();
        // 跨过 KST 零点后自动重算节日标签（无需刷新页面）
        const day = kstDateKey(Date.now());
        if (day !== lastKstDay) { lastKstDay = day; renderSeasonTag(); }
        window.setTimeout(tickCountdown, 1000 - (Date.now() % 1000) + 12);
      };
      tickCountdown();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
