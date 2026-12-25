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
    { key: 'acting', file: 'acting.html', label: '影视' },
    { key: 'awards', file: 'awards.html', label: '荣誉' },
    { key: 'fashion', file: 'fashion.html', label: '时尚' },
    { key: 'gallery', file: 'gallery.html', label: '画报' },
    { key: 'news', file: 'news.html', label: '动态' },
    { key: 'timeline', file: 'timeline.html', label: '年表' },
    { key: 'letters', file: 'letters.html', label: '留言' }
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
    newsFilter: '全部',
    timelineView: 'simple',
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
  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove('is-show'), 2800);
  }

  /* ---------------------------------------------------------
     Body scroll lock
     --------------------------------------------------------- */
  function syncBodyLock() {
    const letterEl = $('#letterOverlay');
    const letterOpen = !!(letterEl && !letterEl.classList.contains('is-hidden'));
    const anyOpen = letterOpen || isOpen('#modal') || isOpen('#lightbox') || isOpen('#search') || isOpen('#mobileNav');
    document.body.classList.toggle('is-locked', anyOpen);
  }

  /* ---------------------------------------------------------
     Opening letter
     --------------------------------------------------------- */
  const letterOverlay = $('#letterOverlay');
  function closeLetter() {
    if (!letterOverlay) return;
    if (letterOverlay.contains(document.activeElement)) document.activeElement.blur();
    letterOverlay.classList.add('is-hidden');
    try { sessionStorage.setItem('jisoo_letter_seen', '1'); } catch (err) { /* ignore */ }
    syncBodyLock();
    window.setTimeout(() => { letterOverlay.setAttribute('aria-hidden', 'true'); }, 850);
  }
  function initLetter() {
    if (!letterOverlay) { syncBodyLock(); return; }
    let seen = false;
    try { seen = sessionStorage.getItem('jisoo_letter_seen') === '1'; } catch (err) { seen = false; }
    if (seen) {
      letterOverlay.classList.add('is-hidden');
      letterOverlay.setAttribute('aria-hidden', 'true');
    }
    syncBodyLock();
    $('#letterSkip').addEventListener('click', closeLetter);
    $('#letterOpen').addEventListener('click', closeLetter);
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

  function musicCoverHTML(item) {
    if (item.cover === 'blur') {
      return `<div class="music-cover">${blurArtHTML('', 'JISOO · 2027')}<span class="music-play" aria-hidden="true">▶</span></div>`;
    }
    return `<div class="music-cover">
      <img src="${escapeHTML(item.cover)}" alt="JISOO《${escapeHTML(item.title)}》专辑封面" loading="lazy" decoding="async">
      <span class="music-play" aria-hidden="true">▶</span>
    </div>`;
  }

  /* ---------------------------------------------------------
     Music section
     --------------------------------------------------------- */
  function renderMusic() {
    const grid = $('#musicGrid');
    const ostStrip = $('#ostStrip');
    const groupStrip = $('#groupStrip');
    if (!grid && !ostStrip && !groupStrip) return;
    const items = DATA.music.filter((item) => item.id !== 'blur');
    if (grid) grid.innerHTML = items.map((item, index) => `
      <button class="music-card reveal" type="button" style="--delay:${(index % 3) * 0.07}s" data-open-music="${escapeHTML(item.id)}" aria-label="查看《${escapeHTML(item.title)}》详情">
        ${musicCoverHTML(item)}
        <span class="music-info">
          <span class="music-type">${escapeHTML(item.type)} · ${escapeHTML(item.date)}</span>
          <span class="music-title">${escapeHTML(item.title)}</span>
          <span class="music-meta">${escapeHTML(item.status)} · ${item.tracks.length} 首曲目${item.tracks.some((t) => t.audio) ? ' · 可试听' : ''}</span>
          <span class="music-tags">${item.tags.map((tag) => `<span>${escapeHTML(tag)}</span>`).join('')}</span>
        </span>
      </button>
    `).join('');

    const ost = DATA.ost;
    if (ostStrip) ostStrip.innerHTML = `
      <img src="${escapeHTML(ost.cover)}" alt="《Sun Showers》单曲封面" loading="lazy" decoding="async">
      <div>
        <span class="micro-label">${escapeHTML(ost.type)} · ${escapeHTML(ost.date)}</span>
        <h3>${escapeHTML(ost.title)} <span>《愤怒的小鸟 3》主题曲</span></h3>
        <p>${escapeHTML(ost.desc)}</p>
      </div>
      <a class="btn btn--ghost-light btn--sm" href="${escapeHTML(ost.link)}" target="_blank" rel="noopener noreferrer">在 Apple Music 收听</a>
    `;

    const group = DATA.group;
    if (groupStrip) {
      groupStrip.innerHTML = group ? `
      <img src="${escapeHTML(group.cover)}" alt="BLACKPINK《${escapeHTML(group.title)}》专辑封面" loading="lazy" decoding="async">
      <div>
        <span class="micro-label">${escapeHTML(group.label)} · ${escapeHTML(group.date)}</span>
        <h3>${escapeHTML(group.title)} <span>BLACKPINK</span></h3>
        <p>${escapeHTML(group.desc)}</p>
      </div>
      <a class="btn btn--sm" href="${escapeHTML(group.link)}" target="_blank" rel="noopener noreferrer">Apple Music</a>
    ` : '';
    }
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
          <img src="${escapeHTML(drama.poster)}" alt="《${escapeHTML(drama.title)}》剧照，JISOO 饰 ${escapeHTML(drama.role)}" style="object-position:${escapeHTML(drama.posterPos)}" loading="lazy" decoding="async">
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

  function visibleGallery() {
    const base = galleryBySource();
    if (state.galleryYear === 'all') return base;
    return base.filter((item) => galleryYearOf(item) === state.galleryYear);
  }

  function galleryColCount() {
    const w = window.innerWidth;
    if (w <= 480) return 1;
    if (w <= 960) return 2;
    return 3;
  }

  function galleryRatio(item) {
    const parts = String(item.ratio || '1 / 1').split('/');
    const r = parts.length === 2 ? parseFloat(parts[0]) / parseFloat(parts[1]) : 1;
    return Number.isFinite(r) && r > 0 ? r : 1;
  }

  // Lightbox order follows what the eye sees on the masonry grid:
  // left → right within a row, then top → bottom. The layout is deterministic
  // (appendGalleryBatch always drops the next item into the shortest column),
  // so the full order can be replayed without rendering every tile.
  function galleryVisualOrder(list) {
    const cols = galleryColCount();
    const grid = $('#galleryGrid');
    const gridW = grid && grid.clientWidth ? grid.clientWidth : 1100;
    const gap = window.innerWidth <= 720 ? 12 : 18;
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
      <button class="gallery-item${raw ? ' is-raw' : ''}" type="button" data-gallery-index="${index}" aria-label="查看图片：${escapeHTML(item.title)}" style="aspect-ratio:${escapeHTML(item.ratio)}">
        <img src="${escapeHTML(item.img)}" alt="${escapeHTML(item.title)}" style="object-position:${escapeHTML(item.pos || 'center')}" loading="lazy" decoding="async">
        <span class="gallery-cap"><span>图源 · ${escapeHTML(item.credit)}</span></span>
      </button>`;
  }

  function renderGalleryFilters() {
    $('#galleryFilters').innerHTML = GALLERY_CATS.map((cat) => {
      const count = cat.key === 'all' ? DATA.gallery.length : DATA.gallery.filter((i) => gallerySource(i) === cat.key).length;
      if (cat.key !== 'all' && !count) return '';
      return `<button class="chip${state.galleryFilter === cat.key ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.galleryFilter === cat.key}" data-gallery-filter="${cat.key}">${cat.label} <span style="opacity:.55;font-size:10px">${count}</span></button>`;
    }).join('');

    // year quick-filter (only shown when the current source spans more than one year)
    const yearsBox = $('#galleryYears');
    if (!yearsBox) return;
    const pool = galleryBySource();
    const yearCounts = new Map();
    pool.forEach((item) => { const y = galleryYearOf(item); if (y) yearCounts.set(y, (yearCounts.get(y) || 0) + 1); });
    const years = [...yearCounts.keys()].sort((a, b) => b.localeCompare(a));
    if (state.galleryYear !== 'all' && !yearCounts.has(state.galleryYear)) state.galleryYear = 'all';
    if (years.length <= 1) { yearsBox.innerHTML = ''; yearsBox.hidden = true; return; }
    yearsBox.hidden = false;
    yearsBox.innerHTML = [
      `<button class="chip chip--sm${state.galleryYear === 'all' ? ' is-active' : ''}" type="button" data-gallery-year="all">全部年份</button>`,
      ...years.map((y) => `<button class="chip chip--sm${state.galleryYear === y ? ' is-active' : ''}" type="button" data-gallery-year="${y}">${y} <span style="opacity:.55;font-size:10px">${yearCounts.get(y)}</span></button>`)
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
        <button class="gallery-pager-btn" type="button" data-gallery-nav="prev" aria-label="上一页" ${page <= 1 ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg></button>
        <span class="gallery-pager-info"><span class="gallery-pager-num"><b>${page}</b><i>/ ${totalPages}</i></span><small>共 ${total} 张 · 每页 ${galleryPageSize()} 张</small></span>
        <button class="gallery-pager-btn" type="button" data-gallery-nav="next" aria-label="下一页" ${page >= totalPages ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"></path></svg></button>
      </div>`;
  }

  function scrollToGalleryTop() {
    const el = $('#galleryGrid');
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  let galleryPagerObserver = null;
  function observeGalleryPager() {
    const more = $('#galleryMore');
    const floatEl = $('#galleryFloat');
    if (!more || !floatEl) return;
    if (!galleryPagerObserver) {
      galleryPagerObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const passed = entry.boundingClientRect.top < 0;
          floatEl.classList.toggle('is-tucked', entry.isIntersecting || passed);
        });
      }, { threshold: 0.3 });
    }
    galleryPagerObserver.disconnect();
    galleryPagerObserver.observe(more);
  }

  function updateGalleryFloat(page, totalPages, total) {
    const floatEl = $('#galleryFloat');
    if (!floatEl) return;
    const isGallery = currentPageKey() === 'gallery';
    const show = isGallery && totalPages > 1;
    floatEl.hidden = !show;
    if (!show) { floatEl.classList.remove('is-tucked'); return; }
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
    renderGalleryFilters();
    renderGalleryPager(target, totalPages, list.length);
    updateGalleryFloat(target, totalPages, list.length);
    observeGalleryPager();
  }

  function renderLightbox() {
    const item = state.lightboxList[state.lightboxIndex];
    if (!item) return;
    const img = $('#lbImg');
    img.src = item.img;
    img.alt = item.title;
    $('#lbCredit').textContent = `图源：${item.credit} · 版权归原权利人所有`;
    $('#lbCount').textContent = `${state.lightboxIndex + 1} / ${state.lightboxList.length}`;
    const save = $('#lbSave');
    if (save) {
      const file = String(item.img).split('/').pop() || 'jisoo.webp';
      save.setAttribute('href', item.img);
      save.setAttribute('download', file);
    }
  }

  let lbSwapTimer = null;
  function preloadLightboxNeighbors() {
    const len = state.lightboxList.length;
    if (len < 2) return;
    [1, -1, 2, -2].forEach((offset) => {
      const item = state.lightboxList[(state.lightboxIndex + offset + len) % len];
      if (item) { const pre = new Image(); pre.src = item.img; }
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
    renderLightbox();
    preloadLightboxNeighbors();
    $('#lightbox').classList.add('is-open');
    $('#lightbox').setAttribute('aria-hidden', 'false');
    syncBodyLock();
  }
  function closeLightbox() {
    window.clearTimeout(lbSwapTimer);
    $('#lightbox').classList.remove('is-open');
    $('#lightbox').setAttribute('aria-hidden', 'true');
    syncBodyLock();
  }
  function stepLightbox(delta) {
    if (!state.lightboxList.length) return;
    state.lightboxIndex = (state.lightboxIndex + delta + state.lightboxList.length) % state.lightboxList.length;
    const fig = $('.lb-figure');
    if (!fig || reduceMotion) { renderLightbox(); preloadLightboxNeighbors(); return; }
    const item = state.lightboxList[state.lightboxIndex];
    const dir = delta > 0 ? 'next' : 'prev';
    window.clearTimeout(lbSwapTimer);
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
    const pre = new Image();
    let imgReady = false;
    pre.onload = () => { imgReady = true; };
    pre.onerror = () => { imgReady = true; };
    pre.src = item.img;
    if (pre.complete) imgReady = true;
    // Let the outgoing slide play for at least ~150ms, then swap as soon as
    // the next image is ready (capped at ~360ms so slow files never feel stuck).
    const t0 = performance.now();
    const tick = () => {
      if (swapped) return;
      const elapsed = performance.now() - t0;
      if ((imgReady && elapsed >= 150) || elapsed >= 360) { swap(); return; }
      lbSwapTimer = window.setTimeout(tick, 30);
    };
    lbSwapTimer = window.setTimeout(tick, 30);
  }

  /* ---------------------------------------------------------
     News
     --------------------------------------------------------- */
  const NEWS_CATS = ['全部', '音乐', '舞台', '影视', '荣誉', '活动'];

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
    $('#newsFilters').innerHTML = NEWS_CATS.map((cat) => `
      <button class="chip${state.newsFilter === cat ? ' is-active' : ''}" type="button" role="tab" aria-selected="${state.newsFilter === cat}" data-news-filter="${cat}">${cat}</button>
    `).join('');
  }

  function renderNews() {
    const grid = $('#newsGrid');
    if (!grid) return;
    renderNewsFilters();
    const list = state.newsFilter === '全部'
      ? DATA.news
      : DATA.news.filter((item) => item.cat === state.newsFilter);
    if (!list.length) {
      grid.innerHTML = `<p class="search-empty" style="grid-column:1/-1">这个分类下暂时没有新动态。</p>`;
      return;
    }
    grid.innerHTML = list.map((item) => {
      const thumb = item.img
        ? `<div class="news-thumb"><img src="${escapeHTML(item.img)}" alt="${escapeHTML(item.title)}" style="object-position:${escapeHTML(item.pos || 'center')}" loading="lazy" decoding="async"></div>`
        : `<div class="news-thumb news-thumb--text"><b>${escapeHTML(item.thumbTitle || 'JISOO')}</b><span>${escapeHTML(item.thumbSub || 'AWARD · 2026')}</span></div>`;
      return `
        <article class="news-card" data-news-id="${escapeHTML(item.id)}">
          ${thumb}
          <div class="news-card-body">
            <div class="news-meta">
              <span class="date">${escapeHTML(item.date)}</span>
              <span class="tag tag--light">${escapeHTML(item.cat)}</span>
            </div>
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.body)}</p>
            ${Array.isArray(item.links) && item.links.length ? `<div class="news-links">${item.links.map((l) => `<a href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)}</a>`).join('')}</div>` : ''}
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
  function renderTimeline() {
    const box = $('#timelineList');
    if (!box) return;
    box.innerHTML = DATA.timeline.map((item, index) => `
      <div class="tl-item reveal${item.future ? ' tl-item--future' : ''}" style="--delay:${Math.min(index, 4) * 0.04}s">
        <div class="tl-year">${escapeHTML(item.year)}</div>
        <div class="tl-date">${escapeHTML(item.date)}</div>
        <h3 class="tl-title">${escapeHTML(item.title)}</h3>
        <p class="tl-text">${escapeHTML(item.text)}</p>
      </div>
    `).join('');
    const simpleCount = $('[data-tl-count="simple"]');
    if (simpleCount) simpleCount.textContent = String(DATA.timeline.length);
    const detailCount = $('[data-tl-count="detail"]');
    if (detailCount) detailCount.textContent = String(DATA.news.length);
  }

  // 时间线页：精简（时间轴）/ 详细（带图消息档案）切换
  function setTimelineView(view, persist = true) {
    const list = $('#timelineList');
    const detail = $('#timelineDetail');
    if (!list || !detail) return;
    const isDetail = view === 'detail';
    state.timelineView = isDetail ? 'detail' : 'simple';
    list.hidden = isDetail;
    detail.hidden = !isDetail;
    $$('[data-timeline-view]').forEach((btn) => {
      const on = btn.dataset.timelineView === state.timelineView;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    if (isDetail) {
      renderFeaturedNews();
      renderNews();
      renderOfficialStrip();
    }
    observeReveals();
    refreshScrollUI();
    if (persist) {
      try { localStorage.setItem('jisoo_timeline_view', state.timelineView); } catch (err) { /* ignore */ }
    }
  }

  /* ---------------------------------------------------------
     Countdown + D-day
     --------------------------------------------------------- */
  const countdownTargets = {
    blur: new Date(DATA.dates.blurRelease).getTime(),
    sbs: new Date(DATA.dates.sbsStart).getTime(),
    party: new Date(DATA.dates.chugether).getTime()
  };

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
    $$('[data-countdown]').forEach((box) => {
      const target = countdownTargets[box.dataset.countdown];
      if (!target) return;
      let diff = Math.max(0, target - now);
      const days = Math.floor(diff / 86400000); diff -= days * 86400000;
      const hours = Math.floor(diff / 3600000); diff -= hours * 3600000;
      const minutes = Math.floor(diff / 60000); diff -= minutes * 60000;
      const seconds = Math.floor(diff / 1000);
      setCdNumber(box.querySelector('[data-cd="d"]'), String(days).padStart(2, '0'));
      setCdNumber(box.querySelector('[data-cd="h"]'), pad2(hours));
      setCdNumber(box.querySelector('[data-cd="m"]'), pad2(minutes));
      setCdNumber(box.querySelector('[data-cd="s"]'), pad2(seconds));
      box.classList.toggle('is-done', target - now <= 0);
    });

    const dday = $('[data-dday="sbs"]');
    if (dday) {
      const target = new Date(DATA.dates.sbsStart).getTime();
      const kstNow = new Date(now + 9 * 3600000);
      const kstEvent = new Date(target + 9 * 3600000);
      const dayNow = Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate());
      const dayEvent = Date.UTC(kstEvent.getUTCFullYear(), kstEvent.getUTCMonth(), kstEvent.getUTCDate());
      const days = Math.round((dayEvent - dayNow) / 86400000);
      if (now > target + 5 * 3600000) dday.textContent = 'ENDED';
      else if (days > 0) dday.textContent = `D-${days}`;
      else if (days === 0) dday.textContent = 'TODAY';
      else dday.textContent = 'ENDED';
    }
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

  function openMusic(id) {
    const item = DATA.music.find((m) => m.id === id);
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
        }).join('')}</div>${item.tracks.some((t) => t.audio) ? `<p class="track-note">点击任意曲目即可试听：切换页面、关闭弹窗或看大图时播放不会中断，可在屏幕底部的悬浮播放器里暂停、切歌或拖动进度。<br>音频为本地收藏文件，仅供试听；除 Hugs &amp; Kisses 的 .m4a 为 90 秒片段外，其余均为完整版。</p>` : ''}`
      : `<div class="track-empty">${escapeHTML(item.trackNote || '曲目列表待官方公布。')}</div>`;

    let videoSection = '';
    if (item.video) {
      const videos = [{ bvid: item.video, label: item.videoLabel || 'Official MV' }, ...(item.extraVideos || [])];
      const tabs = videos.length > 1
        ? `<div class="video-tabs">${videos.map((v, i) => `<button class="video-tab${i === 0 ? ' is-active' : ''}" type="button" data-bvid="${escapeHTML(v.bvid)}" data-label="${escapeHTML(v.label)}">${escapeHTML(v.label)}</button>`).join('')}</div>`
        : '';
      videoSection = `
        <section class="modal-section">
          <h4 class="modal-section-title">MV / 舞台</h4>
          ${tabs}
          <div id="videoSlot">${videoBlockHTML(videos[0].bvid, videos[0].label)}</div>
        </section>`;
    }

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
          <p class="modal-desc">${escapeHTML(item.desc)}</p>
          <div class="modal-links">
            ${item.links.map((l) => `<a class="btn btn--ghost btn--sm" href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)}</a>`).join('')}
          </div>
          ${extra}
        </div>
      </div>
      <section class="modal-section">
        <h4 class="modal-section-title">曲目 TRACKLIST</h4>
        ${tracks}
      </section>
      ${videoSection}
    `);
    syncPlayerUI();
  }

  function openDrama(id) {
    const item = DATA.dramas.find((d) => d.id === id);
    if (!item) return;
    const searchUrl = 'https://search.bilibili.com/all?keyword=' + encodeURIComponent(`JISOO ${item.title}`);
    openModal(`
      <div class="modal-hero">
        <div class="modal-cover modal-cover--poster">
          <img src="${escapeHTML(item.poster)}" alt="《${escapeHTML(item.title)}》剧照" style="object-position:${escapeHTML(item.posterPos)}">
        </div>
        <div class="modal-info">
          <span class="micro-label">${escapeHTML(item.platform)} · ${escapeHTML(item.date)} · ${escapeHTML(item.episodes)}</span>
          <h2 class="modal-title-cn">${escapeHTML(item.title)}</h2>
          <p class="modal-sub">${escapeHTML(item.en)} · ${escapeHTML(item.alias)}</p>
          <div class="modal-meta-row"><span>饰 ${escapeHTML(item.role)}</span><span>${escapeHTML(item.genre)}</span><span>${escapeHTML(item.where)}</span></div>
          <p class="modal-tagline">${escapeHTML(item.tagline)}</p>
          <p class="modal-desc">${escapeHTML(item.desc)}</p>
          <div class="drama-highlights">${item.highlights.map((h) => `<span>${escapeHTML(h)}</span>`).join('')}</div>
          <div class="modal-links">
            <a class="btn btn--ghost btn--sm" href="${searchUrl}" target="_blank" rel="noopener noreferrer">在 Bilibili 看更多</a>
          </div>
        </div>
      </div>
      <section class="modal-section">
        <h4 class="modal-section-title">预告 / 片段</h4>
        ${videoBlockHTML(item.video, item.videoLabel)}
      </section>
    `);
  }

  /* ---------------------------------------------------------
     Floating audio player
     --------------------------------------------------------- */
  const audio = new Audio();
  audio.preload = 'metadata';
  const playerEl = $('#player');
  const playerState = { queue: [], index: -1, ready: false };

  function buildQueue() {
    const list = [];
    DATA.music.forEach((m) => {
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
    playerEl.classList.add('is-show');
    playerEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('has-player');
  }

  function playTrack(trackId) {
    const i = playerState.queue.findIndex((t) => t.id === trackId);
    if (i < 0) return;
    if (i === playerState.index) {
      togglePlay();
      return;
    }
    playerState.index = i;
    playerState.ready = true;
    audio.src = playerState.queue[i].src;
    showPlayer();
    const p = audio.play();
    if (p && p.catch) p.catch(() => { toast('音频加载失败，请稍后再试'); });
    updateProgress();
    syncPlayerUI();
  }

  function togglePlay() {
    if (!playerState.ready || !playerState.queue[playerState.index]) return;
    if (audio.paused) {
      const p = audio.play();
      if (p && p.catch) p.catch(() => { toast('音频加载失败，请稍后再试'); });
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

  function toggleMute() {
    audio.muted = !audio.muted;
    if (!audio.muted && audio.volume === 0) {
      audio.volume = 0.6;
      audio.muted = false;
    }
    syncVolumeUI();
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
    playerState.queue = buildQueue();
    if (!playerEl) return;

    audio.addEventListener('volumechange', syncVolumeUI);
    const volRange = $('#playerVol');
    if (volRange) {
      volRange.addEventListener('input', () => setVolumeFromInput(volRange.value));
      volRange.addEventListener('change', () => setVolumeFromInput(volRange.value));
    }
    syncVolumeUI();
    audio.addEventListener('play', syncPlayerUI);
    audio.addEventListener('pause', syncPlayerUI);
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('durationchange', updateProgress);
    audio.addEventListener('loadedmetadata', updateProgress);
    audio.addEventListener('ended', () => {
      if (playerState.queue.length <= 1) { syncPlayerUI(); return; }
      stepTrack(1);
    });
    audio.addEventListener('error', () => {
      if (!playerState.ready) return;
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
     Guestbook (localStorage)
     --------------------------------------------------------- */
  function todayString() {
    const d = new Date();
    return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
  }

  function loadNotes() {
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (err) { stored = null; }
    if (Array.isArray(stored) && stored.length) {
      state.notes = stored;
    } else {
      state.notes = DATA.seedNotes.map((n) => ({ ...n, mine: false, liked: false }));
    }
  }
  function saveNotes() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.notes));
      return true;
    } catch (err) {
      return false;
    }
  }

  function renderStampPicker() {
    $('#stampPicker').innerHTML = STAMPS.map((stamp) => `
      <button class="stamp-btn${stamp === state.selectedStamp ? ' is-active' : ''}" type="button" data-stamp="${stamp}" aria-label="选择花印 ${stamp}" aria-pressed="${stamp === state.selectedStamp}">${stamp}</button>
    `).join('');
  }

  function renderNotes() {
    const wall = $('#notesWall');
    if (!state.notes.length) {
      wall.innerHTML = `<p class="search-empty">还没有留言，来写第一句吧。</p>`;
      return;
    }
    wall.innerHTML = state.notes.map((note) => `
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
    state.newNoteId = null;
  }

  function initGuestbook() {
    if (!$('#notesWall') || !$('#letterForm')) return;
    loadNotes();
    renderStampPicker();
    renderNotes();
    const form = $('#letterForm');
    const nameInput = $('#noteName');
    const textInput = $('#noteText');
    const countEl = $('#noteCount');

    textInput.addEventListener('input', () => { countEl.textContent = textInput.value.length; });

    $('#stampPicker').addEventListener('click', (event) => {
      const btn = event.target.closest('[data-stamp]');
      if (!btn) return;
      state.selectedStamp = btn.dataset.stamp;
      renderStampPicker();
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = nameInput.value.trim();
      const text = textInput.value.trim();
      if (!name) { toast('先写一个昵称吧'); nameInput.focus(); return; }
      if (!text) { toast('想说的话还没有写呢'); textInput.focus(); return; }
      const note = {
        id: 'u' + Date.now(),
        name: name.slice(0, 16),
        text: text.slice(0, 120),
        stamp: state.selectedStamp,
        date: todayString(),
        likes: 0,
        mine: true,
        liked: false
      };
      state.notes.unshift(note);
      state.newNoteId = note.id;
      const saved = saveNotes();
      renderNotes();
      textInput.value = '';
      countEl.textContent = '0';
      toast(saved ? '已贴到留言墙 · 只保存在你的浏览器里' : '已贴到留言墙（浏览器未允许本地保存，本次会话有效）');
      const firstNote = $('#notesWall .note');
      if (firstNote) firstNote.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
    });

    $('#notesWall').addEventListener('click', (event) => {
      const likeBtn = event.target.closest('[data-like]');
      if (likeBtn) {
        const note = state.notes.find((n) => n.id === likeBtn.dataset.like);
        if (!note) return;
        note.liked = !note.liked;
        note.likes = Math.max(0, (Number(note.likes) || 0) + (note.liked ? 1 : -1));
        saveNotes();
        renderNotes();
        return;
      }
      const delBtn = event.target.closest('[data-delete-note]');
      if (delBtn) {
        const id = delBtn.dataset.deleteNote;
        const note = state.notes.find((n) => n.id === id);
        if (!note || !note.mine) return;
        if (!window.confirm('删除这条留言？')) return;
        state.notes = state.notes.filter((n) => n.id !== id);
        saveNotes();
        renderNotes();
        toast('已删除这条留言');
      }
    });
  }

  /* ---------------------------------------------------------
     Search
     --------------------------------------------------------- */
  const search = $('#search');
  const searchInput = $('#searchInput');
  const searchResults = $('#searchResults');

  function buildSearchIndex() {
    const items = [
      { group: '页面', title: '首页 · JISOO 作品档案', sub: '首屏与近期焦点', action: 'section', value: 'index.html' },
      { group: '页面', title: '关于智秀', sub: '她是怎样走到今天', action: 'section', value: 'index.html#about' },
      { group: '页面', title: '获奖与荣誉', sub: '勋章、奖杯与榜单认可', action: 'section', value: 'awards.html' },
      { group: '页面', title: '时尚与代言', sub: 'Dior、Cartier、Tommy Hilfiger 等品牌大使', action: 'section', value: 'fashion.html' },
      { group: '页面', title: '音乐作品', sub: '专辑、单曲与 OST', action: 'section', value: 'music.html' },
      { group: '页面', title: '影视作品', sub: '剧集与电影', action: 'section', value: 'acting.html' },
      { group: '页面', title: '画报与瞬间', sub: '舞台、画报、剧照、日常', action: 'section', value: 'gallery.html' },
      { group: '页面', title: '时间线 · 大事年表', sub: '2016 — 2027 · 精简与详细', action: 'section', value: 'timeline.html' },
      { group: '页面', title: '留言簿', sub: '写一句想对智秀说的话', action: 'section', value: 'letters.html' }
    ];
    DATA.music.forEach((m) => items.push({ group: '音乐作品', title: `${m.title} · ${m.type}`, sub: `${m.date} · ${m.status}`, action: 'music', value: m.id }));
    DATA.ost && items.push({ group: '音乐作品', title: `${DATA.ost.title} · ${DATA.ost.type}`, sub: DATA.ost.date, action: 'section', value: 'music.html' });
    DATA.dramas.forEach((d) => items.push({ group: '影视作品', title: `${d.title} · ${d.en}`, sub: `${d.date} · 饰 ${d.role}`, action: 'drama', value: d.id }));
    DATA.news.forEach((n) => items.push({ group: '动态', title: n.title, sub: `${n.date} · ${n.cat}`, action: 'news', value: n.id }));
    DATA.gallery.filter((g) => g.cat !== 'bulk').forEach((g) => items.push({ group: '画报与瞬间', title: g.title, sub: `${g.catLabel} · ${g.sub}`, action: 'gallery', value: g.id }));
    state.searchItems = items;
  }

  function renderSearch(query) {
    const q = query.trim().toLowerCase();
    const all = state.searchItems.filter((item) => {
      if (!q) return ['页面', '音乐作品', '影视作品'].includes(item.group);
      return `${item.title} ${item.sub} ${item.group}`.toLowerCase().includes(q);
    }).slice(0, 16);
    state.searchResults = all;
    state.searchIndex = 0;
    if (!all.length) {
      searchResults.innerHTML = `<div class="search-empty">没有找到“${escapeHTML(query)}”相关的内容。<br>试试搜索：CLICK、blur、雪滴花、订阅男友、SBS。</div>`;
      return;
    }
    let html = '';
    let currentGroup = '';
    all.forEach((item, index) => {
      if (item.group !== currentGroup) {
        currentGroup = item.group;
        html += `<div class="search-group-label">${escapeHTML(currentGroup)}</div>`;
      }
      html += `<button class="search-result${index === 0 ? ' is-selected' : ''}" type="button" data-search-index="${index}">
        <span><b>${escapeHTML(item.title)}</b><small>${escapeHTML(item.sub)}</small></span>
        <span>${escapeHTML(item.action === 'section' ? '跳转' : item.action === 'gallery' ? '看图' : '打开')}</span>
      </button>`;
    });
    searchResults.innerHTML = html;
  }

  function openSearch() {
    search.classList.add('is-open');
    search.setAttribute('aria-hidden', 'false');
    searchInput.value = '';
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

  function activateSearchItem(index) {
    const item = state.searchResults[index];
    if (!item) return;
    closeSearch();
    if (item.action === 'music') {
      navigateTo('music.html', () => window.setTimeout(() => openMusic(item.value), 280));
    } else if (item.action === 'drama') {
      navigateTo('acting.html', () => window.setTimeout(() => openDrama(item.value), 280));
    } else if (item.action === 'gallery') {
      navigateTo('gallery.html', () => window.setTimeout(() => openGalleryById(item.value), 360));
    } else if (item.action === 'news') {
      navigateTo('timeline.html', () => window.setTimeout(() => {
        setTimelineView('detail', false);
        const card = document.querySelector(`[data-news-id="${item.value}"]`);
        if (card) {
          card.classList.add('is-flash');
          card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          window.setTimeout(() => card.classList.remove('is-flash'), 2600);
        }
      }, 300));
    } else {
      const [file, hash] = String(item.value).split('#');
      navigateTo(file || 'index.html', () => { if (hash) window.setTimeout(() => scrollToSection('#' + hash), 420); });
    }
  }

  /* ---------------------------------------------------------
     Mobile nav
     --------------------------------------------------------- */
  function openMobileNav() {
    $('#mobileNav').classList.add('is-open');
    $('#mobileNav').setAttribute('aria-hidden', 'false');
    $('#menuBtn').setAttribute('aria-expanded', 'true');
    syncBodyLock();
  }
  function closeMobileNav() {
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

  let refreshScrollUI = () => {};

  function initScrollUI() {
    const header = $('#siteHeader');
    const progress = $('#progress');
    const toTop = $('#toTop');
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY || window.pageYOffset;
        if (header) header.classList.toggle('is-scrolled', y > 24);
        if (toTop) toTop.classList.toggle('is-show', y > 720);
        if (progress) {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          progress.style.width = `${max > 0 ? Math.min(100, (y / max) * 100) : 0}%`;
        }
        ticking = false;
      });
    };
    refreshScrollUI = () => { ticking = false; onScroll(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

    // Mobile: keep the fixed header, hide it after a few idle seconds, reveal it on any interaction.
    if (header) {
      const isMobile = () => window.matchMedia('(max-width: 960px)').matches;
      const overlayOpen = () => isOpen('#modal') || isOpen('#lightbox') || isOpen('#search') || isOpen('#mobileNav');
      let idleTimer = null;
      const hideLater = () => {
        window.clearTimeout(idleTimer);
        if (!isMobile()) { header.classList.remove('is-idle'); return; }
        idleTimer = window.setTimeout(() => {
          if (!isMobile() || overlayOpen()) return;
          if ((window.scrollY || 0) < 160) return;
          header.classList.add('is-idle');
        }, 2600);
      };
      const wake = () => { header.classList.remove('is-idle'); hideLater(); };
      ['scroll', 'touchstart', 'pointerdown', 'keydown', 'wheel'].forEach((evt) => {
        window.addEventListener(evt, wake, { passive: true });
      });
      window.addEventListener('resize', () => { if (!isMobile()) header.classList.remove('is-idle'); }, { passive: true });
      hideLater();
    }
  }

  /* ---------------------------------------------------------
     Elastic bounce at the boundary right above the footer
     (the page "lands" there; one more scroll / swipe is needed to enter the footer)
     --------------------------------------------------------- */
  function initBottomBounce() {
    const MAX = 64;
    const targets = () => [$('#main'), $('.site-footer')].filter(Boolean);
    let offset = 0;
    let idleTimer = null;
    let springing = false;
    let armed = false;        // already bounced at the boundary → next fresh gesture may pass
    let barrierCache = null;
    let lastWheelAt = 0;
    const overlayOpen = () => isOpen('#lightbox') || isOpen('#modal') || isOpen('#search') || isOpen('#mobileNav');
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
    // scrollY at which the footer's top edge touches the bottom of the viewport
    const barrier = () => {
      if (offset > 0.5 && barrierCache != null) return barrierCache;
      const footer = document.querySelector('.site-footer');
      if (!footer) { barrierCache = null; return null; }
      const top = footer.getBoundingClientRect().top + (window.scrollY || 0);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const b = top - window.innerHeight;
      barrierCache = (b > 12 && b < max - 12) ? b : null;
      return barrierCache;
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

    // re-arm whenever the user clearly leaves the boundary zone
    window.addEventListener('scroll', () => {
      if (offset > 0.5) return;
      const b = barrier();
      if (b == null) { armed = false; return; }
      const y = window.scrollY || 0;
      if (y < b - 14 || y > b + 70) armed = false;
    }, { passive: true });

    // desktop wheel / trackpad
    window.addEventListener('wheel', (event) => {
      if (event.ctrlKey || overlayOpen() || event.deltaY <= 0) return;
      const b = barrier();
      if (b == null) return;
      const y = window.scrollY || 0;
      if (y > b + 1) return; // already inside the footer
      const wouldCross = y + event.deltaY >= b - 0.5;
      if (!wouldCross) return;
      const now = performance.now();
      const freshGesture = now - lastWheelAt > 300;
      lastWheelAt = now;
      if (armed && freshGesture) return; // second, deliberate scroll enters the footer
      if (event.cancelable) event.preventDefault();
      clampToBarrier(b);
      armed = true;
      push(Math.max(34, event.deltaY * 0.42));
    }, { passive: false });

    // touch drag (mobile)
    let touchY = 0;
    let touching = false;
    let allowPass = false;
    window.addEventListener('touchstart', (event) => {
      if (event.touches.length !== 1 || overlayOpen()) { touching = false; return; }
      touching = true;
      touchY = event.touches[0].clientY;
      const b = barrier();
      allowPass = armed && b != null && Math.abs((window.scrollY || 0) - b) < 2;
    }, { passive: true });
    window.addEventListener('touchmove', (event) => {
      if (!touching || event.touches.length !== 1) return;
      const dy = touchY - event.touches[0].clientY;
      touchY = event.touches[0].clientY;
      if (dy <= 0) return;
      const b = barrier();
      if (b == null) return;
      const y = window.scrollY || 0;
      if (y > b + 1) return;
      if (y + dy < b - 1) return; // still above the boundary
      if (allowPass || armed) return; // fresh swipe passes into the footer
      if (event.cancelable) event.preventDefault();
      clampToBarrier(b);
      armed = true;
      push(Math.max(30, dy * 0.5));
    }, { passive: false });
    const endDrag = () => {
      if (!touching) return;
      touching = false;
      window.clearTimeout(idleTimer);
      springBack();
    };
    window.addEventListener('touchend', endDrag, { passive: true });
    window.addEventListener('touchcancel', endDrag, { passive: true });
    window.addEventListener('resize', () => { barrierCache = null; }, { passive: true });
  }

  /* ---------------------------------------------------------
     Multi-page navigation (soft navigation keeps the audio player alive)
     --------------------------------------------------------- */
  const pageCache = new Map();
  const loadedPageScripts = new Set();
  let navToken = 0;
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
    return pending.reduce((chain, src) => chain.then(() => new Promise((resolve) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = () => { loadedPageScripts.add(src); resolve(); };
      el.onerror = () => resolve();
      document.body.appendChild(el);
    })), Promise.resolve());
  }

  function fetchPage(url) {
    const key = url.split('#')[0];
    if (pageCache.has(key)) return Promise.resolve(pageCache.get(key));
    return fetch(key, { credentials: 'same-origin' }).then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    }).then((text) => {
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
    });
  }

  function navigateTo(url, after, opts = {}) {
    const mainEl = $('#main');
    if (!mainEl) { window.location.href = url; return; }
    const [rawFile, hash] = String(url).split('#');
    const file = rawFile || 'index.html';
    if (file === (renderedFile || currentPageFile())) {
      if (hash) scrollToSection('#' + hash);
      if (typeof after === 'function') after();
      return;
    }
    const token = ++navToken;
    fetchPage(file).then((data) => loadPageScripts(data.scripts).then(() => data)).then(async (data) => {
      if (token !== navToken) return;
      mainEl.classList.add('is-leaving');
      await waitMs(reduceMotion ? 0 : 150);
      if (token !== navToken) return;
      mainEl.innerHTML = data.html;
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
    }).catch(() => { window.location.href = url; });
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
      const openMusicBtn = event.target.closest('[data-open-music]');
      if (openMusicBtn) {
        closeMobileNav();
        openMusic(openMusicBtn.dataset.openMusic);
        return;
      }
      const openDramaBtn = event.target.closest('[data-open-drama]');
      if (openDramaBtn) {
        closeMobileNav();
        openDrama(openDramaBtn.dataset.openDrama);
        return;
      }

      // floating player
      const playTrackBtn = event.target.closest('[data-play-track]');
      if (playTrackBtn) { playTrack(playTrackBtn.dataset.playTrack); return; }
      if (event.target.closest('#playerToggle')) { togglePlay(); return; }
      if (event.target.closest('#playerPrev')) { stepTrack(-1); return; }
      if (event.target.closest('#playerNext')) { stepTrack(1); return; }
      if (event.target.closest('#playerClose')) { closePlayer(); return; }
      if (event.target.closest('#playerMute')) { toggleVolPopover(); return; }
      if (event.target.closest('#playerListBtn')) { toggleQueue(); return; }
      if (event.target.closest('[data-close-modal]')) { closeModal(); return; }

      // video tabs
      const videoTab = event.target.closest('.video-tab');
      if (videoTab) {
        $$('.video-tab', modalContent).forEach((t) => t.classList.toggle('is-active', t === videoTab));
        const slot = $('#videoSlot');
        if (slot) slot.innerHTML = videoBlockHTML(videoTab.dataset.bvid, videoTab.dataset.label);
        return;
      }

      // gallery filters
      const gFilter = event.target.closest('[data-gallery-filter]');
      if (gFilter) {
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
        renderGallery(1);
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

      // timeline view switch (simple / detail)
      const tlView = event.target.closest('[data-timeline-view]');
      if (tlView) {
        setTimelineView(tlView.dataset.timelineView);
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
      if (event.target.id === 'lightbox') { closeLightbox(); return; }

      // search
      if (event.target.closest('#searchBtn')) { openSearch(); return; }
      if (event.target.closest('[data-close-search]')) { closeSearch(); return; }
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

    // Search input
    searchInput.addEventListener('input', () => renderSearch(searchInput.value));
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
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.5) stepLightbox(dx < 0 ? 1 : -1);
      }, { passive: true });
    }

    // Gallery relayout when the column count changes
    let galleryResizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(galleryResizeTimer);
      galleryResizeTimer = window.setTimeout(() => {
        if (!$('#galleryGrid') || !DATA.gallery.length) return;
        if (galleryColCount() !== state.galleryCols || galleryPageSize() !== state.galleryPageSize) renderGallery(state.galleryPage);
      }, 180);
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (event) => {
      const target = event.target;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (event.key === 'Escape') {
        if (search.classList.contains('is-open')) { closeSearch(); return; }
        if ($('#lightbox').classList.contains('is-open')) { closeLightbox(); return; }
        if (modal.classList.contains('is-open')) { closeModal(); return; }
        if ($('#mobileNav').classList.contains('is-open')) { closeMobileNav(); return; }
        if (letterOverlay && !letterOverlay.classList.contains('is-hidden')) { closeLetter(); return; }
      }

      if ($('#lightbox').classList.contains('is-open')) {
        if (event.key === 'ArrowLeft') { stepLightbox(-1); }
        if (event.key === 'ArrowRight') { stepLightbox(1); }
        return;
      }

      if ((event.key === 'Enter' || event.key === ' ') && target && target.classList && target.classList.contains('track-row') && target.dataset.playTrack) {
        event.preventDefault();
        playTrack(target.dataset.playTrack);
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
     Boot
     --------------------------------------------------------- */
  const DARK_TOP_PAGES = ['music', 'awards', 'timeline'];

  function mountPage() {
    const key = currentPageKey();
    document.body.classList.toggle('theme-dark-top', DARK_TOP_PAGES.includes(key));
    if (key !== 'gallery') updateGalleryFloat(1, 1, 0);
    setActiveNav(key);
    renderMusic();
    renderDramas();
    renderGallery();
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
    observeReveals();
    updateCountdowns();
  }

  function boot() {
    initLetter();
    initPlayer();
    buildSearchIndex();
    initScrollUI();
    initBottomBounce();
    initEvents();
    mountPage();
    refreshScrollUI();
    if (document.querySelector('[data-countdown]')) {
      const tickCountdown = () => {
        updateCountdowns();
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
