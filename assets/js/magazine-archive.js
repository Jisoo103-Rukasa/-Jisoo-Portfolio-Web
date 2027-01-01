/* =========================================================
   JISOO ARCHIVE · 杂志档案页（v4.0 · V2 图库 + 原版卡片布局 + 画报同款大图灯箱）
   数据源：assets/js/magazine-archive-data.js → window.JISOO_MAGAZINE_ARCHIVE
   仅服务 magazine.html；不改动其他页面逻辑、样式与动画。
   规则（z111）：前台只展示真实个人刊期与图片；团体 / 双人照片与纯团体刊已在数据层隐藏（保留内部记录），
   来源与核实信息保留在数据字段中（sourceUrl / sourceLabel / verificationStatus），前台不再显示「待审核 / 待确认」字样。
   v2.1：详情「左封面 + 版本切换 / 右详情·内页·访谈」双栏（手机纵向堆叠）。
   v3.0：按 V2 图库（846 张 = 主图 732 + 附录 114）展示：每期分「封面 / 封面候选版本 /
         编辑内页 / 附录分区（实体刊页扫描、采访页扫描、拍摄花絮、刊内广告、品牌刊物、
         历史回顾）」，显示实际数量；刊期未定者标「刊期未定」，不虚构标题或日期。
   v3.1：适配全站软导航（app.js 只替换 <main>，页面脚本不重复执行）——软导航切回杂志页时自动重挂载。
   v4.0：列表恢复本站原版杂志布局（大封面圆角卡片：数量角标、刊名/刊期、标题、
         简介、图片构成、查看全部 N 张 / 本期详情 / 原微博）；点封面或「查看全部 N 张」
         直接打开画报同款大图灯箱（复用 #lightbox：滑入滑出动画、相邻预加载、触屏滑动、
         ←/→ 翻页、保存按钮、页码），图集顺序为 封面/版本 → 编辑内页 → 附录分区。
   v4.1：年份不再各占一行：全部卡片按当前排序进入同一个连续网格（桌面 4 列），年份交界处
         在列间距里画细酒红竖线、并在下一年份第一张卡片上方显示年份（不占列）；行首换行处
         只显示年份标记。分隔位置由排序 / 筛选后的相邻卡片动态计算，随列数变化重算。
   v4.2：筛选工具栏改版（仅显示与交互，筛选 / 排序 / 数量逻辑不变）——电脑端合并为一条
         横向工具栏（专题 / 形态 / 年份 / 刊名 / 排序 / 共 N 期），点击在按钮下方展开小型
         下拉菜单（单选高亮 + ✓、内部滚动、选中即生效并收起、外部点击 / Esc 关闭、单开）；
         手机端（≤960px）收起为 44px 工具栏（筛选 / 全部 N / 排序），点「筛选」从底部弹出
         圆角面板（专题、形态、年份、刊名 + 固定 重置 / 查看 N 本），应用后关闭并刷新结果。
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
  var grid = null; // 当前挂载的 #mzGrid（软导航切回后由 mount() 重新绑定新节点）

  var SCOPE_LABEL = { solo: '个人专题', duo: '双人专题', group: '团体专题', unknown: '' };
  var FORMAT_LABEL = { print_cover: '纸本封面', digital_cover: '数字封面', supplement: '别册 / 副刊', special: '专刊 / 特刊', editorial_only: '内页画报' };
  var FORMAT_OPTIONS = [
    { key: 'all', label: '全部' },
    { key: 'print_cover', label: '纸本封面' },
    { key: 'digital_cover', label: '数字封面' },
    { key: 'special', label: '专刊 / 特刊' },
    { key: 'editorial_only', label: '内页画报' }
  ];
  var SCOPE_OPTIONS = [
    { key: 'all', label: '全部' },
    { key: 'solo', label: '个人专题' },
    { key: 'duo', label: '双人专题' },
    { key: 'group', label: '团体专题' }
  ];
  var SORT_OPTIONS = [
    { key: 'desc', label: '最新刊期优先' },
    { key: 'asc', label: '最早刊期优先' }
  ];
  // 图片角色（V2 图库）：主图 = 封面 / 封面候选版本 / 编辑内页；其余为附录独立分区
  var ROLE_LABEL = {
    cover: '封面', cover_variant: '封面版本', editorial: '内页',
    print_scan: '实体刊页扫描', interview_scan: '采访页扫描', bts: '拍摄花絮',
    in_mag_ad: '刊内广告', sponsored_feature: '刊内赞助专题', brand_publication: '品牌刊物', retrospective: '历史回顾'
  };
  var APPENDIX_SECTIONS = [
    { role: 'print_scan', label: '实体刊页扫描', en: 'PRINT SCANS' },
    { role: 'interview_scan', label: '采访页扫描', en: 'INTERVIEW PAGES' },
    { role: 'bts', label: '拍摄花絮', en: 'BEHIND THE SCENES' },
    { role: 'in_mag_ad', label: '刊内广告', en: 'IN-MAGAZINE ADS' },
    { role: 'sponsored_feature', label: '刊内赞助专题', en: 'SPONSORED FEATURES' },
    { role: 'brand_publication', label: '品牌刊物', en: 'BRAND PUBLICATIONS' },
    { role: 'retrospective', label: '历史回顾', en: 'RETROSPECTIVES' }
  ];

  var state = { scope: 'all', format: 'all', year: 'all', pub: 'all', sort: 'desc' };
  // z111：只展示前台刊期（hidden 的纯团体 / 双人刊保留在数据里，不进列表、筛选与统计）
  var issues = D.issues.filter(function (it) { return !it.hidden; });
  var assetIndex = {};
  issues.forEach(function (it) { (it.assets || []).forEach(function (a) { assetIndex[a.id] = a; }); });

  // ---------- 基础计算 ----------
  function issueById(id) {
    for (var i = 0; i < issues.length; i++) if (issues[i].issueId === id) return issues[i];
    return null;
  }
  // 刊期是否已确认：periodUnknown 的条目保留旧归档时间（issueYear/issueMonth）仅作归档记录，前台按「刊期未定」呈现
  function periodKnown(it) { return !!(it.issueYear && !it.periodUnknown); }
  function periodText(it) {
    if (!periodKnown(it)) return '刊期未定';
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
  function matchIssue(it, st) {
    if (st.scope !== 'all' && it.peopleScope !== st.scope) return false;
    if (st.format !== 'all') {
      if (st.format === 'special') { if (it.format !== 'special' && it.format !== 'supplement') return false; }
      else if (it.format !== st.format) return false;
    }
    if (st.year !== 'all' && (!periodKnown(it) || String(it.issueYear) !== st.year)) return false;
    if (st.pub !== 'all' && it.publication !== st.pub) return false;
    return true;
  }
  function filtered() {
    var list = issues.filter(function (it) { return matchIssue(it, state); });
    list.sort(function (a, b) {
      // 刊期未定（无年份）的条目始终排在最后，不冒充最早/最新刊期
      var ua = !periodKnown(a), ub = !periodKnown(b);
      if (ua !== ub) return ua ? 1 : -1;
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
  function appendixAssetList(it, role) {
    return (it.assets || []).filter(function (a) { return a.role === role; });
  }
  // 大图图集：同一期的「封面/封面版本 → 编辑内页 → 附录分区」，连续翻页不跳期
  function galleryList(it) {
    var list = coverAssetList(it).concat(editorialAssetList(it));
    APPENDIX_SECTIONS.forEach(function (sec) {
      list = list.concat(appendixAssetList(it, sec.role));
    });
    return list;
  }
  // 图片构成（卡片信息行与详情「图片构成」用）：按角色显示实际数量
  function appendixBreakdown(it) {
    var ab = (it.counts && it.counts.appendixByRole) || {};
    return APPENDIX_SECTIONS.filter(function (s) { return ab[s.role]; }).map(function (s) { return s.label + ' ' + ab[s.role] + ' 张'; });
  }
  function countsBreakdown(it) {
    var c = it.counts || {};
    var parts = [];
    if (c.coverOnly) parts.push('封面 ' + c.coverOnly + ' 款');
    if (c.coverVariants) parts.push('封面版本 ' + c.coverVariants + ' 款');
    if (c.editorialCandidates) parts.push('内页 ' + c.editorialCandidates + ' 张');
    appendixBreakdown(it).forEach(function (x) { parts.push(x); });
    return parts.length ? parts.join(' · ') + '（合计 ' + (c.totalCandidates || 0) + ' 张）' : '—';
  }
  function repAsset(it) {
    var g = galleryList(it);
    return g[0] || null;
  }
  function variantLabel(it, assetId) {
    var covers = coverAssetList(it);
    var i = covers.findIndex(function (a) { return a.id === assetId; });
    if (i < 0) return '';
    var v = (it.variants || [])[i] || {};
    if (v.format === 'digital_cover') return '数字封面';
    var explicit = v.label ? String(v.label).replace(/（M\d+）$/, '') : '';
    if (explicit && !/^封面 [A-Z]$/.test(explicit)) return explicit; // 显式标签（正式印刷封面 / 封面 / 封面版本）
    var isVariant = covers[i].role === 'cover_variant';
    if (covers.length > 1) return (isVariant ? '版本 ' : '封面 ') + String.fromCharCode(65 + (i % 26));
    return isVariant ? '封面版本' : '封面';
  }
  // 卡片标题后缀（沿用原版「刊期 · 封面 / 封面与内页」写法）
  function titleSuffix(it) {
    var c = it.counts || {};
    if (it.appendixOnly) return '附录资料';
    if (c.coverCandidates && c.editorialCandidates) return '封面与内页';
    if (c.coverCandidates) return '封面';
    return '内页画报';
  }
  // 卡片信息行（原版为 日期 · 署名 · 刊名；V2 数据无逐期日期/署名，改为据实显示图片构成）
  function metaText(it) {
    var c = it.counts || {};
    var parts = [];
    if (!periodKnown(it)) parts.push('刊期未定');
    if (c.coverOnly) parts.push('封面 ' + c.coverOnly + ' 款');
    if (c.coverVariants) parts.push('封面版本 ' + c.coverVariants + ' 款');
    if (c.editorialCandidates) parts.push('内页 ' + c.editorialCandidates + ' 张');
    appendixBreakdown(it).forEach(function (x) { parts.push(x); });
    return parts.join(' · ');
  }
  function sourceLinkOf(it) {
    var links = it.sourceLinks || [];
    for (var i = 0; i < links.length; i++) if (/weibo\.com/i.test(links[i])) return { url: links[i], label: '原微博' };
    return links.length ? { url: links[0], label: '查看来源' } : null;
  }

  // ---------- 筛选控件（v4.2：电脑端单行下拉工具栏 + 手机端底部筛选面板） ----------
  var draft = { scope: 'all', format: 'all', year: 'all', pub: 'all' };
  var openMenu = '';
  var sheetOpen = false;
  function isCompact() { return !!(window.matchMedia && window.matchMedia('(max-width: 960px)').matches); }
  function scopeOptions() {
    var c = { all: issues.length, solo: 0, duo: 0, group: 0 };
    issues.forEach(function (it) { if (c[it.peopleScope] != null) c[it.peopleScope]++; });
    // z111：仅保留仍有实际数据的专题类型（全部 / 个人专题 …），不再列出无数据的 双人 / 团体 / 待审核
    return SCOPE_OPTIONS.filter(function (o) { return o.key === 'all' || (c[o.key] || 0) > 0; })
      .map(function (o) { return { key: o.key, label: o.label, count: c[o.key] || 0 }; });
  }
  function formatOptions() {
    var c = { all: issues.length, print_cover: 0, digital_cover: 0, special: 0, editorial_only: 0 };
    issues.forEach(function (it) {
      if (it.format === 'special' || it.format === 'supplement') c.special++;
      else if (c[it.format] != null) c[it.format]++;
    });
    return FORMAT_OPTIONS.map(function (o) { return { key: o.key, label: o.label, count: c[o.key] || 0 }; });
  }
  function yearOptions() {
    var c = {};
    issues.forEach(function (it) { if (periodKnown(it)) c[it.issueYear] = (c[it.issueYear] || 0) + 1; });
    var years = Object.keys(c).map(Number).sort(function (a, b) { return b - a; }); // 年份倒序：2027 → 2016
    return [{ key: 'all', label: '全部年份', count: issues.length }].concat(years.map(function (y) { return { key: String(y), label: String(y), count: c[y] }; }));
  }
  function pubOptions() {
    var c = {};
    issues.forEach(function (it) { var k = it.publication || '未识别刊名'; c[k] = (c[k] || 0) + 1; });
    var pubs = Object.keys(c).sort(function (a, b) { return c[b] - c[a] || a.localeCompare(b); });
    return [{ key: 'all', label: '全部刊名', count: issues.length }].concat(pubs.map(function (p) { return { key: p, label: p, count: c[p] }; }));
  }
  function optionsFor(dim) {
    if (dim === 'scope') return scopeOptions();
    if (dim === 'format') return formatOptions();
    if (dim === 'year') return yearOptions();
    if (dim === 'pub') return pubOptions();
    return SORT_OPTIONS.map(function (o) { return { key: o.key, label: o.label }; });
  }
  function currentLabel(dim) {
    if (dim === 'year') return state.year === 'all' ? '全部年份' : String(state.year);
    if (dim === 'pub') return state.pub === 'all' ? '全部刊名' : state.pub;
    var opts = optionsFor(dim);
    for (var i = 0; i < opts.length; i++) if (String(opts[i].key) === String(state[dim])) return opts[i].label;
    return opts[0] ? opts[0].label : '';
  }
  function menuOptionsHTML(dim) {
    var cur = state[dim] == null ? '' : String(state[dim]);
    return optionsFor(dim).map(function (o) {
      var on = String(o.key) === cur;
      return '<button class="mz-opt' + (on ? ' is-active' : '') + '" type="button" role="option" aria-selected="' + on + '" data-mz-opt="' + dim + '" data-mz-val="' + esc(o.key) + '">' +
        '<span class="mz-opt-check" aria-hidden="true">' + (on ? '✓' : '') + '</span>' +
        '<span class="mz-opt-label">' + esc(o.label) + '</span>' +
        (o.count != null ? '<span class="mz-opt-count">' + o.count + '</span>' : '') +
      '</button>';
    }).join('');
  }
  function draftCount() { return issues.filter(function (it) { return matchIssue(it, draft); }).length; }
  function updateApplyLabel() {
    var apply = $('#mzSheetApply');
    if (apply) apply.textContent = '查看 ' + draftCount() + ' 本';
  }
  function renderSheet() {
    var body = $('#mzSheetBody');
    if (!body) return;
    var sc = scopeOptions(), fm = formatOptions(), yrs = yearOptions(), pubs = pubOptions();
    body.innerHTML =
      '<section class="mz-sheet-sec"><h4 class="mz-sheet-label">专题</h4><div class="mz-sheet-chips" id="mzSheetScope" role="group" aria-label="按专题类型筛选">' +
        sc.map(function (o) { return '<button class="mz-sheet-chip' + (draft.scope === o.key ? ' is-active' : '') + '" type="button" data-mz-draft="scope" data-mz-val="' + esc(o.key) + '" aria-pressed="' + (draft.scope === o.key) + '">' + esc(o.label) + '</button>'; }).join('') +
      '</div></section>' +
      '<section class="mz-sheet-sec"><h4 class="mz-sheet-label">形态</h4><div class="mz-sheet-chips" id="mzSheetFormat" role="group" aria-label="按出版形态筛选">' +
        fm.map(function (o) { return '<button class="mz-sheet-chip' + (draft.format === o.key ? ' is-active' : '') + '" type="button" data-mz-draft="format" data-mz-val="' + esc(o.key) + '" aria-pressed="' + (draft.format === o.key) + '">' + esc(o.label) + '</button>'; }).join('') +
      '</div></section>' +
      '<section class="mz-sheet-sec"><label class="mz-sheet-label" for="mzSheetYear">年份</label>' +
        '<div class="mz-sheet-select"><select id="mzSheetYear" data-mz-draft-select="year">' +
          yrs.map(function (o) { return '<option value="' + esc(o.key) + '"' + (draft.year === String(o.key) ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('') +
        '</select></div></section>' +
      '<section class="mz-sheet-sec"><label class="mz-sheet-label" for="mzSheetPub">刊名</label>' +
        '<div class="mz-sheet-select"><select id="mzSheetPub" data-mz-draft-select="pub">' +
          pubs.map(function (o) { return '<option value="' + esc(o.key) + '"' + (draft.pub === o.key ? ' selected' : '') + '>' + esc(o.label) + '（' + o.count + '）</option>'; }).join('') +
        '</select></div></section>';
    updateApplyLabel();
  }
  function renderControls() {
    var fields = $('#mzBarFields');
    if (fields) {
      var dims = [['scope', '专题'], ['format', '形态'], ['year', '年份'], ['pub', '刊名']];
      fields.innerHTML = dims.map(function (d) {
        var dim = d[0], label = d[1];
        var scrollCls = (dim === 'year' || dim === 'pub') ? ' mz-menu--scroll' : '';
        var listId = dim === 'scope' ? 'mzScope' : dim === 'format' ? 'mzFormat' : dim === 'year' ? 'mzYears' : 'mzPublication';
        return '<div class="mz-field" data-mz-field="' + dim + '">' +
          '<span class="mz-field-label">' + label + '</span>' +
          '<button class="mz-field-btn" type="button" data-mz-menu="' + dim + '" aria-haspopup="listbox" aria-expanded="false" aria-controls="mzMenu-' + dim + '">' +
            '<span class="mz-field-val">' + esc(currentLabel(dim)) + '</span>' +
          '</button>' +
          '<div class="mz-menu' + scrollCls + '" id="mzMenu-' + dim + '" role="listbox" aria-label="按' + label + '筛选" hidden>' +
            '<div class="mz-menu-list" id="' + listId + '">' + menuOptionsHTML(dim) + '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    }
    var sortMenu = $('#mzSortMenu');
    if (sortMenu) sortMenu.innerHTML = menuOptionsHTML('sort');
    var sortBtn = $('#mzSort');
    if (sortBtn) sortBtn.innerHTML = esc(currentLabel('sort'));
    var n = filtered().length;
    var total = $('#mzCountTotal'); if (total) total.textContent = '共 ' + n + ' 期';
    var mob = $('#mzCountMobile'); if (mob) mob.textContent = '全部 ' + n;
    openMenu = '';
    renderSheet();
  }
  function closeMenus() {
    openMenu = '';
    $$('#mzControls .mz-menu').forEach(function (m) { m.hidden = true; });
    $$('#mzControls [data-mz-menu]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    $$('#mzControls .mz-field.is-open, #mzControls .mz-sort-wrap.is-open').forEach(function (el) { el.classList.remove('is-open'); });
  }
  function toggleMenu(dim, btn) {
    if (openMenu === dim) { closeMenus(); return; }
    closeMenus();
    var panel = dim === 'sort' ? $('#mzSortMenu') : $('#mzMenu-' + dim);
    if (!panel || !btn) return;
    openMenu = dim;
    panel.hidden = false;
    var wrap = btn.closest('.mz-field') || btn.closest('.mz-sort-wrap');
    if (wrap) wrap.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    var act = panel.querySelector('.mz-opt.is-active');
    if (act && act.scrollIntoView) { try { act.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
  }
  function openSheet() {
    if (!isCompact()) return;
    var sheet = $('#mzSheet');
    if (!sheet) return;
    draft = { scope: state.scope, format: state.format, year: state.year, pub: state.pub };
    closeMenus();
    renderSheet();
    if (sheet.parentNode !== document.body) document.body.appendChild(sheet); // 挂到 body，避免受页面切换动画的 transform 影响
    sheet.classList.add('is-open');
    sheet.setAttribute('aria-hidden', 'false');
    sheetOpen = true;
    document.body.classList.add('is-locked');
    var btn = $('#mzFilterBtn');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    var closeBtn = sheet.querySelector('.mz-sheet-close');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }
  function closeSheet() {
    var sheet = document.getElementById('mzSheet');
    if (!sheet || !sheet.classList.contains('is-open')) return;
    sheet.classList.remove('is-open');
    sheet.setAttribute('aria-hidden', 'true');
    sheetOpen = false;
    if (!isLightboxOpen() && !(modal && modal.classList.contains('is-open'))) document.body.classList.remove('is-locked');
    var btn = $('#mzFilterBtn');
    if (btn) { btn.setAttribute('aria-expanded', 'false'); try { btn.focus({ preventScroll: true }); } catch (e) {} }
  }
  function applySheet() {
    state.scope = draft.scope; state.format = draft.format; state.year = draft.year; state.pub = draft.pub;
    closeSheet();
    renderAll();
  }
  function resetDraft() {
    draft = { scope: 'all', format: 'all', year: 'all', pub: 'all' };
    renderSheet();
  }

  // ---------- 卡片（恢复本站原版 .magazine-card 布局：大封面 + 数量角标 + 刊名/刊期 + 标题 + 简介 + 信息行 + 操作） ----------
  function cardHTML(it, idx, list) {
    var a = repAsset(it);
    var c = it.counts || {};
    var count = c.totalCandidates || 0;
    var title = it.displayTitle + ' · ' + titleSuffix(it);
    var src = sourceLinkOf(it);
    var name = it.publication || '杂志';
    var cover = a
      ? '<img src="' + esc(a.thumb) + '" alt="' + esc(title) + '" loading="lazy" decoding="async" data-mz-fallback>'
      : '';
    // 年份交界：与上一张卡片年份不同（或列表第一张）即本年第一张，动态判断，不写死位置
    var prev = idx > 0 ? list[idx - 1] : null;
    var yearKey = periodKnown(it) ? String(it.issueYear) : 'pending';
    var prevKey = prev ? (periodKnown(prev) ? String(prev.issueYear) : 'pending') : null;
    var boundary = !prev || prevKey !== yearKey;
    var mark = boundary
      ? '<span class="magazine-year-mark' + (periodKnown(it) ? '' : ' is-pending') + '" aria-hidden="true">' + esc(periodKnown(it) ? String(it.issueYear) : '刊期未定') + '</span>'
      : '';
    return '<div class="magazine-cell' + (boundary ? ' is-boundary' : '') + '" data-mz-cell="' + esc(it.issueId) + '">' + mark +
      '<article class="magazine-card" data-mz-card="' + esc(it.issueId) + '">' +
      '<button class="magazine-cover" type="button" data-mz-lb-open="' + esc(it.issueId) + '" aria-label="查看《' + esc(it.displayTitle) + '》全部 ' + count + ' 张大图">' +
        cover +
        '<span class="magazine-count">' + count + ' 张</span>' +
      '</button>' +
      '<div class="magazine-body">' +
        '<div class="magazine-top">' +
          '<span class="magazine-name">' + esc(name) + '</span>' +
          '<span class="magazine-issue">' + esc(periodText(it)) + '</span>' +
        '</div>' +
        '<h3 class="magazine-title">' + esc(title) + '</h3>' +
        (it.reviewNote ? '<p class="magazine-text">' + esc(it.reviewNote) + '</p>' : '') +
        '<p class="magazine-meta">' + esc(metaText(it)) + '</p>' +
        '<div class="magazine-actions">' +
          '<button class="btn btn--ghost btn--sm" type="button" data-mz-lb-open="' + esc(it.issueId) + '">查看全部 ' + count + ' 张</button>' +
          '<span class="magazine-links">' +
            '<button class="magazine-detail" type="button" data-mz-open="' + esc(it.issueId) + '">本期详情</button>' +
            (src ? '<a class="magazine-src" href="' + esc(src.url) + '" target="_blank" rel="noopener noreferrer">' + esc(src.label) + '</a>' : '') +
          '</span>' +
        '</div>' +
      '</div>' +
    '</article>' +
    '</div>';
  }

  // 连续网格：全部卡片按当前排序进入同一个 .magazine-grid（不再按年份各自起段）；
  // 年份交界由相邻卡片年份动态判断，列数变化时重算每格是否为行首（决定竖线位置）。
  function markColumns() {
    if (!grid) return;
    var inner = grid.querySelector('.magazine-grid');
    if (!inner) return;
    var tpl = getComputedStyle(inner).gridTemplateColumns || '';
    var cols = tpl.split(' ').filter(function (x) { return x && x !== 'none'; }).length || 1;
    var cells = inner.children;
    for (var i = 0; i < cells.length; i++) cells[i].classList.toggle('is-col-first', i % cols === 0);
  }
  function renderGrid() {
    var list = filtered();
    if (!list.length) {
      grid.innerHTML = '<div class="mz-empty">这个筛选条件下没有刊期，试试切换年份、形态或刊名。</div>';
    } else {
      grid.innerHTML = '<div class="magazine-grid">' + list.map(function (it, i) { return cardHTML(it, i, list); }).join('') + '</div>';
    }
    var more = $('#mzMore');
    if (more) {
      if (list.length) {
        var totalImgs = list.reduce(function (n, it) { return n + ((it.counts && it.counts.totalCandidates) || 0); }, 0);
        more.innerHTML = '<p>共 ' + list.length + ' 期 · 共 ' + totalImgs + ' 张图片</p>';
      } else more.innerHTML = '';
    }
  }

  function renderAll() { renderControls(); renderGrid(); window.requestAnimationFrame(markColumns); }

  // ---------- 大图灯箱：复用画报同一套 #lightbox（滑入滑出动画、预加载、触屏滑动、保存按钮、页码） ----------
  function isLightboxOpen() {
    var lb = document.getElementById('lightbox');
    return !!(lb && lb.classList.contains('is-open'));
  }
  function lightboxItems(it) {
    return galleryList(it).map(function (a) {
      var label = variantLabel(it, a.id);
      var role = ROLE_LABEL[a.role] || '';
      var tail = role + (label ? ' · ' + label : '');
      return {
        img: a.path,
        title: it.displayTitle + ' · ' + tail,
        credit: it.displayTitle + ' · ' + tail + ' · ' + (a.sourceLabel || a.sourceType || '来源见详情')
      };
    });
  }
  function openIssueLightbox(it, index) {
    if (!it) return;
    var list = lightboxItems(it);
    if (!list.length) return;
    var idx = Math.max(0, Math.min(list.length - 1, Number(index) || 0));
    var api = window.JISOO_ARCHIVE_LIGHTBOX;
    if (api && typeof api.open === 'function') { api.open(list, idx); return; }
    window.open(list[idx].img, '_blank', 'noopener');
  }

  // ---------- 详情弹层（左封面+版本切换 / 右详情·内页·附录分区·访谈） ----------
  var modal = null, lastFocus = null;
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
      if (hero) { openIssueLightbox(currentIssue(), detailState.heroIndex); return; }
      var ver = e.target.closest('[data-mz-ver]');
      if (ver) { setHero(ver.getAttribute('data-mz-ver')); return; }
      var thumb = e.target.closest('[data-mz-lb-index]');
      if (thumb) { openIssueLightbox(currentIssue(), Number(thumb.getAttribute('data-mz-lb-index'))); }
    });
    return modal;
  }

  function currentIssue() {
    return issueById(detailState.issueId);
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
    if (img) { img.src = g[idx].thumb; img.alt = it.displayTitle + ' 图片'; }
    $$('[data-mz-ver]', modal).forEach(function (b) {
      var on = b.getAttribute('data-mz-ver') === assetId;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function thumbHTML(a, idx, tag) {
    return '<button class="mz-thumb" type="button" data-mz-lb-index="' + idx + '" aria-label="查看 ' + esc(a.id) + ' 原图"><img src="' + esc(a.thumb) + '" alt="' + esc(a.id) + ' 图片" loading="lazy" decoding="async">' + (tag ? '<span class="mz-thumb-tag">' + esc(tag) + '</span>' : '') + '</button>';
  }

  function openDetail(issueId) {
    var it = issueById(issueId);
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
    var c = it.counts || {};
    var metaLine = [it.publication || '杂志', it.editionRegion, it.appendixOnly ? '附录资料' : (FORMAT_LABEL[it.format] || it.format), SCOPE_LABEL[it.peopleScope] || ''].concat(periodKnown(it) ? [] : ['刊期未定']).filter(Boolean).join(' · ');
    var lead = it.reviewNote || (periodText(it) + '；' + (c.coverCandidates ? '封面 ' + c.coverCandidates + ' 款' : '未发现独立封面') + '，内页 ' + c.editorialCandidates + ' 张' + (c.appendixCandidates ? '，附录 ' + c.appendixCandidates + ' 张' : '') + (c.interviews ? '，访谈 ' + c.interviews + ' 篇' : '') + '。');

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
        '<img id="mzHeroImg" src="' + esc(hero.thumb) + '" alt="' + esc(it.displayTitle) + ' 图片" decoding="async">' +
        (covers.length ? '' : '<span class="mz-cover-tag">' + (it.appendixOnly ? '附录资料' : '内页画报') + '</span>') +
        '<span class="mz-hero-hint">点击查看大图 · 可连续翻看' + (c.appendixCandidates ? '全部封面、内页与附录' : '全部封面与内页') + '</span>' +
      '</button>';
      if (covers.length) {
        html += '<div class="mz-versions" role="group" aria-label="封面版本切换">' + covers.map(function (a, i) {
          var label = variantLabel(it, a.id);
          return '<button class="mz-ver' + (i === 0 ? ' is-active' : '') + '" type="button" data-mz-ver="' + esc(a.id) + '" aria-pressed="' + (i === 0) + '">' +
            '<span class="mz-ver-img"><img src="' + esc(a.thumb) + '" alt="' + esc(label) + '" loading="lazy" decoding="async"></span>' +
            '<span class="mz-ver-label">' + esc(label) + '</span></button>';
        }).join('') + '</div>';
        html += '<p class="mz-versions-note">封面 ' + covers.length + ' 款 · 点击版本切换预览，点击大图查看完整封面；不同裁切不另算新封面。</p>';
      } else if (it.appendixOnly) {
        html += '<p class="mz-versions-note">本期为附录资料（' + esc(appendixBreakdown(it).join('、') || '独立分区') + '），不计正式封面或内页。</p>';
      } else {
        html += '<p class="mz-versions-note">本期以编辑内页呈现（已标注「内页画报」，不冒称封面）。</p>';
      }
    } else {
      html += '<p class="mz-none">本期暂无可展示的图片。</p>';
    }
    html += '</div>';

    // 右栏 / 手机下半：原有详情、内页、访谈、来源
    html += '<div class="mz-detail-body">';
    var meta = [
      ['刊期', periodKnown(it) ? periodText(it) + (it.issueSeason && it.issueMonth ? ' · ' + it.issueSeason : '') : '刊期未定'],
      ['专题范围', SCOPE_LABEL[it.peopleScope] || '—'],
      ['出版形态', it.appendixOnly ? '附录资料（独立分区）' : (FORMAT_LABEL[it.format] || it.format)],
      ['图片构成', countsBreakdown(it)],
      ['同组拍摄关联', (it.relatedIssues && it.relatedIssues.length) ? it.relatedIssues.map(function (id) { var r = issueById(id); return r ? r.displayTitle : id; }).join('；') : '无（独立刊期）']
    ];
    html += '<dl class="mz-meta">' + meta.map(function (kv) { return '<div><dt>' + esc(kv[0]) + '</dt><dd>' + esc(kv[1]) + '</dd></div>'; }).join('') + '</dl>';

    // 编辑内页（大图索引接着封面之后，跨区连续翻页）
    // 附录资料型刊期（无编辑内页）不再渲染空的「编辑内页」区块
    if (eds.length || !it.appendixOnly) {
      html += '<section class="mz-sec"><h4 class="mz-sec-title">编辑内页 <i>EDITORIAL</i><small>' + (eds.length ? '内页 ' + eds.length + ' 张' : '暂无') + '</small></h4>';
      if (eds.length) {
        html += '<div class="mz-thumbs">' + eds.map(function (a) {
          var gi = g.findIndex(function (x) { return x.id === a.id; });
          return thumbHTML(a, gi, '');
        }).join('') + '</div>';
      } else {
        html += '<p class="mz-none">本期暂无可展示的内页图。</p>';
      }
      html += '</section>';
    }

    // 附录分区（独立标签；缩略图索引接在封面与内页之后，仍属同一期连续大图序列）
    var appendixNoteShown = false;
    APPENDIX_SECTIONS.forEach(function (sec) {
      var list = appendixAssetList(it, sec.role);
      if (!list.length) return;
      html += '<section class="mz-sec"><h4 class="mz-sec-title">' + esc(sec.label) + ' <i>' + esc(sec.en) + '</i><small>附录 ' + list.length + ' 张</small></h4>';
      html += '<div class="mz-thumbs">' + list.map(function (a) {
        var gi = g.findIndex(function (x) { return x.id === a.id; });
        return thumbHTML(a, gi, '');
      }).join('') + '</div>';
      if (!appendixNoteShown) {
        html += '<p class="mz-none">附录资料独立分区，不计正式封面或内页；点击可在大图序列中连续翻看。</p>';
        appendixNoteShown = true;
      }
      html += '</section>';
    });

    // 访谈
    html += '<section class="mz-sec"><h4 class="mz-sec-title">访谈与报道 <i>INTERVIEWS</i><small>' + ((it.interviews || []).length ? '已整理 ' + it.interviews.length + ' 条' : '暂无已整理访谈') + '</small></h4>';
    if ((it.interviews || []).length) {
      html += it.interviews.map(function (iv) {
        return '<div class="mz-iv"><div class="mz-iv-top">' + esc(iv.sourceType || '访谈') + '<span>' + esc(iv.language === 'zh-Hant' ? '繁体中文原文' : '中文原创概述') + '</span></div>' +
          '<p>' + esc(iv.summaryZh || '') + '</p>' +
          (iv.note ? '<p class="mz-iv-note">' + esc(iv.note) + '</p>' : '') +
          (iv.url ? '<a href="' + esc(iv.url) + '" target="_blank" rel="noopener noreferrer">阅读原文</a>' : '') + '</div>';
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
    html += '<p class="mz-panel-foot">以上封面、内页与附录素材版权归原杂志与原权利人所有，出处见各期「核对来源」；仅供整理与研究。</p>';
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
    if (!isLightboxOpen()) document.body.classList.remove('is-locked');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  // Soft-navigation cleanup: clear detail / sheet / menus and module state without focus or scroll jumps.
  // is-locked is recomputed through the shared app.js API after the shared lightbox is closed too.
  function closeOverlaysSilent() {
    closeMenus();
    sheetOpen = false;
    $$('body > #mzSheet').forEach(function (el) {
      el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true'); el.remove();
    });
    var sh = document.getElementById('mzSheet');
    if (sh) { sh.classList.remove('is-open'); sh.setAttribute('aria-hidden', 'true'); }
    if (modal) { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); }
    detailState = { issueId: '', heroAssetId: '', heroIndex: 0 };
    lastFocus = null;
    if (typeof window.JISOO_SYNC_BODY_LOCK === 'function') window.JISOO_SYNC_BODY_LOCK();
    else if (!isLightboxOpen() && !(modal && modal.classList.contains('is-open'))) document.body.classList.remove('is-locked');
  }
  window.JISOO_MAGAZINE_CLOSE_OVERLAYS = closeOverlaysSilent;

  // ---------- 事件 ----------
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var menuBtn = t.closest('[data-mz-menu]');
    if (menuBtn) { toggleMenu(menuBtn.getAttribute('data-mz-menu'), menuBtn); return; }
    var opt = t.closest('[data-mz-opt]');
    if (opt) {
      var dim = opt.getAttribute('data-mz-opt'), val = opt.getAttribute('data-mz-val');
      closeMenus();
      if (dim === 'sort') state.sort = val; else state[dim] = val;
      renderAll();
      return;
    }
    if (t.closest('#mzFilterBtn')) { openSheet(); return; }
    if (t.closest('[data-mz-sheet-close]')) { closeSheet(); return; }
    if (t.closest('#mzSheetReset')) { resetDraft(); return; }
    if (t.closest('#mzSheetApply')) { applySheet(); return; }
    var chip = t.closest('[data-mz-draft]');
    if (chip) { draft[chip.getAttribute('data-mz-draft')] = chip.getAttribute('data-mz-val'); renderSheet(); return; }
    if (openMenu && !t.closest('#mzControls')) closeMenus(); // 点击工具栏外部收起下拉
    var lbOpen = t.closest('[data-mz-lb-open]');
    if (lbOpen) { openIssueLightbox(issueById(lbOpen.getAttribute('data-mz-lb-open')), 0); return; }
    var open = t.closest('[data-mz-open]');
    if (open) { openDetail(open.getAttribute('data-mz-open')); return; }
  });
  document.addEventListener('change', function (e) {
    var sel = e.target;
    if (sel && sel.getAttribute && sel.getAttribute('data-mz-draft-select')) {
      draft[sel.getAttribute('data-mz-draft-select')] = sel.value;
      updateApplyLabel();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (isLightboxOpen()) return; // 大图灯箱的 ←/→ 翻页与 Esc 关闭由 app.js 统一处理
    if (e.key === 'Escape') {
      if (sheetOpen) { closeSheet(); return; }
      if (openMenu) {
        var trigger = openMenu === 'sort' ? $('#mzSort') : $('#mzControls [data-mz-menu="' + openMenu + '"]');
        closeMenus();
        if (trigger) { try { trigger.focus({ preventScroll: true }); } catch (err) {} }
        return;
      }
      if (modal && modal.classList.contains('is-open')) closeModal();
      return;
    }
    if (openMenu && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      var panel = openMenu === 'sort' ? $('#mzSortMenu') : $('#mzMenu-' + openMenu);
      if (!panel || !panel.contains(document.activeElement)) return;
      var items = $$('.mz-opt', panel);
      var i = items.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      var nx = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[nx].focus();
    }
  });

  // 图片加载失败：显示占位，不显示破图
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    if (!img.hasAttribute('data-mz-fallback')) return;
    img.removeAttribute('data-mz-fallback');
    var box = img.closest('.magazine-cover, .mz-cover');
    if (box) {
      img.style.display = 'none';
      var ph = document.createElement('span');
      ph.className = 'mz-none';
      ph.style.cssText = 'display:flex;align-items:center;justify-content:center;height:100%;padding:10px;text-align:center;color:#f7f2ea';
      ph.textContent = '图片加载失败';
      box.appendChild(ph);
    }
  }, true);

  // 吸顶筛选条状态：滚动到列表时加强描边/投影（与原版杂志工具栏一致）
  // 滚动监听只绑定一次；元素引用在 mount() 时更新（软导航会替换整个 <main>）
  var barEl = null;
  var syncBar = function () {
    if (!barEl) return;
    var rootStyle = getComputedStyle(document.documentElement);
    var hh = parseFloat(rootStyle.getPropertyValue('--subnav-top')) || parseFloat(rootStyle.getPropertyValue('--header-h')) || 76;
    var r = barEl.getBoundingClientRect();
    barEl.classList.toggle('is-stuck', r.height > 0 && r.top <= hh + 0.5);
  };
  (function () {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { syncBar(); ticking = false; });
    }, { passive: true });
    window.addEventListener('resize', syncBar);
  })();
  // 列数随视口变化（4 → 3 → 2 → 1 列）时，重新计算哪些年份交界格在行首（行首只显示年份标记，不画竖线）
  (function () {
    var raf = 0;
    window.addEventListener('resize', function () {
      if (raf) return;
      raf = window.requestAnimationFrame(function () { raf = 0; markColumns(); });
    });
  })();

  // ---------- 启动 / 软导航重挂载 ----------
  function mount() {
    var g = $('#mzGrid');
    if (!g) return;
    grid = g;
    barEl = $('#mzControls');
    openMenu = '';
    sheetOpen = false;
    // 清理软导航前遗留在 body 的筛选面板，并确保页面可滚动
    $$('body > #mzSheet').forEach(function (el) { el.remove(); });
    if (!isLightboxOpen() && !(modal && modal.classList.contains('is-open'))) document.body.classList.remove('is-locked');
    var note = $('#mzNote');
    if (note) note.textContent = '封面、内页与访谈按正式刊期整理；图片版权归原杂志与原权利人所有，仅作非商业粉丝展示。';
    renderAll();
    syncBar();
    window.requestAnimationFrame(markColumns);
  }
  mount();
  // 软导航切回杂志页：<main> 被整体替换为新的空 #mzGrid，检测到新节点即重新渲染
  (function () {
    var mainEl = document.getElementById('main');
    if (!mainEl || typeof MutationObserver === 'undefined') return;
    var mo = new MutationObserver(function () {
      var g = document.getElementById('mzGrid');
      if (g && g !== grid) { mount(); return; }
      // 软导航切走时：关闭详情 / 筛选面板并重算滚动锁定；清理遗留在 body 的面板节点
      if (!g) closeOverlaysSilent();
    });
    mo.observe(mainEl, { childList: true });
  })();
})();
