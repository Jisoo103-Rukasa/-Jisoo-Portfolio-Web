// 多页面构建脚本：从 src/index.html（母版，含全部页面区块）拆分生成根目录的 9 个页面。
// 用法：node tools/build-pages.js
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src', 'index.html');

const PAGES = [
  { key: 'home', file: 'index.html', label: '首页',
    title: 'JISOO 作品档案 · 金智秀 | 在每一帧里，遇见金智秀',
    desc: 'JISOO（金智秀）非官方粉丝作品档案：音乐作品、影视剧集、获奖荣誉、时尚代言、画报瞬间与大事年表。从 BLACKPINK 到 BLISSOO，收藏每一个阶段的她。',
    blocks: ['首屏', '近期焦点', '最新动态', '跑马灯', '关于'] },
  { key: 'music', file: 'music.html', label: '音乐', darkTop: true,
    title: '音乐作品 · JISOO 作品档案',
    desc: 'JISOO 音乐作品全收录：《ME》《AMORTAGE》《CLICK》《ADDICTED》《EYES CLOSED》与首张正规专辑《blur》，可在页面内直接试听。',
    blocks: ['音乐'] },
  { key: 'magazine', file: 'magazine.html', label: '杂志',
    title: '杂志封面 · JISOO 作品档案',
    desc: 'JISOO 杂志封面与内页大片合集：VOGUE、ELLE、BAZAAR、W Korea、GQ、Dazed 等，记录每一次登封与定格。',
    blocks: ['杂志'], pageScripts: ['assets/js/magazine-archive-data.js?v=20270102z113', 'assets/js/magazine-archive.js?v=20270102z113'] },
  { key: 'fashion', file: 'fashion.html', label: '时尚',
    title: '时尚与代言 · JISOO 作品档案',
    desc: 'Dior、Cartier、Tommy Hilfiger、Alo Yoga、Self-Portrait、Dyson、Salomon、VITADAY、Pokémon 宝可梦——JISOO 的品牌大使与合作档案，以及 2015–2026 时尚足迹。',
    blocks: ['时尚与代言'], pageScripts: ['assets/js/fashion-brands-data.js?v=20270101z111', 'assets/js/fashion-brands.js?v=20261231z106'] },
  { key: 'acting', file: 'acting.html', label: '影视',
    title: '影视作品 · JISOO 作品档案',
    desc: 'JISOO 主演剧集与电影：《雪滴花》《新乌托邦》《订阅男友》，以及特别出演《全知读者视角》。',
    blocks: ['影视'] },
  { key: 'gallery', file: 'gallery.html', label: '画报', darkTop: true,
    title: '画报与瞬间 · JISOO 作品档案',
    desc: 'JISOO 高清画报与日常图集：来自官方 Instagram 与微博大粉的 2815 张照片，沉浸式瀑布流浏览，支持按 微博 / Instagram 分类与年份筛选。',
    blocks: ['画报'], pageScripts: ['assets/js/gallery-bulk.js?v=20261231z109', 'assets/js/little-world-data.js?v=20261231z102', 'assets/js/little-world.js?v=20261231z108'] },
  { key: 'awards', file: 'awards.html', label: '荣誉', darkTop: true,
    title: '获奖与荣誉 · JISOO 作品档案',
    desc: 'JISOO 的勋章、奖杯与榜单认可：MAMA 大奖、金唱片奖、首尔国际电视节、戛纳国际剧集展 Madame Figaro 新星奖等。',
    blocks: ['获奖与荣誉'] },
  { key: 'timeline', file: 'timeline.html', label: '年表', darkTop: true,
    title: '时间线 · JISOO 作品档案 | 精简与详细',
    desc: '从 1995 年出生、出道前练习生时期到 2027 年首张正规专辑《blur》，JISOO 的关键时刻一览；支持「精简 / 详细」切换，详细模式是带图、带分类与来源链接的消息档案。',
    blocks: ['时间线'] },
  { key: 'letters', file: 'letters.html', label: '留言',
    title: '留言簿 · JISOO 作品档案',
    desc: '写一句想对智秀说的话，贴到留言墙上；留言经机器 + 人工审核后公开。',
    blocks: ['留言'] },
  { key: 'news', file: 'news.html', label: '动态',
    title: '最新动态 · JISOO 作品档案',
    desc: 'JISOO 最新公开动态：官方 YouTube、BLISSOO 官网、维基百科与公开新闻源自动采集，按事件去重、翻译、人工审核后发布，支持按分类、来源、时间与关键词筛选。',
    blocks: ['动态'], pageScripts: ['assets/js/share-pages.js?v=20261226z84'] }
];

