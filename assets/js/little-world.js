/* =========================================================
   JISOO ARCHIVE · 智秀的小宇宙 / JISOO'S LITTLE WORLD（画报页内独立档案）
   ---------------------------------------------------------
   · 数据源：assets/js/little-world-data.js → window.JISOO_LITTLE_WORLD
   · 入口卡片为画报页静态节点（data-lw-open="dalgom|shumon"）；点击在当前页打开档案弹窗
   · 弹窗内容按需渲染：简介 / 事实 / 故事 / 分类图集（缩略图懒加载）/ 说明 / 资料来源
   · 点击缩略图复用画报灯箱（window.JISOO_ARCHIVE_LIGHTBOX.open）：当前档案内左右翻页、
     手机滑动、图片序号、关闭、保存原图；月熊与小灰尘各自独立图集，不串图
   · 仅服务画报页 littleWorld 板块与 #lwModal；不改画报瀑布流、筛选与其它页面
   ========================================================= */
(function () {
  'use strict';
  var D = window.JISOO_LITTLE_WORLD;
  if (!D || !Array.isArray(D.entries)) return;

  var modal = document.getElementById('lwModal');
  var body = document.getElementById('lwModalBody');
  if (!modal || !body) return;

  var state = { entryId: '', scrollY: 0, lastFocus: null };
  var flatCache = {};

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function entryById(id) {
    for (var i = 0; i < D.entries.length; i++) if (D.entries[i].id === id) return D.entries[i];
    return null;
  }
  function isDupNum(sub) { return /^\d+\s*\/\s*\d+$/.test(String(sub || '')); }
  function captionTitle(it) { return it.title + (isDupNum(it.sub) ? ' ' + it.sub : ''); }
  function captionSub(it) {
    return [isDupNum(it.sub) ? '' : (it.sub || ''), it.date || ''].filter(Boolean).join(' · ');
  }
  function flatOf(entry) {
    if (flatCache[entry.id]) return flatCache[entry.id];
    var list = [];
    entry.groups.forEach(function (g) {
      g.items.forEach(function (it) {
        list.push({
          id: it.id, group: g.label, item: it,
          img: it.img, title: entry.name + ' · ' + captionTitle(it),
          credit: (it.credit || entry.name) + ' · ' + it.date + (it.dateNote ? '（' + it.dateNote + '）' : '') + ' · ' + g.label
        });
      });
    });
    flatCache[entry.id] = list;
    return list;
  }
  function factHTML(f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }
  function thumbHTML(entry, it, index) {
    var alpha = it.alpha || /官方透明PNG/.test(it.category || '') || /official_character_png\//.test(it.rel || '');
    var sub = captionSub(it);
    return '<button class="lw-thumb' + (alpha ? ' lw-thumb--alpha' : '') + '" type="button" data-lw-img="' + esc(it.id) + '" data-lw-index="' + index + '" aria-label="查看大图：' + esc(captionTitle(it)) + '">' +
      '<img src="' + esc(it.thumb) + '" alt="' + esc(entry.name + ' · ' + captionTitle(it)) + '" width="' + (it.w || '') + '" height="' + (it.h || '') + '" loading="lazy" decoding="async">' +
      '<span class="lw-thumb-cap"><b>' + esc(captionTitle(it)) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
    '</button>';
  }
  function modalHTML(entry) {
    var flat = flatOf(entry);
    var idxMap = {};
    flat.forEach(function (x, i) { idxMap[x.id] = i; });
    var rep = entry.rep || {};
    var html = '<header class="lw-profile">' +
      '<div class="lw-profile-media' + (rep.transparent ? ' is-alpha' : '') + '"><img src="' + esc(rep.img) + '" alt="' + esc(entry.name + ' ' + entry.en) + '" width="' + (rep.w || '') + '" height="' + (rep.h || '') + '" decoding="async"></div>' +
      '<div class="lw-profile-copy">' +
        '<p class="lw-profile-badge">' + esc(entry.badge || '') + '</p>' +
        '<h2 class="lw-profile-name" id="lwModalTitle">' + esc(entry.name) + ' <small>' + esc(entry.en) + (entry.kr ? ' · ' + esc(entry.kr) : '') + '</small></h2>' +
        '<p class="lw-profile-tag">' + esc(entry.tagline || '') + '</p>' +
      '</div>' +
    '</header>' +
    '<div class="lw-profile-info">' +
      '<p class="lw-profile-intro">' + esc(entry.intro || '') + '</p>' +
      '<dl class="lw-facts">' + (entry.facts || []).map(factHTML).join('') + '</dl>' +
    '</div>';

    (entry.sections || []).forEach(function (sec) {
      html += '<section class="lw-block"><h3 class="lw-block-title">' + esc(sec.title) + ' <i>' + esc(sec.en || '') + '</i></h3>' +
        (sec.paragraphs || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</section>';
    });

    entry.groups.forEach(function (g) {
      html += '<section class="lw-block lw-group" data-lw-group="' + esc(g.key) + '">' +
        '<h3 class="lw-block-title">' + esc(g.label) + ' <i>' + esc(g.en || '') + '</i><small>' + g.items.length + ' 张</small></h3>' +
        (g.desc ? '<p class="lw-group-desc">' + esc(g.desc) + '</p>' : '') +
        '<div class="lw-thumbs">' + g.items.map(function (it) { return thumbHTML(entry, it, idxMap[it.id]); }).join('') + '</div>' +
      '</section>';
    });

    if ((entry.notes || []).length) {
      html += '<section class="lw-block lw-notes"><h3 class="lw-block-title">档案说明 <i>NOTES</i></h3><ul>' +
        entry.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></section>';
    }

    html += '<section class="lw-block lw-sources"><h3 class="lw-block-title">资料来源 <i>SOURCES</i></h3><ul>' +
      (entry.sources || []).map(function (s) {
        return '<li><span>' + esc(s[0]) + '</span>' + (s[1] ? '<a href="' + esc(s[1]) + '" target="_blank" rel="noopener noreferrer">来源链接 ↗</a>' : '') + '</li>';
      }).join('') + '</ul>' +
      '<p class="lw-rights">' + esc(D.rightsNote || '素材来自公开网页与官方渠道，版权归原权利人所有；仅作非商业粉丝档案展示。') + '</p></section>';
    return html;
  }

  function openModal(id, trigger) {
    var entry = entryById(id);
    if (!entry) return false;
    state.entryId = id;
    state.scrollY = window.scrollY || window.pageYOffset || 0;
    state.lastFocus = trigger || document.activeElement;
    body.innerHTML = modalHTML(entry);
    modal.dataset.lwEntry = id;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lw-locked');
    var closeBtn = modal.querySelector('.lw-modal-close');
    if (closeBtn) { try { closeBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    var scroller = body;
    if (scroller) scroller.scrollTop = 0;
    return true;
  }
  function closeModal() {
    if (!modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modal.dataset.lwEntry = '';
    state.entryId = '';
    document.body.classList.remove('lw-locked');
    // 若灯箱仍开着（例如点遮罩时），保持滚动锁定由灯箱负责
    if (document.getElementById('lightbox') && document.getElementById('lightbox').classList.contains('is-open')) {
      document.body.classList.add('is-locked');
    }
    window.scrollTo(0, state.scrollY || 0);
    if (state.lastFocus && state.lastFocus.focus) { try { state.lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    state.lastFocus = null;
  }
  function openLightboxFor(btn) {
    var entry = entryById(state.entryId);
    if (!entry) return;
    var idx = Number(btn.getAttribute('data-lw-index'));
    var flat = flatOf(entry);
    if (!isFinite(idx) || idx < 0 || idx >= flat.length) {
      var id = btn.getAttribute('data-lw-img');
      idx = flat.findIndex(function (x) { return x.id === id; });
    }
    if (idx < 0) return;
    var lb = window.JISOO_ARCHIVE_LIGHTBOX;
    if (lb && typeof lb.open === 'function') lb.open(flat, idx);
  }

  if (!window.__LW_BOUND) {
    window.__LW_BOUND = true;
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var openBtn = t.closest('[data-lw-open]');
      if (openBtn) { openModal(openBtn.getAttribute('data-lw-open'), openBtn); return; }
      var thumb = t.closest('[data-lw-img]');
      if (thumb) { openLightboxFor(thumb); return; }
      if (t.closest('[data-lw-close]')) { closeModal(); return; }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        // 灯箱优先由 app.js 关闭；灯箱开着时不关闭档案弹窗
        var lb = document.getElementById('lightbox');
        if (lb && lb.classList.contains('is-open')) return;
        if (modal.classList.contains('is-open')) { closeModal(); return; }
      }
      if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.closest) {
        var card = e.target.closest('[data-lw-open]');
        if (card && e.target === card) { e.preventDefault(); openModal(card.getAttribute('data-lw-open'), card); }
      }
    });
    // 图片加载失败：隐藏破图（保留原始比例布局不塌陷）
    document.addEventListener('error', function (e) {
      var img = e.target;
      if (!img || img.tagName !== 'IMG') return;
      if (img.closest && img.closest('.lw-thumb, .lw-profile-media')) img.classList.add('is-broken');
    }, true);
    // 软导航替换 <main> 时若档案弹窗仍开着：关闭并解除滚动锁定
    var mainEl = document.getElementById('main');
    if (mainEl && typeof MutationObserver !== 'undefined') {
      new MutationObserver(function () {
        if (modal.classList.contains('is-open') && !document.getElementById('littleWorld')) {
          modal.classList.remove('is-open');
          modal.setAttribute('aria-hidden', 'true');
          modal.dataset.lwEntry = '';
          state.entryId = '';
          document.body.classList.remove('lw-locked');
        }
      }).observe(mainEl, { childList: true });
    }
  }

  window.JISOO_LITTLE_WORLD_OPEN = function (id) { return openModal(id); };
  window.JISOO_LITTLE_WORLD_CLOSE = closeModal;
  window.JISOO_LITTLE_WORLD_STATE = function () {
    var entry = entryById(state.entryId);
    return { open: modal.classList.contains('is-open'), entry: state.entryId, images: entry ? flatOf(entry).length : 0, locked: document.body.classList.contains('lw-locked') };
  };
})();
