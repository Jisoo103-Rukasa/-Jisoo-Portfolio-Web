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
    blocks: ['首屏', '近期焦点', '跑马灯', '关于'] },
  { key: 'awards', file: 'awards.html', label: '荣誉', darkTop: true,
    title: '获奖与荣誉 · JISOO 作品档案',
    desc: 'JISOO 的勋章、奖杯与榜单认可：MAMA 大奖、金唱片奖、首尔国际电视节、戛纳国际剧集展 Madame Figaro 新星奖等。',
    blocks: ['获奖与荣誉'] },
  { key: 'fashion', file: 'fashion.html', label: '时尚',
    title: '时尚与代言 · JISOO 作品档案',
    desc: 'Dior、Cartier、Tommy Hilfiger、Alo Yoga、Self-Portrait、Dyson、Salomon——JISOO 的品牌大使版图与 2018–2026 时尚足迹。',
    blocks: ['时尚与代言'] },
  { key: 'music', file: 'music.html', label: '音乐', darkTop: true,
    title: '音乐作品 · JISOO 作品档案',
    desc: 'JISOO 音乐作品全收录：《ME》《AMORTAGE》《CLICK》《ADDICTED》《EYES CLOSED》与首张正规专辑《blur》，可在页面内直接试听。',
    blocks: ['音乐'] },
  { key: 'acting', file: 'acting.html', label: '影视',
    title: '影视作品 · JISOO 作品档案',
    desc: 'JISOO 主演剧集与电影：《雪滴花》《新乌托邦》《订阅男友》，以及特别出演《全知读者视角》。',
    blocks: ['影视'] },
  { key: 'gallery', file: 'gallery.html', label: '画报', darkTop: true,
    title: '画报与瞬间 · JISOO 作品档案',
    desc: 'JISOO 高清画报与日常图集：来自官方 Instagram 与微博 @ilovemyself_forJISOO 的 2721 张照片，沉浸式瀑布流浏览，支持按 微博 / Instagram 分类与年份筛选。',
    blocks: ['画报'], pageScripts: ['assets/js/gallery-bulk.js'] },
  { key: 'timeline', file: 'timeline.html', label: '年表', darkTop: true,
    title: '时间线 · JISOO 作品档案 | 精简与详细',
    desc: '从 2016 年 BLACKPINK 出道到 2027 年首张正规专辑《blur》，JISOO 的关键时刻一览；支持「精简 / 详细」切换，详细模式是带图、带分类与来源链接的消息档案。',
    blocks: ['时间线'] },
  { key: 'letters', file: 'letters.html', label: '留言',
    title: '留言簿 · JISOO 作品档案',
    desc: '写一句想对智秀说的话，贴到留言墙上。',
    blocks: ['留言'] }
];

const BLOCK_TO_PAGE = {
  '首屏': 'home', '近期焦点': 'home', '跑马灯': 'home', '关于': 'home',
  '音乐': 'music', '影视': 'acting', '获奖与荣誉': 'awards', '时尚与代言': 'fashion',
  '画报': 'gallery', '时间线': 'timeline', '留言': 'letters'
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
  head = head.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(page.title)}</title>`);
  head = head.replace(/(<meta name="description" content=")[^"]*(")/, `$1${escapeAttr(page.desc)}$2`);
  head = head.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${escapeAttr(page.title)}$2`);
  head = head.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${escapeAttr(page.desc)}$2`);
  head = head.replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${escapeAttr(page.title)}$2`);
  head = head.replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${escapeAttr(page.desc)}$2`);
  return head;
}

const LETTER_START = '  <!-- ============ 开场信 ============ -->';
const NAV_COMMENT = '  <!-- ============ 导航 ============ -->';
function stripLetter(base) {
  const a = base.indexOf(LETTER_START);
  const b = base.indexOf(NAV_COMMENT);
  if (a < 0 || b < 0) return base;
  return base.slice(0, a) + base.slice(b);
}

const pagerHTML = (page) => {
  const i = PAGES.findIndex((p) => p.key === page.key);
  const prev = PAGES[(i - 1 + PAGES.length) % PAGES.length];
  const next = PAGES[(i + 1) % PAGES.length];
  return `
    <nav class="page-pager" aria-label="栏目翻页">
      <a class="page-pager-link page-pager-link--prev" href="${prev.file}"><span>← 上一栏</span><b>${prev.label}</b></a>
      <a class="page-pager-link page-pager-link--next" href="${next.file}"><span>下一栏 →</span><b>${next.label}</b></a>
    </nav>
  `;
};

for (const page of PAGES) {
  let base = beforeMain;
  if (page.key !== 'home') {
    base = stripLetter(base).replace('<body class="is-locked">', page.darkTop ? '<body class="theme-dark-top">' : '<body>');
  }
  const headEnd = base.indexOf('</head>');
  const head = makeHead(base.slice(0, headEnd), page);
  const bodyTop = base.slice(headEnd);
  const scripts = (page.pageScripts || []).map((s) => `\n    <script src="${s}" data-page-script></script>`).join('');
  const main = `<main id="main" class="page-main" data-page="${page.key}">${blocks.get(page.key)}${pagerHTML(page)}${scripts}\n  `;
  // 站点页脚（品牌 + 全站链接 + 免责声明）只在首页出现：
  // 其它页面直接带 hidden 属性输出（避免首屏闪一下），软导航时由 app.js 的 mountPage 同步显隐。
  const tail = page.key === 'home' ? afterMain : afterMain.replace('<footer class="site-footer">', '<footer class="site-footer" hidden>');
  const out = head + bodyTop + main + tail;
  // Keep the repo's CRLF line endings so regenerated pages only diff on real changes.
  fs.writeFileSync(path.join(ROOT, page.file), out.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n'), 'utf8');
  console.log('generated', page.file, (out.length / 1024).toFixed(1) + 'KB');
}