const BLOCK_TO_PAGE = {
  '首屏': 'home', '近期焦点': 'home', '最新动态': 'home', '跑马灯': 'home', '关于': 'home',
  '音乐': 'music', '影视': 'acting', '获奖与荣誉': 'awards', '时尚与代言': 'fashion',
  '画报': 'gallery', '杂志': 'magazine', '时间线': 'timeline', '留言': 'letters', '动态': 'news'
};

const src = fs.readFileSync(SRC, 'utf8');
const MAIN_OPEN = '<main id="main">';
const mainStart = src.indexOf(MAIN_OPEN);
const mainEnd = src.indexOf('</main>');
if (mainStart < 0 || mainEnd < 0) throw new Error('找不到 <main id="main"> 或 </main>');
const beforeMain = src.slice(0, mainStart);
const mainInner = src.slice(mainStart + MAIN_OPEN.length, mainEnd);
const afterMain = src.slice(mainEnd); // 从 </main> 开始

// ---- 拆分 main 内的区块
const rawParts = mainInner.split(/(?=<!-- ============ )/).map((s) => s.trim()).filter(Boolean);
const blocks = new Map();
for (const part of rawParts) {
  const m = part.match(/^<!-- ={3,}\s*([^=]+?)\s*={3,}\s*-->/);
  const title = m ? m[1].trim() : '';
  const page = BLOCK_TO_PAGE[title];
  if (!page) { console.warn('未识别区块，已跳过：', title || part.slice(0, 40)); continue; }
  blocks.set(page, (blocks.get(page) || '') + '\n\n    ' + part.replace(/\s+$/, '') + '\n');
}
for (const p of PAGES) {
  if (!blocks.get(p.key)) throw new Error('页面缺少区块：' + p.key);
}

