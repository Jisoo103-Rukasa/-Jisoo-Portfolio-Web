(function () {
  'use strict';
  var D = window.JISOO_FASHION_BRANDS;
  if (!D || !Array.isArray(D.brands)) return;


  var modal = null;
  var state = { brandId: '', sectionKey: '', year: 'all', scrollY: 0, lastFocus: null, lastPhoto: null, lbWasOpen: false };

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function brandById(id) {
    for (var i = 0; i < D.brands.length; i++) if (D.brands[i].id === id) return D.brands[i];
    return null;
  }
  function sectionOf(brand, key) {
    if (!brand) return null;
    for (var i = 0; i < brand.sections.length; i++) if (brand.sections[i].key === key) return brand.sections[i];
    return null;
  }
  function cardOf(id) { return document.querySelector('.brand-card[data-fb-brand="' + id + '"]'); }
  function cardMeta(id, brand) {
    var card = cardOf(id);
    var badge = card && card.querySelector('.brand-badge');
    var since = card && card.querySelector('.brand-since');
    var role = card && card.querySelector('.brand-role');
    return {
      badge: (badge && badge.textContent.trim()) || brand.roleLabel || '',
      since: (since && since.textContent.trim()) || brand.relationshipStart || '',
      role: (role && role.textContent.trim()) || brand.scope || ''
    };
  }
  function currentBrand() { return brandById(state.brandId); }
  function currentSection(brand) { return sectionOf(brand, state.sectionKey) || (brand && brand.sections[0]) || null; }
  function srcOf(p) {
    if (p.licensed && p.thumb && p.img) return { thumb: p.thumb, img: p.img };
    return null;
  }
  function visiblePhotos(camp) {
    return (camp.photos || []).filter(function (p) { return !!srcOf(p); });
  }


  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'fb-modal';
    modal.id = 'fbModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'fbTitle');
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML =
      '<div class="fb-backdrop" data-fb-close></div>' +
      '<div class="fb-panel" role="document">' +
        '<header class="fb-head">' +
          '<div class="fb-head-main">' +
            '<p class="fb-kicker">BRAND ARCHIVE · 品牌影像</p>' +
            '<h2 class="fb-title" id="fbTitle"></h2>' +
            '<p class="fb-meta" data-fb-meta></p>' +
            '<p class="fb-sub" data-fb-sub></p>' +
          '</div>' +
          '<button class="fb-close" type="button" data-fb-close aria-label="关闭品牌影像">×</button>' +
        '</header>' +
        '<div class="fb-tabs" role="tablist" aria-label="影像分区" data-fb-tabs></div>' +
        '<div class="fb-years" role="group" aria-label="按年份筛选" data-fb-years></div>' +
        '<div class="fb-body" data-fb-body tabindex="-1"></div>' +
        '<footer class="fb-foot" data-fb-foot></footer>' +
      '</div>';
    document.body.appendChild(modal);
    return modal;
  }

  function renderHead() {
    var brand = currentBrand();
    if (!brand) return;
    var meta = cardMeta(brand.id, brand);
    modal.querySelector('#fbTitle').textContent = brand.cardName || brand.name;
    modal.querySelector('[data-fb-meta]').innerHTML =
      '<span class="fb-badge">' + esc(meta.badge) + '</span>' +
      (meta.since ? '<span class="fb-since">' + esc(meta.since) + '</span>' : '') +
      (meta.role ? '<span class="fb-role">' + esc(meta.role) + '</span>' : '');
    modal.querySelector('[data-fb-sub]').textContent = '共 ' + brand.totals.total + ' 张影像';
  }

  function renderTabs() {
    var brand = currentBrand();
    if (!brand) return;
    modal.querySelector('[data-fb-tabs]').innerHTML = brand.sections.map(function (s) {
      var on = s.key === state.sectionKey;
      return '<button class="fb-tab' + (on ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + on + '" data-fb-sec="' + esc(s.key) + '">' + esc(s.label) + '<i>' + s.count + '</i></button>';
    }).join('');
  }

  function renderYears() {
    var brand = currentBrand();
    var sec = currentSection(brand);
    if (!brand || !sec) return;
    var counts = {};
    sec.campaigns.forEach(function (c) { counts[c.year] = (counts[c.year] || 0) + c.count; });
    var html = '<button class="fb-chip' + (state.year === 'all' ? ' is-active' : '') + '" type="button" data-fb-year="all" aria-pressed="' + (state.year === 'all') + '">全部<i>' + sec.count + '</i></button>';
    sec.years.forEach(function (y) {
      html += '<button class="fb-chip' + (state.year === y ? ' is-active' : '') + '" type="button" data-fb-year="' + esc(y) + '" aria-pressed="' + (state.year === y) + '">' + esc(y) + '<i>' + (counts[y] || 0) + '</i></button>';
    });
    var box = modal.querySelector('[data-fb-years]');
    box.innerHTML = html;
    box.hidden = sec.years.length < 2; // 只有一年时不堆空筛选项
  }

  function linksHTML(urls, cls) {
    return '<span class="' + cls + '">' + (urls || []).map(function (u, i) {
      return '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">来源' + (urls.length > 1 ? (i + 1) : '') + ' ↗</a>';
    }).join('') + '</span>';
  }

  function thumbHTML(brand, camp, p, idx, total) {
    var src = srcOf(p);
    if (!src) return '';
    var no = (idx + 1 < 10 ? '0' : '') + (idx + 1);
    return '<button class="fb-thumb" type="button" data-fb-photo="' + esc(p.id) + '" data-fb-index="' + (idx + 1) + '" aria-label="查看大图：' + esc((brand.cardName || brand.name) + ' ' + camp.title + ' 第 ' + (idx + 1) + ' 张（共 ' + total + ' 张）') + '">' +
      '<img src="' + esc(src.thumb) + '" alt="' + esc((brand.cardName || brand.name) + ' · ' + camp.title + ' · 第 ' + (idx + 1) + ' 张 · ' + (p.credit || '')) + '"' +
      (p.w ? ' width="' + p.w + '" height="' + p.h + '"' : '') + ' loading="lazy" decoding="async">' +
      '<span class="fb-thumb-no" aria-hidden="true">' + no + '</span>' +
    '</button>';
  }

  function renderBody() {
    var brand = currentBrand();
    var sec = currentSection(brand);
    if (!brand || !sec) return;
    var camps = sec.campaigns.filter(function (c) { return state.year === 'all' || c.year === state.year; });
    var html = '';
    if (sec.note) html += '<p class="fb-sec-note">' + esc(sec.note) + '</p>';
    camps.forEach(function (camp) {
      var photos = visiblePhotos(camp);
      var total = camp.count || (camp.photos || []).length;
      var hidden = Math.max(0, total - photos.length);
      html += '<section class="fb-camp" data-fb-camp="' + esc(camp.id) + '" aria-label="' + esc(camp.title) + '">' +
        '<header class="fb-camp-head">' +
          '<div class="fb-camp-main">' +
            '<p class="fb-camp-meta"><span class="fb-camp-date"' + (camp.dateRaw ? ' title="清单原始日期：' + esc(camp.dateRaw) + '"' : '') + '>' + esc(camp.dateLabel || camp.year) + '</span>' +
              (camp.category ? '<span class="fb-camp-cat">' + esc(camp.category) + '</span>' : '') +
              '<span class="fb-camp-sec">' + esc(camp.section) + '</span></p>' +
            '<h3 class="fb-camp-title">' + esc(camp.title) + '</h3>' +
            (camp.desc ? '<p class="fb-camp-desc">' + esc(camp.desc) + '</p>' : '') +
          '</div>' +
          '<div class="fb-camp-side">' +
            '<span class="fb-camp-count">共 ' + total + ' 张</span>' +
            linksHTML(camp.sources, 'fb-camp-srcs') +
          '</div>' +
        '</header>';
      if (photos.length) {
        html += '<div class="fb-grid">' + photos.map(function (p, i) { return thumbHTML(brand, camp, p, i, photos.length); }).join('') + '</div>';
        if (hidden > 0) {
          html += '<p class="fb-gate-note">另有 ' + hidden + ' 张候选图片授权待核，未公开展示；来源链接见上。</p>';
        }
      } else {
        // 公开版：不生成每张待核照片的空卡，按企划集中显示候选数量 + 去重来源链接
        html += '<div class="fb-gate">' +
          '<p class="fb-gate-title"><b>' + total + '</b> 张候选图片 · 授权待核，未公开展示</p>' +
          '<p class="fb-gate-note">公开部署文件中不含这些候选图片；可通过以下去重后的原始来源查看：</p>' +
          (camp.sources && camp.sources.length ? linksHTML(camp.sources, 'fb-gate-links') : '<span class="fb-gate-nolink">暂无公开来源链接</span>') +
        '</div>';
      }
      html += '</section>';
    });
    if (!camps.length) html += '<p class="fb-empty">该年份暂无影像。</p>';
    var body = modal.querySelector('[data-fb-body]');
    body.innerHTML = html;
    body.scrollTop = 0;
  }

  function renderFoot() {
    var brand = currentBrand();
    if (!brand) return;
    var text = D.rightsNote;
    modal.querySelector('[data-fb-foot]').textContent = text;
  }

  function renderAll() {
    renderHead(); renderTabs(); renderYears(); renderBody(); renderFoot();
  }

  function openBrand(id, trigger) {
    var brand = brandById(id);
    if (!brand) return false;
    ensureModal();
    state.brandId = id;
    state.sectionKey = brand.sections[0].key; // 默认进入「正式品牌广告」
    state.year = 'all';
    state.lastPhoto = null;
    state.scrollY = window.scrollY || window.pageYOffset || 0;
    state.lastFocus = trigger || document.activeElement;
    renderAll();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    modal.dataset.brand = id;
    document.body.classList.add('fb-locked');
    var fbBody = modal.querySelector('[data-fb-body]');
    if (fbBody) fbBody.scrollTop = 0;
    var closeBtn = modal.querySelector('.fb-close');
    if (closeBtn) { try { closeBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    if (fbBody && window.requestAnimationFrame) window.requestAnimationFrame(function () { if (fbBody.scrollTop !== 0 && modal.classList.contains('is-open')) fbBody.scrollTop = 0; });
    return true;
  }

  function closeBrand(opts) {
    if (!modal || !modal.classList.contains('is-open')) return;
    var silent = !!(opts && opts.silent);
    var lb = document.getElementById('lightbox');
    if (lb && lb.classList.contains('is-open')) {
      var lbClose = document.getElementById('lbClose');
      if (lbClose) lbClose.click();
    }
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modal.dataset.brand = '';
    document.body.classList.remove('fb-locked');
    if (lb && lb.classList.contains('is-open')) document.body.classList.add('is-locked');
    if (silent) { state.lastFocus = null; state.brandId = ''; return; }
    try { window.scrollTo({ top: state.scrollY || 0, left: 0, behavior: 'instant' }); }
    catch (e) { window.scrollTo(0, state.scrollY || 0); }
    var f = state.lastFocus;
    if (!f || !document.contains(f) || !f.getClientRects().length) f = document.querySelector('.brand-card[data-fb-brand="' + state.brandId + '"] .brand-card-open');
    if (f && f.focus) { try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    state.lastFocus = null;
    state.brandId = '';
  }

  function switchSection(key) {
    var brand = currentBrand();
    if (!brand || !sectionOf(brand, key)) return;
    state.sectionKey = key;
    state.year = 'all';
    renderTabs(); renderYears(); renderBody();
    var tab = modal.querySelector('.fb-tab.is-active');
    if (tab) { try { tab.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  function switchYear(y) {
    state.year = y;
    renderYears(); renderBody();
    var chip = modal.querySelector('.fb-chip.is-active');
    if (chip) { try { chip.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  function openLightboxFor(btn) {
    var campEl = btn.closest ? btn.closest('[data-fb-camp]') : null;
    if (!campEl) return;
    var brand = currentBrand();
    var sec = currentSection(brand);
    if (!brand || !sec) return;
    var campId = campEl.getAttribute('data-fb-camp');
    var camp = null;
    for (var i = 0; i < sec.campaigns.length; i++) if (sec.campaigns[i].id === campId) { camp = sec.campaigns[i]; break; }
    if (!camp) return;
    var photos = visiblePhotos(camp);
    var pid = btn.getAttribute('data-fb-photo');
    var idx = -1;
    for (var j = 0; j < photos.length; j++) if (photos[j].id === pid) { idx = j; break; }
    if (idx < 0) return;
    var brandName = brand.cardName || brand.name;
    var total = photos.length;
    var items = photos.map(function (p, k) {
      var src = srcOf(p);
      return {
        img: src.img, brandPhoto: true,
        title: brandName + ' · ' + camp.title + ' · 第 ' + (k + 1) + ' / ' + total + ' 张',
        credit: brandName + ' · ' + camp.title + ' · 第 ' + (k + 1) + ' / ' + total + ' 张' + (p.credit ? ' · ' + p.credit : '')
      };
    });
    state.lastPhoto = btn;
    var lb = window.JISOO_ARCHIVE_LIGHTBOX;
    if (lb && typeof lb.open === 'function') { state.lbWasOpen = true; lb.open(items, idx); }
  }

  function focusables() {
    if (!modal) return [];
    var panel = modal.querySelector('.fb-panel');
    if (!panel) return [];
    return Array.prototype.slice.call(panel.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')).filter(function (el) {
      return el.getClientRects().length > 0 && !el.disabled && el.getAttribute('aria-hidden') !== 'true';
    });
  }

  function onKeydown(e) {
    if (!modal || !modal.classList.contains('is-open')) return;
    var lb = document.getElementById('lightbox');
    var lbOpen = !!(lb && lb.classList.contains('is-open'));
    if (e.key === 'Escape') {
      if (lbOpen) return; // 灯箱由 app.js 先关；关灯箱后焦点回到原缩略图
      e.preventDefault();
      closeBrand();
      return;
    }
    if (e.key === 'Tab') {
      var list = focusables();
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      var active = document.activeElement;
      if (e.shiftKey && (active === first || !modal.contains(active))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    }
  }

  function bindGlobal() {
    if (window.__FB_BOUND) return;
    window.__FB_BOUND = true;
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var openBtn = t.closest('[data-fb-open]');
      if (openBtn) { e.preventDefault(); openBrand(openBtn.getAttribute('data-fb-open'), openBtn); return; }
      if (!modal || !modal.classList.contains('is-open')) return;
      if (t.closest('[data-fb-close]')) { e.preventDefault(); closeBrand(); return; }
      var tab = t.closest('[data-fb-sec]');
      if (tab) { e.preventDefault(); switchSection(tab.getAttribute('data-fb-sec')); return; }
      var chip = t.closest('[data-fb-year]');
      if (chip) { e.preventDefault(); switchYear(chip.getAttribute('data-fb-year')); return; }
      var ph = t.closest('[data-fb-photo]');
      if (ph) { e.preventDefault(); openLightboxFor(ph); return; }
    });
    document.addEventListener('keydown', onKeydown);

    // 灯箱关闭后：焦点回到刚才点开的缩略图（保持图集滚动位置不变）
    var lbEl = document.getElementById('lightbox');
    if (lbEl && typeof MutationObserver !== 'undefined') {
      state.lbWasOpen = lbEl.classList.contains('is-open');
      new MutationObserver(function () {
        var open = lbEl.classList.contains('is-open');
        if (state.lbWasOpen && !open) {
          var ph = state.lastPhoto;
          if (ph && document.contains(ph)) { try { ph.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
          state.lastPhoto = null;
        }
        state.lbWasOpen = open;
      }).observe(lbEl, { attributes: true, attributeFilter: ['class'] });
    }
    // 软导航替换 <main> 离开时尚页：静默关闭图集（不恢复滚动/焦点，避免影响新页面）
    var mainEl = document.getElementById('main');
    if (mainEl && typeof MutationObserver !== 'undefined') {
      new MutationObserver(function () {
        if (modal && modal.classList.contains('is-open') && !document.querySelector('#fashion')) closeBrand({ silent: true });
      }).observe(mainEl, { childList: true });
    }
  }

  bindGlobal();

  window.JISOO_FASHION_BRANDS_OPEN = function (id) { return openBrand(id); };
  window.JISOO_FASHION_BRANDS_CLOSE = function () { closeBrand(); };
  window.JISOO_FASHION_BRANDS_STATE = function () {
    var brand = currentBrand();
    var sec = currentSection(brand);
    var body = modal ? modal.querySelector('[data-fb-body]') : null;
    var camps = sec ? sec.campaigns.filter(function (c) { return state.year === 'all' || c.year === state.year; }) : [];
    return {
      open: !!(modal && modal.classList.contains('is-open')),
      brand: state.brandId, section: state.sectionKey, year: state.year,
      campaigns: camps.length,
      photos: camps.reduce(function (n, c) { return n + visiblePhotos(c).length; }, 0),
      candidates: camps.reduce(function (n, c) { return n + (c.count || 0); }, 0),
      bodyScrollTop: body ? Math.round(body.scrollTop) : 0,
      locked: document.body.classList.contains('fb-locked')
    };
  };
})();
