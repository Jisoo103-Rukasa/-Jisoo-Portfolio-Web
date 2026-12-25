/* =========================================================
   JISOO ARCHIVE — interactions
   Vanilla JS · no build step · data lives in data.js
   ========================================================= */
(() => {
  'use strict';

  const DATA = window.JISOO_DATA;
  if (Array.isArray(window.JISOO_GALLERY_BULK) && window.JISOO_GALLERY_BULK.length) {
    DATA.gallery = DATA.gallery.concat(window.JISOO_GALLERY_BULK);
  }
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  const pad2 = (n) => String(n).padStart(2, '0');
  const STORAGE_KEY = 'jisoo_archive_notes_v1';
  const STAMPS = ['🌸', '🌹', '🌷', '🪷', '✿', '🎄'];

  const state = {
    galleryFilter: 'all',
    galleryShown: 0,
    galleryHeights: [],
    galleryCols: 0,
    newsFilter: '全部',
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
    const letterOpen = !$('#letterOverlay').classList.contains('is-hidden');
    const anyOpen = letterOpen
      || $('#modal').classList.contains('is-open')
      || $('#lightbox').classList.contains('is-open')
      || $('#search').classList.contains('is-open')
      || $('#mobileNav').classList.contains('is-open');
    document.body.classList.toggle('is-locked', anyOpen);
  }

  /* ---------------------------------------------------------
     Opening letter
     --------------------------------------------------------- */
  const letterOverlay = $('#letterOverlay');
  function closeLetter() {
    if (letterOverlay.contains(document.activeElement)) document.activeElement.blur();
    letterOverlay.classList.add('is-hidden');
    try { sessionStorage.setItem('jisoo_letter_seen', '1'); } catch (err) { /* ignore */ }
    syncBodyLock();
    window.setTimeout(() => { letterOverlay.setAttribute('aria-hidden', 'true'); }, 850);
  }
  function initLetter() {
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
    const items = DATA.music.filter((item) => item.id !== 'blur');
    grid.innerHTML = items.map((item, index) => `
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
    $('#ostStrip').innerHTML = `
      <img src="${escapeHTML(ost.cover)}" alt="《Sun Showers》单曲封面" loading="lazy" decoding="async">
      <div>
        <span class="micro-label">${escapeHTML(ost.type)} · ${escapeHTML(ost.date)}</span>
        <h3>${escapeHTML(ost.title)} <span>《愤怒的小鸟 3》主题曲</span></h3>
        <p>${escapeHTML(ost.desc)}</p>
      </div>
      <a class="btn btn--ghost-light btn--sm" href="${escapeHTML(ost.link)}" target="_blank" rel="noopener noreferrer">在 Apple Music 收听 <span>↗</span></a>
    `;

    const group = DATA.group;
    const groupStrip = $('#groupStrip');
    if (groupStrip) {
      groupStrip.innerHTML = group ? `
      <img src="${escapeHTML(group.cover)}" alt="BLACKPINK《${escapeHTML(group.title)}》专辑封面" loading="lazy" decoding="async">
      <div>
        <span class="micro-label">${escapeHTML(group.label)} · ${escapeHTML(group.date)}</span>
        <h3>${escapeHTML(group.title)} <span>BLACKPINK</span></h3>
        <p>${escapeHTML(group.desc)}</p>
      </div>
      <a class="btn btn--sm" href="${escapeHTML(group.link)}" target="_blank" rel="noopener noreferrer">Apple Music <span>↗</span></a>
    ` : '';
    }
  }

  /* ---------------------------------------------------------
     Acting section
     --------------------------------------------------------- */
  function renderDramas() {
    $('#dramaGrid').innerHTML = DATA.dramas.map((drama, index) => `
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
          <button class="text-link" type="button" data-open-drama="${escapeHTML(drama.id)}">查看作品 <span>→</span></button>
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
  const GALLERY_PAGE = 36;
  const GALLERY_STEP = 60;

  // Source account drives the filter: @ilovemyself_forJISOO → 微博, everything else → Instagram.
  function gallerySource(item) {
    if (item.src === 'weibo' || item.src === 'instagram') return item.src;
    return /微博|ilovemyself/i.test(item.credit || '') ? 'weibo' : 'instagram';
  }

  function visibleGallery() {
    return state.galleryFilter === 'all'
      ? DATA.gallery
      : DATA.gallery.filter((item) => gallerySource(item) === state.galleryFilter);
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
  }

  function renderGalleryMore(total) {
    const box = $('#galleryMore');
    if (!box) return;
    const shown = state.galleryShown;
    if (shown >= total) {
      box.innerHTML = `<p>已显示全部 ${total} 张</p>`;
      return;
    }
    box.innerHTML = `<button class="btn btn--outline-dark" type="button" data-gallery-more>加载更多 <span>＋</span></button><p>已显示 ${shown} / ${total} 张</p>`;
  }

  function appendGalleryBatch(list, count) {
    const cols = $$('.gallery-col', $('#galleryGrid'));
    if (!cols.length) return;
    const start = state.galleryShown;
    const end = Math.min(list.length, start + count);
    const frags = cols.map(() => []);
    for (let i = start; i < end; i++) {
      const item = list[i];
      let target = 0;
      for (let c = 1; c < cols.length; c++) if (state.galleryHeights[c] < state.galleryHeights[target]) target = c;
      state.galleryHeights[target] += 1 / Math.max(0.2, galleryRatio(item));
      frags[target].push(galleryItemHTML(item, i));
    }
    cols.forEach((col, c) => { if (frags[c].length) col.insertAdjacentHTML('beforeend', frags[c].join('')); });
    state.galleryShown = end;
    renderGalleryMore(list.length);
  }

  function renderGallery(reset = true, targetShown = GALLERY_PAGE) {
    const list = visibleGallery();
    const grid = $('#galleryGrid');
    const more = $('#galleryMore');
    if (!DATA.gallery.length) {
      $('#galleryFilters').innerHTML = '';
      grid.innerHTML = `<p class="gallery-empty">画报与瞬间正在重新整理，高清图集即将上线。</p>`;
      if (more) more.innerHTML = '';
      return;
    }
    if (reset) {
      const n = galleryColCount();
      state.galleryCols = n;
      state.galleryHeights = Array.from({ length: n }, () => 0);
      grid.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
      grid.innerHTML = Array.from({ length: n }, () => '<div class="gallery-col"></div>').join('');
      state.galleryShown = 0;
      renderGalleryFilters();
      appendGalleryBatch(list, Math.max(GALLERY_PAGE, targetShown));
    } else {
      appendGalleryBatch(list, GALLERY_STEP);
    }
  }

  function renderLightbox() {
    const item = state.lightboxList[state.lightboxIndex];
    if (!item) return;
    const img = $('#lbImg');
    img.src = item.img;
    img.alt = item.title;
    $('#lbCredit').textContent = `图源：${item.credit} · 版权归原权利人所有`;
    $('#lbCount').textContent = `${state.lightboxIndex + 1} / ${state.lightboxList.length}`;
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
    state.lightboxList = visibleGallery();
    state.lightboxIndex = (index + state.lightboxList.length) % state.lightboxList.length;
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
    $('#featuredNews').innerHTML = `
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
            <a class="btn btn--light" href="https://blissoo.lnk.to/blur" target="_blank" rel="noopener noreferrer">官网预购 BLUR <span>↗</span></a>
            <button class="btn btn--ghost-light" type="button" data-open-music="blur">查看发行档案 <span>→</span></button>
            <button class="btn btn--ghost-light" type="button" data-ics="blur">添加到日历 <span>＋</span></button>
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
    renderNewsFilters();
    const list = state.newsFilter === '全部'
      ? DATA.news
      : DATA.news.filter((item) => item.cat === state.newsFilter);
    const grid = $('#newsGrid');
    if (!list.length) {
      grid.innerHTML = `<p class="search-empty" style="grid-column:1/-1">这个分类下暂时没有新动态。</p>`;
      return;
    }
    grid.innerHTML = list.map((item) => {
      const thumb = item.img
        ? `<div class="news-thumb"><img src="${escapeHTML(item.img)}" alt="${escapeHTML(item.title)}" style="object-position:${escapeHTML(item.pos || 'center')}" loading="lazy" decoding="async"></div>`
        : `<div class="news-thumb news-thumb--text"><b>${escapeHTML(item.thumbTitle || 'JISOO')}</b><span>${escapeHTML(item.thumbSub || 'AWARD · 2026')}</span></div>`;
      return `
        <article class="news-card">
          ${thumb}
          <div class="news-card-body">
            <div class="news-meta">
              <span class="date">${escapeHTML(item.date)}</span>
              <span class="tag tag--light">${escapeHTML(item.cat)}</span>
            </div>
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.body)}</p>
            ${Array.isArray(item.links) && item.links.length ? `<div class="news-links">${item.links.map((l) => `<a href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)} ↗</a>`).join('')}</div>` : ''}
          </div>
        </article>
      `;
    }).join('');
  }

  function renderOfficialStrip() {
    $('#officialStrip').innerHTML = `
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
    $('#footerLinks').innerHTML = DATA.links.map((link) => `<a href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(link.label)} <small>${escapeHTML(link.handle)}</small></a>`).join('');
  }

  /* ---------------------------------------------------------
     Timeline
     --------------------------------------------------------- */
  function renderTimeline() {
    $('#timelineList').innerHTML = DATA.timeline.map((item, index) => `
      <div class="tl-item reveal${item.future ? ' tl-item--future' : ''}" style="--delay:${Math.min(index, 4) * 0.04}s">
        <div class="tl-year">${escapeHTML(item.year)}</div>
        <div class="tl-date">${escapeHTML(item.date)}</div>
        <h3 class="tl-title">${escapeHTML(item.title)}</h3>
        <p class="tl-text">${escapeHTML(item.text)}</p>
      </div>
    `).join('');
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
     Add to calendar (.ics)
     --------------------------------------------------------- */
  const ICS_EVENTS = {
    blur: {
      filename: 'jisoo-blur-20270402.ics',
      title: 'JISOO 首张正规专辑《blur》发行',
      start: '2027-04-02T00:00:00+09:00',
      end: '2027-04-03T00:00:00+09:00',
      allDay: true,
      location: '全球发行 / Online',
      description: 'JISOO 首张个人正规专辑《blur》发行日（以官方最终公布时间为准）。来源：JISOO ARCHIVE 粉丝档案。'
    },
    sbs: {
      filename: 'jisoo-sbs-gayo-20261225.ics',
      title: '2026 SBS 歌谣大战 30 周年 — JISOO MC 开场舞台',
      start: '2026-12-25T17:30:00+09:00',
      end: '2026-12-25T22:00:00+09:00',
      allDay: false,
      location: 'KINTEX, 韩国高阳',
      description: 'JISOO 与 BOYNEXTDOOR 金云鹤、TWS 申惟共同主持并带来 MC 开场舞台。时间以实际播出为准。来源：JISOO ARCHIVE 粉丝档案。'
    },
    party: {
      filename: 'jisoo-chugether-party-20270103.ics',
      title: '2027 HAPPY JISOO DAY — CHU-GETHER PARTY',
      start: '2027-01-03T13:03:00+09:00',
      end: '2027-01-03T15:00:00+09:00',
      allDay: false,
      location: 'BLUE SQUARE Woori WON Banking Hall, 首尔',
      description: 'JISOO 生日特别活动「CHU-GETHER PARTY」。着装主题 STARDUST（深紫与银色）。活动详情与入场方式见官方 App：https://link.jisoo.app/event/77 。来源：JISOO ARCHIVE 粉丝档案。'
    }
  };

  function icsUTC(date) {
    return `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`;
  }
  function icsEscape(text) {
    return String(text).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  }
  function downloadICS(key) {
    const ev = ICS_EVENTS[key];
    if (!ev) return;
    const start = new Date(ev.start);
    const end = new Date(ev.end);
    const startKST = new Date(start.getTime() + 9 * 3600000);
    const endKST = new Date(end.getTime() + 9 * 3600000);
    const stamp = icsUTC(new Date());
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//JISOO ARCHIVE//Fan Portfolio//ZH-CN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${key}-${Date.now()}@jisoo-archive.fan`,
      `DTSTAMP:${stamp}`,
      ev.allDay ? `DTSTART;VALUE=DATE:${startKST.getUTCFullYear()}${pad2(startKST.getUTCMonth() + 1)}${pad2(startKST.getUTCDate())}` : `DTSTART:${icsUTC(start)}`,
      ev.allDay ? `DTEND;VALUE=DATE:${endKST.getUTCFullYear()}${pad2(endKST.getUTCMonth() + 1)}${pad2(endKST.getUTCDate())}` : `DTEND:${icsUTC(end)}`,
      `SUMMARY:${icsEscape(ev.title)}`,
      `LOCATION:${icsEscape(ev.location)}`,
      `DESCRIPTION:${icsEscape(ev.description)}`,
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsEscape(ev.title)}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ];
    const blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = ev.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast(key === 'blur' ? '已生成日历文件，打开即可把 2027.04.02 加入日历' : '已生成日历文件，打开即可把 SBS 舞台加入日历');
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
        <a href="https://www.bilibili.com/video/${safeBvid}" target="_blank" rel="noopener noreferrer">在 Bilibili 打开 ↗</a>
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
           <button class="btn btn--primary btn--sm" type="button" data-ics="blur">添加到日历 <span>＋</span></button>
           <a class="btn btn--ghost btn--sm" href="https://blissoo.co.kr" target="_blank" rel="noopener noreferrer">BLISSOO 官方 <span>↗</span></a>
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
            ${item.links.map((l) => `<a class="btn btn--ghost btn--sm" href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)} <span>↗</span></a>`).join('')}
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
            <a class="btn btn--ghost btn--sm" href="${searchUrl}" target="_blank" rel="noopener noreferrer">在 Bilibili 看更多 <span>↗</span></a>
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
    $$('.track-row').forEach((row) => row.classList.remove('is-current', 'is-playing'));
    updateProgress();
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
      { group: '页面', title: '首页 · JISOO 作品档案', sub: '首屏与近期焦点', action: 'section', value: '#home' },
      { group: '页面', title: '关于智秀', sub: '她是怎样走到今天', action: 'section', value: '#about' },
      { group: '页面', title: '音乐作品', sub: '专辑、单曲与 OST', action: 'section', value: '#music' },
      { group: '页面', title: '影视作品', sub: '剧集与电影', action: 'section', value: '#acting' },
      { group: '页面', title: '获奖与荣誉', sub: '勋章、奖杯与榜单认可', action: 'section', value: '#awards' },
      { group: '页面', title: '画报与瞬间', sub: '舞台、画报、剧照、日常', action: 'section', value: '#gallery' },
      { group: '页面', title: '最新动态', sub: '更新至 2026.12.24', action: 'section', value: '#news' },
      { group: '页面', title: '时间线', sub: '2016 — 2027', action: 'section', value: '#timeline' },
      { group: '页面', title: '留言簿', sub: '写一句想对智秀说的话', action: 'section', value: '#letters' }
    ];
    DATA.music.forEach((m) => items.push({ group: '音乐作品', title: `${m.title} · ${m.type}`, sub: `${m.date} · ${m.status}`, action: 'music', value: m.id }));
    DATA.ost && items.push({ group: '音乐作品', title: `${DATA.ost.title} · ${DATA.ost.type}`, sub: DATA.ost.date, action: 'section', value: '#music' });
    DATA.dramas.forEach((d) => items.push({ group: '影视作品', title: `${d.title} · ${d.en}`, sub: `${d.date} · 饰 ${d.role}`, action: 'drama', value: d.id }));
    DATA.news.forEach((n) => items.push({ group: '最新动态', title: n.title, sub: `${n.date} · ${n.cat}`, action: 'section', value: '#news' }));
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
  function activateSearchItem(index) {
    const item = state.searchResults[index];
    if (!item) return;
    closeSearch();
    if (item.action === 'music') {
      window.setTimeout(() => openMusic(item.value), 120);
    } else if (item.action === 'drama') {
      window.setTimeout(() => openDrama(item.value), 120);
    } else if (item.action === 'gallery') {
      state.galleryFilter = 'all';
      renderGallery();
      const idx = visibleGallery().findIndex((g) => g.id === item.value);
      scrollToSection('#gallery');
      window.setTimeout(() => openLightbox(Math.max(0, idx)), 520);
    } else {
      scrollToSection(item.value);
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
        header.classList.toggle('is-scrolled', y > 24);
        toTop.classList.toggle('is-show', y > 720);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = `${max > 0 ? Math.min(100, (y / max) * 100) : 0}%`;
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

    if ('IntersectionObserver' in window) {
      const navMap = { home: 'home', about: 'home', music: 'music', acting: 'acting', awards: 'awards', gallery: 'gallery', news: 'news', timeline: 'timeline', letters: 'letters' };
      const spy = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const key = navMap[entry.target.id];
          if (!key) return;
          $$('.desktop-nav a').forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${key}`));
        });
      }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
      Object.keys(navMap).forEach((id) => { const el = document.getElementById(id); if (el) spy.observe(el); });
    }
  }

  /* ---------------------------------------------------------
     Global events
     --------------------------------------------------------- */
  function initEvents() {
    // Click delegation
    document.addEventListener('click', (event) => {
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
      const icsBtn = event.target.closest('[data-ics]');
      if (icsBtn) { downloadICS(icsBtn.dataset.ics); return; }

      // floating player
      const playTrackBtn = event.target.closest('[data-play-track]');
      if (playTrackBtn) { playTrack(playTrackBtn.dataset.playTrack); return; }
      if (event.target.closest('#playerToggle')) { togglePlay(); return; }
      if (event.target.closest('#playerPrev')) { stepTrack(-1); return; }
      if (event.target.closest('#playerNext')) { stepTrack(1); return; }
      if (event.target.closest('#playerClose')) { closePlayer(); return; }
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
        renderGallery();
        return;
      }
      const gMore = event.target.closest('[data-gallery-more]');
      if (gMore) {
        renderGallery(false);
        return;
      }
      const gItem = event.target.closest('[data-gallery-index]');
      if (gItem) {
        openLightbox(Number(gItem.dataset.galleryIndex));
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
      if (event.target.closest('#mobileClose')) { closeMobileNav(); return; }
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

    // Gallery relayout when the column count changes
    let galleryResizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(galleryResizeTimer);
      galleryResizeTimer = window.setTimeout(() => {
        if (!DATA.gallery.length) return;
        if (galleryColCount() !== state.galleryCols) renderGallery(true, state.galleryShown || GALLERY_PAGE);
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
        if (!letterOverlay.classList.contains('is-hidden')) { closeLetter(); return; }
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

    // Close modal when clicking on backdrop via data-close-modal already handled.
    // Close mobile nav after link click: allow default anchor scroll after overlay closes.
    $$('#mobileNav nav a').forEach((a) => {
      a.addEventListener('click', (event) => {
        const href = a.getAttribute('href');
        event.preventDefault();
        closeMobileNav();
        if (href && href.startsWith('#') && href.length > 1) {
          window.setTimeout(() => scrollToSection(href), 80);
        }
      });
    });
  }

  /* ---------------------------------------------------------
     Boot
     --------------------------------------------------------- */
  function boot() {
    initLetter();
    renderMusic();
    renderDramas();
    renderGallery();
    renderFeaturedNews();
    renderNews();
    renderOfficialStrip();
    renderFooterLinks();
    renderTimeline();
    initGuestbook();
    initPlayer();
    buildSearchIndex();
    initScrollUI();
    initEvents();
    observeReveals();
    const tickCountdown = () => {
      updateCountdowns();
      window.setTimeout(tickCountdown, 1000 - (Date.now() % 1000) + 12);
    };
    tickCountdown();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