const escapeAttr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function makeHead(base, page) {
  let head = base;
  const pageUrl = page.file === 'index.html' ? 'https://jisooforever.click/' : `https://jisooforever.click/${page.file}`;
  head = head.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(page.title)}</title>`);
  head = head.replace(/(<meta name="description" content=")[^"]*(")/, `$1${escapeAttr(page.desc)}$2`);
  head = head.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${escapeAttr(page.title)}$2`);
  head = head.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${escapeAttr(page.desc)}$2`);
  head = head.replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${escapeAttr(page.title)}$2`);
  head = head.replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${escapeAttr(page.desc)}$2`);
  head = head.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${pageUrl}$2`);
  head = head.replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${pageUrl}$2`);
  return head;
}

const LETTER_START = '  <!-- ============ 开场信 ============ -->';
const ENTRY_START = '  <!-- ============ 弱网启动 ============ -->';
function stripLetter(base) {
  const a = base.indexOf(LETTER_START);
  const b = base.indexOf(ENTRY_START);
  if (a < 0 || b < 0) return base;
  return base.slice(0, a) + base.slice(b);
}

const pagerHTML = (page) => {
  const i = PAGES.findIndex((p) => p.key === page.key);
  const prev = PAGES[(i - 1 + PAGES.length) % PAGES.length];
  const next = PAGES[(i + 1) % PAGES.length];
  return `
    <nav class="page-pager" aria-label="栏目翻页">
      <a class="page-pager-link page-pager-link--prev" href="${prev.file}"><span>上一栏</span><b>${prev.label}</b></a>
      <a class="page-pager-link page-pager-link--next" href="${next.file}"><span>下一栏</span><b>${next.label}</b></a>
    </nav>
  `;
};

for (const page of PAGES) {
  let base = beforeMain;
  if (page.key !== 'home') {
    base = stripLetter(base).replace('<body class="is-locked">', page.darkTop ? '<body class="theme-dark-top' + (['awards', 'gallery', 'music', 'timeline'].includes(page.key) ? ' nav-plain-hover' : '') + '">' : '<body>');
  }
  const headEnd = base.indexOf('</head>');
  const head = makeHead(base.slice(0, headEnd), page);
  const bodyTop = base.slice(headEnd);
  const scripts = (page.pageScripts || []).map((s) => `\n    <script defer src="${s}" data-page-script></script>`).join('');
  // 非首页把首屏主标题提升为 h1（每页一个 h1，利于可访问性与搜索收录；样式由 .section-title 控制不变）
  let pageBlocks = blocks.get(page.key);
  if (page.key !== 'home') pageBlocks = pageBlocks.replace(/<h2 class="section-title">([\s\S]*?)<\/h2>/, '<h1 class="section-title">$1</h1>');
  const main = `<main id="main" class="page-main" data-page="${page.key}">${pageBlocks}${pagerHTML(page)}${scripts}\n  `;
  // 站点页脚（品牌 + 全站链接 + 免责声明）只在首页出现：
  // 其它页面直接带 hidden 属性输出（避免首屏闪一下），软导航时由 app.js 的 mountPage 同步显隐。
  const tail = page.key === 'home' ? afterMain : afterMain.replace('<footer class="site-footer">', '<footer class="site-footer" hidden>');
  const out = head + bodyTop + main + tail;
  // Keep the repo's CRLF line endings so regenerated pages only diff on real changes.
  fs.writeFileSync(path.join(ROOT, page.file), out.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n'), 'utf8');
  console.log('generated', page.file, (out.length / 1024).toFixed(1) + 'KB');
}

// ---- 生成全站搜索用的静态区块数据（获奖与荣誉、时尚与代言）
// 直接解析母版 HTML，保持「单一数据源」，避免在搜索索引里手工维护重复条目。
function stripHtml(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function buildSearchStatic(source) {
  const awards = [];
  const brands = [];
  const fashionMiles = [];

  const awStart = source.indexOf('<!-- ============ 获奖与荣誉 ============ -->');
  const faStart = source.indexOf('<!-- ============ 时尚与代言 ============ -->');
  const gaStart = source.indexOf('<!-- ============ 画报 ============ -->');
  const awHtml = awStart >= 0 && faStart > awStart ? source.slice(awStart, faStart) : '';
  const faHtml = faStart >= 0 && gaStart > faStart ? source.slice(faStart, gaStart) : '';

  // 勋章
  let idx = 0;
  for (const m of awHtml.matchAll(/<article class="award-medal[^"]*"[\s\S]*?<\/article>/g)) {
    const b = m[0];
    const year = (b.match(/award-medal-year[^>]*>(\d{4})</) || [])[1] || '';
    const title = stripHtml((b.match(/<h3>([\s\S]*?)<\/h3>/) || [])[1]);
    const desc = stripHtml((b.match(/<p>([\s\S]*?)<\/p>/) || [])[1]);
    awards.push({ k: 'medal', year, title, sub: desc, text: `${title} ${desc} 勋章`, sel: '.award-medal', idx: idx++ });
  }
  // 主要获奖
  idx = 0;
  for (const m of awHtml.matchAll(/<article class="award-card[^"]*"[\s\S]*?<\/article>/g)) {
    const b = m[0];
    const year = (b.match(/award-year">(\d{4})</) || [])[1] || '';
    const name = stripHtml((b.match(/award-name">([\s\S]*?)<\/h4>/) || [])[1]);
    const en = stripHtml((b.match(/award-en">([\s\S]*?)<\/p>/) || [])[1]);
    const desc = stripHtml((b.match(/award-desc">([\s\S]*?)<\/p>/) || [])[1]);
    const org = stripHtml((b.match(/award-org">([\s\S]*?)<\/span>/) || [])[1]);
    const work = stripHtml((b.match(/award-work">([\s\S]*?)<\/span>/) || [])[1]);
    awards.push({
      k: 'win', year, title: name,
      sub: [en, org, work].filter(Boolean).join(' · '),
      text: [name, en, desc, org, work, '获奖'].join(' '),
      sel: '.award-card', idx: idx++
    });
  }
  // 提名记录
  const nomBlock = (awHtml.match(/<ul class="award-nom">([\s\S]*?)<\/ul>/) || [])[1] || '';
  idx = 0;
  for (const m of nomBlock.matchAll(/<li><b>(\d{4})<\/b><span>([\s\S]*?)<\/span><em>([\s\S]*?)<\/em><\/li>/g)) {
    const title = stripHtml(m[2]);
    const work = stripHtml(m[3]);
    awards.push({ k: 'nom', year: m[1], title, sub: `提名 · ${work}`, text: `${m[1]} ${title} ${work} 提名`, sel: '.award-nom li', idx: idx++ });
  }
  // 音乐节目一位
  const showBlock = (awHtml.match(/<ul class="award-show-list">([\s\S]*?)<\/ul>/) || [])[1] || '';
  idx = 0;
  for (const m of showBlock.matchAll(/<li><b>(\d{4})<\/b><span>([\s\S]*?)<\/span><em>([\s\S]*?)<\/em><\/li>/g)) {
    const title = stripHtml(m[2]);
    const cnt = stripHtml(m[3]);
    awards.push({ k: 'show', year: m[1], title, sub: `音乐节目一位 · ${cnt}`, text: `${m[1]} ${title} ${cnt} 音乐节目 一位 冠军`, sel: '.award-show-list li', idx: idx++ });
  }
  // 音乐节目一位 · 统计数字
  const statsBlock = (awHtml.match(/<div class="award-show-stats">([\s\S]*?)<\/div>\s*<ul class="award-show-list">/) || [])[1] || '';
  idx = 0;
  for (const m of statsBlock.matchAll(/<div class="award-stat[^"]*">([\s\S]*?)<\/div>/g)) {
    const inner = m[1];
    const num = stripHtml((inner.match(/<b[^>]*>([\s\S]*?)<\/b>/) || [])[1]);
    const label = stripHtml((inner.match(/<span>([\s\S]*?)<\/span>/) || [])[1]);
    if (!label) continue;
    awards.push({ k: 'stat', year: '', title: label, sub: num, text: label + ' ' + num + ' 音乐节目 一位 冠军 统计', sel: '.award-show-stats .award-stat', idx: idx++ });
  }
  // 榜单与美貌认可
  const listBlock = (awHtml.match(/<ul class="award-lists">([\s\S]*?)<\/ul>/) || [])[1] || '';
  idx = 0;
  for (const m of listBlock.matchAll(/<li><b>(\d{4})<\/b><span>([\s\S]*?)<\/span><\/li>/g)) {
    const title = stripHtml(m[2]);
    awards.push({ k: 'list', year: m[1], title, sub: '榜单与美貌认可', text: `${m[1]} ${title} 榜单 美貌 认可`, sel: '.award-lists li', idx: idx++ });
  }

  // 时尚品牌
  idx = 0;
  for (const m of faHtml.matchAll(/<article class="brand-card[^"]*"[\s\S]*?<\/article>/g)) {
    const b = m[0];
    const name = stripHtml((b.match(/brand-name">([\s\S]*?)<\/h3>/) || [])[1]);
    const role = stripHtml((b.match(/brand-role">([\s\S]*?)<\/p>/) || [])[1]);
    const note = stripHtml((b.match(/brand-note">([\s\S]*?)<\/p>/) || [])[1]);
    const since = stripHtml((b.match(/brand-since">([\s\S]*?)<\/span>/) || [])[1]);
    const badge = stripHtml((b.match(/brand-badge">([\s\S]*?)<\/span>/) || [])[1]);
    brands.push({ name, role, note, since, badge, year: (since.match(/(\d{4})/) || [])[1] || '', idx: idx++ });
  }
  // 时尚足迹
  const milesBlock = (faHtml.match(/<ul class="fashion-miles">([\s\S]*?)<\/ul>/) || [])[1] || '';
  idx = 0;
  for (const m of milesBlock.matchAll(/<li><b>(\d{4})<\/b><span>([\s\S]*?)<\/span><\/li>/g)) {
    const text = stripHtml(m[2]);
    fashionMiles.push({ year: m[1], text, idx: idx++ });
  }

  const data = { generatedAt: new Date().toISOString().slice(0, 10), awards, brands, fashionMiles };
  const out = '/* 由 tools/build-pages.js 自动生成（源：src/index.html 的「获奖与荣誉」「时尚与代言」区块），请勿手动修改 */\n'
    + 'window.JISOO_SEARCH_STATIC = ' + JSON.stringify(data, null, 1) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'assets', 'js', 'search-static.js'), out, 'utf8');
  console.log('generated assets/js/search-static.js', `awards=${awards.length} brands=${brands.length} miles=${fashionMiles.length}`);
}

buildSearchStatic(src);
