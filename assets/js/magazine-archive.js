/* =========================================================
   JISOO ARCHIVE · 杂志档案页（v2.1 视觉优化）
   数据源：assets/js/magazine-archive-data.js → window.JISOO_MAGAZINE_ARCHIVE
   仅服务 magazine.html；不改动其他页面逻辑、样式与动画。
   规则：所有刊期 / 图片为候选（needs_review），未核实不计入「已核实」统计。
   v2.1：列表卡片层级优化；详情改为「左封面 + 版本切换 / 右详情·内页·访谈」双栏
         （手机纵向堆叠）；灯箱合并封面与内页为同一图集（跨区连续翻页）、
         支持触屏滑动与保存图片，打开位置对应所点图片。
   ========================================================= */
(function () {
  'use strict';
  var D = window.JISOO_MAGAZINE_ARCHIVE;
  if (!D || !Array.isArray(D.issues)) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
  };
  var grid = $('#mzGrid');
  if (!grid) return;

  var SCOPE_LABEL = { solo: '个人专题', duo: '双人专题', group: '团体专题', unknown: '待确认专题' };
  var FORMAT_LABEL = { print_cover: '纸本封面', digital_cover: '数字封面', supplement: '别册 / 副刊', special: '专刊 / 特刊', editorial_only: '内页画报' };
  var FORMAT_FILTERS = [
    { key: 'all', label: '全部形态' },
    { key: 'print_cover', label: '纸本封面' },
    { key: 'digital_cover', label: '数字封面' },
    { key: 'special', label: '专刊 / 特刊' },
    { key: 'editorial_only', label: '内页画报' }
  ];
  var SCOPES = [
    { key: 'all', label: '全部' },
    { key: 'solo', label: '个人专题' },
    { key: 'duo', label: '双人专题' },
    { key: 'group', label: '团体专题' }
  ];

  var state = { scope: 'all', format: 'all', year: 'all', pub: 'all', sort: 'desc', shown: 24 };
  var PAGE = 24;
  var issues = D.issues.slice();
  var assetIndex = {};
  issues.forEach(function (it) { (it.assets || []).forEach(function (a) { assetIndex[a.id] = a; }); });

  // ---------- 基础计算 ----------
  function periodText(it) {
    if (!it.issueYear) return it.issueLabel || it.displayTitle;
    var parts = [it.issueYear + ' 年'];
    if (it.issueMonth) parts.push(it.issueMonth + ' 月刊');
    else if (it.issueSeason) parts.push(it.issueSeason + '刊');
    if (it.volumeOrNumber) parts.push(it.volumeOrNumber);
    return parts.join(' ');
  }
  function sortKey(it) {
    var seasonRank = { '春季': 3, '夏季': 6, '秋季': 9, '冬季': 12 }[it.issueSeason] || 0;
    return (it.issueYear || 0) * 10000 + (it.issueMonth || seasonRank) * 100;
  }
  function filtered() {
    var list = issues.filter(function (it) {
      if (state.scope !== 'all' && it.peopleScope !== state.scope) return false;
      if (state.format !== 'all') {
        if (state.format === 'special') { if (it.format !== 'special' && it.format !== 'supplement') return false; }
        else if (it.format !== state.format) return false;
      }
      if (state.year !== 'all' && String(it.issueYear) !== state.year) return false;
      if (state.pub !== 'all' && it.publication !== state.pub) return false;
      return true;
    });
    list.sort(function (a, b) {
      var d = sortKey(b) - sortKey(a) || String(b.issueId).localeCompare(String(a.issueId));
      return state.sort === 'desc' ? d : -d;
    });
    return list;
  }
  function coverAssetList(it) {
    return (it.variants || []).map(function (v) { return assetIndex[v.imageId]; }).filter(Boolean);
  }
  function editorialAssetList(it) {
    return (it.assets || []).filter(function (a) { return a.role === 'editorial'; });
  }
  // 灯箱图集：同一期的全部封面候选 + 全部内页候选，顺序为「封面 → 内页」
  function galleryList(it) {
    return coverAssetList(it).concat(editorialAssetList(it));
  }
  function repAsset(it) {
    var g = galleryList(it);
    return g[0] || null;
  }
  function variantLabel(it, assetId) {
    var covers = coverAssetList(it);
    var i = covers.findIndex(function (a) { return a.id === assetId; });
    if (i < 0) return '';
    if (covers.length > 1) return '封面 ' + String.fromCharCode(65 + (i % 26));
    return '封面候选';
  }

  // ---------- 顶部统计 ----------
  function renderStats() {
    var box = $('#mzStats');
    if (!box) return;
    var s = D.stats || {};
    var sc = s.scope || {};
    box.innerHTML =
      '<span class="mz-stat-verified">已核实刊期 <b>0</b>期（个人 0 · 双人 0 · 团体 0）</span>' +
      '<span class="mz-stat-verified">已核实封面 <b>0</b>款</span>' +
      '<span class="mz-stat-sep" aria-hidden="true"></span>' +
      '<span>候选待核实刊期 <b>' + issues.length + '</b>期（个人 ' + (sc.solo || 0) + ' · 双人 ' + (sc.duo || 0) + ' · 团体 ' + (sc.group || 0) + ' · 待确认 ' + (sc.unknown || 0) + '）</span>' +
      '<span>封面候选 <b>' + (s.coverCandidates || 0) + '</b>款</span>' +
      '<span>内页候选 <b>' + (s.editorialCandidates || 0) + '</b>张</span>' +
      '<span>访谈 <b>' + (s.interviews || 0) + '</b>篇</span>';
  }

  // ---------- 筛选控件 ----------
  function renderControls() {
    var scopeBox = $('#mzScope');
    if (scopeBox) {
      var scCount = { all: issues.length, solo: 0, duo: 0, group: 0 };
      issues.forEach(function (it) { if (scCount[it.peopleScope] != null) scCount[it.peopleScope]++; });
      scopeBox.innerHTML = SCOPES.map(function (s) {
        return '<button class="chip chip--sm' + (state.scope === s.key ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (state.scope === s.key) + '" data-mz-scope="' + s.key + '">' + s.label + '<i>' + (scCount[s.key] || 0) + '</i></button>';
      }).join('');
    }
    var fmtBox = $('#mzFormat');
    if (fmtBox) {
      var fCount = { all: issues.length, print_cover: 0, digital_cover: 0, special: 0, editorial_only: 0 };
      issues.forEach(function (it) {
        if (it.format === 'special' || it.format === 'supplement') fCount.special++;
        else if (fCount[it.format] != null) fCount[it.format]++;
      });
      fmtBox.innerHTML = FORMAT_FILTERS.map(function (f) {
        return '<button class="chip chip--sm' + (state.format === f.key ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (state.format === f.key) + '" data-mz-format="' + f.key + '">' + f.label + '<i>' + (fCount[f.key] || 0) + '</i></button>';
      }).join('');
    }
    var yearsBox = $('#mzYears');
    if (yearsBox) {
      var yCount = {};
      issues.forEach(function (it) { if (it.issueYear) yCount[it.issueYear] = (yCount[it.issueYear] || 0) + 1; });
      var years = Object.keys(yCount).map(Number).sort(function (a, b) { return a - b; });
      yearsBox.innerHTML = '<button class="chip chip--sm' + (state.year === 'all' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (state.year === 'all') + '" data-mz-year="all">全部年份<i>' + issues.length + '</i></button>' +
        years.map(function (y) {
          return '<button class="chip chip--sm' + (String(state.year) === String(y) ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (String(state.year) === String(y)) + '" data-mz-year="' + y + '">' + y + '<i>' + yCount[y] + '</i></button>';
        }).join('');
    }
    var sel = $('#mzPublication');
    if (sel) {
      var pCount = {};
      issues.forEach(function (it) { var k = it.publication || '未识别刊名'; pCount[k] = (pCount[k] || 0) + 1; });
      var pubs = Object.keys(pCount).sort(function (a, b) { return pCount[b] - pCount[a] || a.localeCompare(b); });
      sel.innerHTML = '<option value="all">全部刊名（' + issues.length + '）</option>' + pubs.map(function (p) {
        return '<option value="' + esc(p) + '">' + esc(p) + '（' + pCount[p] + '）</option>';
      }).join('');
      sel.value = state.pub;
    }
    var sortBtn = $('#mzSort');
    if (sortBtn) sortBtn.textContent = state.sort === 'desc' ? '最新刊期优先 ▾' : '最早刊期优先 ▴';
  }

  // ---------- 卡片（v2.1 层级：专题·形态 → 刊名刊期 → 候选数量 → 标签/查看） ----------
  function cardHTML(it) {
    var a = repAsset(it);
    var hasCover = it.variants && it.variants.length > 0;
    var tag = hasCover ? (FORMAT_LABEL[it.format] || '封面') : '内页画报';
    var metaLine = (SCOPE_LABEL[it.peopleScope] || '待确认专题') + ' · ' + tag;
    var facts = '封面候选 <b>' + it.counts.coverCandidates + '</b> 款 · 内页候选 <b>' + it.counts.editorialCandidates + '</b> 张' + (it.counts.interviews ? ' · 访谈 <b>' + it.counts.interviews + '</b> 篇' : '');
    var tags = ['封面', '内页'].concat(it.counts.interviews ? ['访谈'] : []).join(' · ');
    var img = a
      ? '<span class="mz-cover-frame"><img src="' + esc(a.thumb) + '" alt="' + esc(it.displayTitle) + ' 候选图片" loading="lazy" decoding="async" data-mz-fallback></span>' +
        (hasCover ? '' : '<span class="mz-cover-tag">内页画报</span>') +
        '<span class="mz-cover-format">待核实候选</span>'
      : '<span class="mz-cover-tag">' + esc(tag) + '</span>';
    return '<article class="mz-card" data-mz-card="' + esc(it.issueId) + '">' +
      '<button class="mz-cover" type="button" data-mz-open="' + esc(it.issueId) + '" aria-label="查看 ' + esc(it.displayTitle) + ' 的候选封面、内页与访谈">' + img + '</button>' +
      '<div class="mz-body">' +
        '<div class="mz-pub">' + esc(metaLine) + '</div>' +
        '<h3 class="mz-title">' + esc(it.displayTitle) + '</h3>' +
        '<p class="mz-facts">' + facts + '</p>' +
        '<div class="mz-card-foot"><span class="mz-tags">' + esc(tags) + '</span><button class="mz-open" type="button" data-mz-open="' + esc(it.issueId) + '">查看本期 <i aria-hidden="true">↗</i></button></div>' +
      '</div>' +
    '</article>';
  }

  function renderGrid() {
    var list = filtered();
    var shown = Math.min(state.shown, list.length);
    if (!list.length) {
      grid.innerHTML = '<div class="mz-empty">这个筛选条件下没有候选刊期，试试切换年份、专题或刊名。</div>';
    } else {
      grid.innerHTML = list.slice(0, shown).map(cardHTML).join('');
    }
    var more = $('#mzMore');
    if (more) {
      if (list.length > shown) {
        more.innerHTML = '<p>已显示 ' + shown + ' / ' + list.length + ' 期候选</p><button class="btn btn--ghost btn--sm" type="button" data-mz-more>加载更多（还有 ' + (list.length - shown) + ' 期）</button>';
      } else if (list.length) {
        more.innerHTML = '<p>共 ' + list.length + ' 期候选，已全部显示</p>';
      } else more.innerHTML = '';
    }
  }

  function renderAll() { renderControls(); renderGrid(); }

  // ---------- 详情弹层（v2.1：左封面+版本切换 / 右详情·内页·访谈） ----------
  var modal = null, lb = null, lastFocus = null;
  var detailState = { issueId: '', heroAssetId: '', heroIndex: 0 };

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'mz-modal';
    modal.id = 'mzModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = '<div class="mz-panel" role="document"><button class="mz-close" type="button" data-mz-close aria-label="关闭详情">×</button><div class="mz-detail" id="mzPanelBody"></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) { closeModal(); return; }
      if (e.target.closest('[data-mz-close]')) { closeModal(); return; }
      var hero = e.target.closest('[data-mz-hero]');
      if (hero) { openLightbox(detailState.heroIndex); return; }
      var ver = e.target.closest('[data-mz-ver]');
      if (ver) { setHero(ver.getAttribute('data-mz-ver')); return; }
      var thumb = e.target.closest('[data-mz-lb-index]');
      if (thumb) { openLightbox(Number(thumb.getAttribute('data-mz-lb-index'))); }
    });
    return modal;
  }

  function currentIssue() {
    return issues.filter(function (x) { return x.issueId === detailState.issueId; })[0] || null;
  }
  function setHero(assetId) {
    var it = currentIssue();
    if (!it) return;
    var g = galleryList(it);
    var idx = g.findIndex(function (a) { return a.id === assetId; });
    if (idx < 0) return;
    detailState.heroAssetId = assetId;
    detailState.heroIndex = idx;
    var img = $('#mzHeroImg', modal);
    if (img) { img.src = g[idx].thumb; img.alt = it.displayTitle + ' 候选图'; }
    $$('[data-mz-ver]', modal).forEach(function (b) {
      var on = b.getAttribute('data-mz-ver') === assetId;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function thumbHTML(a, idx, tag) {
    return '<button class="mz-thumb" type="button" data-mz-lb-index="' + idx + '" aria-label="查看 ' + esc(a.id) + ' 原图"><img src="' + esc(a.thumb) + '" alt="' + esc(a.id) + ' 候选图" loading="lazy" decoding="async">' + (tag ? '<span class="mz-thumb-tag">' + esc(tag) + '</span>' : '') + '</button>';
  }

  function openDetail(issueId) {
    var it = issues.filter(function (x) { return x.issueId === issueId; })[0];
    if (!it) return;
    lastFocus = document.activeElement;
    var m = ensureModal();
    var covers = coverAssetList(it);
    var eds = editorialAssetList(it);
    var g = galleryList(it);
    detailState.issueId = issueId;
    detailState.heroAssetId = g.length ? g[0].id : '';
    detailState.heroIndex = 0;

    // 顶部信息（桌面在右栏顶部；手机在大封面之前）
    var metaLine = [it.publication || '刊名待核实', it.editionRegion, FORMAT_LABEL[it.format] || it.format, SCOPE_LABEL[it.peopleScope] || '待确认专题'].filter(Boolean).join(' · ');
    var lead = it.reviewNote || (periodText(it) + '；' + (it.counts.coverCandidates ? '封面候选 ' + it.counts.coverCandidates + ' 款' : '未发现独立封面候选') + '，内页候选 ' + it.counts.editorialCandidates + ' 张' + (it.counts.interviews ? '，访谈 ' + it.counts.interviews + ' 篇' : '') + '。');

    var html = '';
    html += '<div class="mz-detail-head">' +
      '<div class="mz-pub">' + esc(metaLine) + '</div>' +
      '<h3 class="mz-panel-title" id="mzPanelTitle">' + esc(it.displayTitle) + '</h3>' +
      '<p class="mz-lead">' + esc(lead) + '</p>' +
    '</div>';

    // 左栏 / 手机上半：完整大封面 + 版本切换
    html += '<div class="mz-detail-media">';
    if (g.length) {
      var hero = g[0];
      html += '<button class="mz-hero" type="button" data-mz-hero aria-label="查看 ' + esc(it.displayTitle) + ' 大图（可在封面与内页间连续翻看）">' +
        '<img id="mzHeroImg" src="' + esc(hero.thumb) + '" alt="' + esc(it.displayTitle) + ' 候选图" decoding="async">' +
        (covers.length ? '' : '<span class="mz-cover-tag">内页画报</span>') +
        '<span class="mz-hero-hint">点击查看大图 · 可连续翻看全部封面与内页</span>' +
      '</button>';
      if (covers.length) {
        html += '<div class="mz-versions" role="group" aria-label="封面候选版本切换">' + covers.map(function (a, i) {
          var label = variantLabel(it, a.id);
          return '<button class="mz-ver' + (i === 0 ? ' is-active' : '') + '" type="button" data-mz-ver="' + esc(a.id) + '" aria-pressed="' + (i === 0) + '">' +
            '<span class="mz-ver-img"><img src="' + esc(a.thumb) + '" alt="' + esc(label) + '" loading="lazy" decoding="async"></span>' +
            '<span class="mz-ver-label">' + esc(label) + '</span></button>';
        }).join('') + '</div>';
        html += '<p class="mz-versions-note">候选封面 ' + covers.length + ' 款（已核实 0 款）· 点击版本切换预览，点击大图查看完整封面；不同裁切不另算新封面，版式待对照原刊核实。</p>';
      } else {
        html += '<p class="mz-versions-note">未发现独立封面候选图；本期仅以编辑内页呈现（已标注「内页画报」，不冒称封面）。</p>';
      }
    } else {
      html += '<p class="mz-none">本期暂无可展示的候选图片。</p>';
    }
    html += '</div>';

    // 右栏 / 手机下半：原有详情、内页、访谈、来源
    html += '<div class="mz-detail-body">';
    var meta = [
      ['刊期', periodText(it) + (it.issueSeason && it.issueMonth ? ' · ' + it.issueSeason : '')],
      ['专题范围', SCOPE_LABEL[it.peopleScope] || '待确认'],
      ['出版形态', (FORMAT_LABEL[it.format] || it.format) + '（候选）'],
      ['别名 / 合并标签', (it.aliases || []).filter(function (a) { return a !== it.displayTitle; }).join('；') || '—'],
      ['同组拍摄关联', (it.relatedIssues && it.relatedIssues.length) ? it.relatedIssues.join('、') : '无（独立刊期）'],
      ['核实状态', '待核实候选（来源 / 版次 / 授权待核）']
    ];
    html += '<dl class="mz-meta">' + meta.map(function (kv) { return '<div><dt>' + esc(kv[0]) + '</dt><dd>' + esc(kv[1]) + '</dd></div>'; }).join('') + '</dl>';

    // 编辑内页（灯箱索引接着封面之后，跨区连续翻页）
    html += '<section class="mz-sec"><h4 class="mz-sec-title">编辑内页 <i>EDITORIAL</i><small>' + (eds.length ? '内页候选 ' + eds.length + ' 张' : '暂无') + '</small></h4>';
    if (eds.length) {
      html += '<div class="mz-thumbs">' + eds.map(function (a) {
        var gi = g.findIndex(function (x) { return x.id === a.id; });
        return thumbHTML(a, gi, a.roleReview === 'group_editorial_review' ? '团体待核' : '');
      }).join('') + '</div>';
      if (eds.some(function (a) { return a.roleReview === 'group_editorial_review'; })) {
        html += '<p class="mz-none">标「团体待核」的早期画报人物与版本尚待核验，不单独计为个人封面或已核实内页。</p>';
      }
    } else {
      html += '<p class="mz-none">本期暂无可展示的内页候选图。</p>';
    }
    html += '</section>';

    // 访谈
    html += '<section class="mz-sec"><h4 class="mz-sec-title">访谈与报道 <i>INTERVIEWS</i><small>' + ((it.interviews || []).length ? '已整理 ' + it.interviews.length + ' 条' : '暂无已核实访谈') + '</small></h4>';
    if ((it.interviews || []).length) {
      html += it.interviews.map(function (iv) {
        return '<div class="mz-iv"><div class="mz-iv-top">' + esc(iv.sourceType || '访谈') + '<span>' + esc(iv.language === 'zh-Hant' ? '繁体中文原文' : '中文原创概述') + '</span></div>' +
          '<p>' + esc(iv.summaryZh || '') + '</p>' +
          (iv.note ? '<p class="mz-iv-note">' + esc(iv.note) + '</p>' : '') +
          (iv.url ? '<a href="' + esc(iv.url) + '" target="_blank" rel="noopener noreferrer">阅读原文 ↗</a>' : '') + '</div>';
      }).join('');
    } else {
      html += '<p class="mz-none">本期暂无已整理访谈；没有原文链接的条目不会显示「查看原文」入口。</p>';
    }
    html += '</section>';

    // 来源
    if ((it.sourceLinks || []).length || (it.legacyIds || []).length) {
      html += '<section class="mz-sec"><h4 class="mz-sec-title">核对来源 <i>SOURCES</i></h4><div class="mz-src-list">';
      (it.sourceLinks || []).forEach(function (u) { html += '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(u) + '</a>'; });
      if ((it.legacyIds || []).length) html += '<span>旧微博帖 ID（legacy）：' + esc(it.legacyIds.join('、')) + '</span>';
      html += '</div></section>';
    }
    html += '<p class="mz-panel-foot">以上封面、内页均为候选素材：图源与转载授权尚未逐项核实，版权归原杂志与原权利人所有；核实原刊与授权后再上线，不自动发布。</p>';
    html += '</div>';

    $('#mzPanelBody', m).innerHTML = html;
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    var panel = $('.mz-panel', m);
    if (panel) panel.scrollTop = 0;
    var closeBtn = $('.mz-close', m);
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeModal() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (!lb || !lb.classList.contains('is-open')) document.body.classList.remove('is-locked');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  // ---------- 灯箱（v2.1：同一期封面 + 内页合并为一个图集；触屏滑动；保存图片） ----------
  var lbState = { list: [], idx: 0, title: '', issueId: '' };
  function ensureLightbox() {
    if (lb) return lb;
    lb = document.createElement('div');
    lb.className = 'mz-lb';
    lb.id = 'mzLb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', '图片查看');
    lb.innerHTML = '<span class="mz-lb-count" id="mzLbCount"></span><button class="mz-lb-btn mz-lb-close" type="button" data-mz-lb-close aria-label="关闭图片">×</button>' +
      '<button class="mz-lb-btn" type="button" data-mz-lb-prev aria-label="上一张">‹</button>' +
      '<div class="mz-lb-stage"><img id="mzLbImg" src="" alt=""><div class="mz-lb-meta"><p class="mz-lb-cap" id="mzLbCap"></p><a class="mz-lb-save" id="mzLbSave" href="#" download>保存图片 ↓</a></div></div>' +
      '<button class="mz-lb-btn" type="button" data-mz-lb-next aria-label="下一张">›</button>';
    document.body.appendChild(lb);
    lb.addEventListener('click', function (e) {
      if (e.target === lb) { closeLightbox(); return; }
      if (e.target.closest('[data-mz-lb-close]')) { closeLightbox(); return; }
      if (e.target.closest('[data-mz-lb-prev]')) { stepLightbox(-1); return; }
      if (e.target.closest('[data-mz-lb-next]')) { stepLightbox(1); }
    });
    // 触屏左右滑动翻页（不与保存链接冲突）
    var sx = 0, sy = 0, tracking = false;
    var stage = $('.mz-lb-stage', lb);
    stage.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      if (e.target.closest && e.target.closest('a')) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (!tracking || !e.changedTouches || !e.changedTouches.length) return;
      tracking = false;
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) { e.preventDefault(); stepLightbox(dx < 0 ? 1 : -1); }
    }, { passive: false });
    return lb;
  }
  function renderLightbox() {
    var a = lbState.list[lbState.idx];
    if (!a) return;
    var it = issues.filter(function (x) { return x.issueId === lbState.issueId; })[0];
    var img = $('#mzLbImg', lb);
    img.src = a.path;
    img.alt = a.id + ' 候选原图';
    var part = a.role === 'cover' ? '封面' : '内页';
    var covers = it ? coverAssetList(it).length : 0;
    var total = lbState.list.length;
    var label = it ? variantLabel(it, a.id) : '';
    $('#mzLbCap', lb).innerHTML = '<b>' + esc(lbState.title) + '</b> · ' + part + (label ? ' · ' + esc(label) : '') + ' · ' + esc(a.id) + ' · 图源：' + esc(a.sourceLabel || a.sourceType || '待核实') + ' · 待核实候选，版权归原权利人所有';
    $('#mzLbCount', lb).textContent = (lbState.idx + 1) + ' / ' + total + (covers ? ' · 含封面 ' + covers + ' 款' : '');
    var save = $('#mzLbSave', lb);
    if (save) {
      var name = String(a.path).split('/').pop() || (a.id + '.jpg');
      save.setAttribute('href', a.path);
      save.setAttribute('download', name);
    }
    var single = total < 2;
    $$('[data-mz-lb-prev],[data-mz-lb-next]', lb).forEach(function (b) { b.style.visibility = single ? 'hidden' : 'visible'; });
  }
  function openLightbox(index) {
    var it = currentIssue();
    if (!it) return;
    var list = galleryList(it);
    if (!list.length) return;
    var idx = Math.max(0, Math.min(list.length - 1, Number(index) || 0));
    lbState = { list: list, idx: idx, title: it.displayTitle, issueId: it.issueId };
    ensureLightbox();
    renderLightbox();
    lb.classList.add('is-open');
    document.body.classList.add('is-locked');
    var cb = $('[data-mz-lb-close]', lb);
    if (cb) cb.focus({ preventScroll: true });
  }
  function stepLightbox(delta) {
    var n = lbState.list.length;
    if (n < 2) return;
    lbState.idx = (lbState.idx + delta + n) % n;
    renderLightbox();
  }
  function closeLightbox() {
    if (!lb || !lb.classList.contains('is-open')) return;
    lb.classList.remove('is-open');
    $('#mzLbImg', lb).removeAttribute('src');
    if (!modal || !modal.classList.contains('is-open')) document.body.classList.remove('is-locked');
    var m = $('.mz-hero', modal || document);
    if (m) { try { m.focus({ preventScroll: true }); } catch (e) {} }
  }

  // ---------- 事件 ----------
  var currentIssueId = '';
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var scope = t.closest('[data-mz-scope]');
    if (scope) { state.scope = scope.getAttribute('data-mz-scope'); state.shown = PAGE; renderAll(); return; }
    var fmt = t.closest('[data-mz-format]');
    if (fmt) { state.format = fmt.getAttribute('data-mz-format'); state.shown = PAGE; renderAll(); return; }
    var yr = t.closest('[data-mz-year]');
    if (yr) { state.year = yr.getAttribute('data-mz-year'); state.shown = PAGE; renderAll(); return; }
    var more = t.closest('[data-mz-more]');
    if (more) { state.shown += PAGE; renderGrid(); return; }
    var open = t.closest('[data-mz-open]');
    if (open) { currentIssueId = open.getAttribute('data-mz-open'); openDetail(currentIssueId); return; }
  });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'mzPublication') { state.pub = e.target.value; state.shown = PAGE; renderGrid(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (lb && lb.classList.contains('is-open')) { closeLightbox(); return; }
      if (modal && modal.classList.contains('is-open')) closeModal();
      return;
    }
    if (lb && lb.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
    }
  });

  // 图片加载失败：显示占位，不显示破图
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    if (!img.hasAttribute('data-mz-fallback')) return;
    img.removeAttribute('data-mz-fallback');
    var box = img.closest('.mz-cover');
    if (box) {
      img.style.display = 'none';
      var ph = document.createElement('span');
      ph.className = 'mz-none';
      ph.style.cssText = 'display:flex;align-items:center;justify-content:center;height:100%;padding:10px;text-align:center';
      ph.textContent = '候选图待核实';
      box.appendChild(ph);
    }
  }, true);

  // 吸顶筛选条状态：滚动到列表时加强描边/投影（与原版杂志工具栏一致）
  (function () {
    var bar = $('#mzControls');
    if (!bar) return;
    var ticking = false;
    var sync = function () {
      var hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 76;
      var r = bar.getBoundingClientRect();
      bar.classList.toggle('is-stuck', r.height > 0 && r.top <= hh - 1);
    };
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { sync(); ticking = false; });
    }, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  })();

  // ---------- 启动 ----------
  var sortBtn = $('#mzSort');
  if (sortBtn) sortBtn.addEventListener('click', function () { state.sort = state.sort === 'desc' ? 'asc' : 'desc'; state.shown = PAGE; renderAll(); });
  var note = $('#mzNote');
  if (note) {
    var s = D.stats || {};
    note.textContent = '封面、内页与访谈按正式刊期整理；图片版权归原杂志与原权利人所有，仅作非商业粉丝展示。';
  }
  renderAll();
})();
