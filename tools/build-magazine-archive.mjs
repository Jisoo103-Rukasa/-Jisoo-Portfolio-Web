#!/usr/bin/env node
// ============================================================================
// JISOO ARCHIVE · 杂志档案数据构建脚本（V2 图库版）
// ----------------------------------------------------------------------------
// 输入（默认 D:/JISOO-Magazine-V2，自动定位解压后的两个分包目录；可用 --src 覆盖）：
//   gallery-data.json（主数据：110 期 / 846 张图片，images[].role / sha256 / source_url / rights）
//   02_本版图库及附录.csv（逐图来源、来源类型、最终路径、原路径）
//   03_重复映射.csv（重复不再复制 → duplicateMap）
//   04_排除和备查.csv（排除 / 备查，不入图库，不复制到公网）
//   08_访谈及编辑报道.csv（访谈 21 条）
// 保留项（--prev，默认读取 V2 导入前的备份数据，避免重复构建时丢失）：
//   旧版已写好的逐期说明（非统一模板）、别名、legacy 微博帖映射、同组拍摄关联、已整理访谈
// 输出：
//   assets/js/magazine-archive-data.js → window.JISOO_MAGAZINE_ARCHIVE
// 原则：
//   · 以 gallery-data.json 每期 images 数组为准：不再次去重、不删图、不限制每期数量。
//   · 原图路径 = assets/img/magazine/v2/<images/ 之后的相对路径>；缩略图 = assets/img/magazine/v2-thumbs/<ID>.webp。
//   · 角色：封面 cover / 封面候选版本 cover_variant / 编辑内页 editorial 为主图；
//     实体刊页扫描 print_scan / 采访页扫描 interview_scan / 拍摄花絮 bts / 刊内广告 in_mag_ad /
//     品牌刊物 brand_publication / 历史回顾 retrospective 为附录（独立分区，不计正式封面或内页）。
//   · 未确定刊期（year=unknown）标「待核验」，不虚构标题或日期。
//   · 所有图片仍为候选（needs_review），verified 计数为 0；来源与授权待核，不自动公开发布。
// 用法：node tools/build-magazine-archive.mjs [--src <dir>] [--prev <file>]
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (flag, def) => { const i = process.argv.indexOf(flag); return i >= 0 ? process.argv[i + 1] : def; };
const SRC = arg('--src', 'D:/JISOO-Magazine-V2');
const PREV = arg('--prev', 'E:/WorkBuddy/2026-12-24-21-02-18/.tools/backups/magazine-v2-images-pre-20261230/assets/js/magazine-archive-data.js');
const OUT = path.join(ROOT, 'assets', 'js', 'magazine-archive-data.js');

// ---------------------------- 定位解压目录与 CSV ----------------------------
function findFile(dir, name, depth = 3) {
  if (!fs.existsSync(dir)) return null;
  const direct = path.join(dir, name);
  if (fs.existsSync(direct)) return direct;
  if (depth <= 0) return null;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const hit = findFile(path.join(dir, ent.name), name, depth - 1);
    if (hit) return hit;
  }
  return null;
}
const DATA_FILE = findFile(SRC, 'gallery-data.json', 4);
if (!DATA_FILE) throw new Error(`未找到 gallery-data.json：${SRC}`);
const SRC_DIR = path.dirname(DATA_FILE);
const PART_DIRS = [];
for (const ent of fs.readdirSync(SRC, { withFileTypes: true })) {
  if (ent.isDirectory()) PART_DIRS.push(path.join(SRC, ent.name));
}
// 递归收集所有含 images/ 的分包根目录（用于核对原图实际所在位置）
function findImageRoots(dir, depth = 4, acc = []) {
  if (depth < 0 || !fs.existsSync(dir)) return acc;
  if (fs.existsSync(path.join(dir, 'images')) && fs.statSync(path.join(dir, 'images')).isDirectory()) acc.push(dir);
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.isDirectory() && ent.name !== 'images' && ent.name !== 'private_reference') findImageRoots(path.join(dir, ent.name), depth - 1, acc);
  }
  return acc;
}
const IMAGE_ROOTS = findImageRoots(SRC);

function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQ = false;
  const s = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQ) {
      if (c === '"') { if (s[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); field = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
    else if (c === '\r') { /* skip */ }
    else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift() || [];
  return rows.map((r) => { const o = {}; head.forEach((h, i) => { o[h] = r[i] == null ? '' : r[i]; }); return o; });
}
const readCSV = (name) => { const f = path.join(SRC_DIR, name); return fs.existsSync(f) ? parseCSV(fs.readFileSync(f, 'utf8')) : []; };

const DATA = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const KEEP = readCSV('02_本版图库及附录.csv');
const DUP = readCSV('03_重复映射.csv');
const OUTLIST = readCSV('04_排除和备查.csv');
const IV = readCSV('08_访谈及编辑报道.csv');

// ---------------------------- 旧版数据（保留既有详情 / 访谈 / legacy 映射） ----------------------------
function loadArchiveData(file) {
  try {
    if (!fs.existsSync(file)) return null;
    const ctx = { window: {} };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
    return ctx.window.JISOO_MAGAZINE_ARCHIVE || null;
  } catch (e) { console.warn('prev archive data skipped:', e.message); return null; }
}
const PREV_DATA = loadArchiveData(PREV);
const prevByIssue = new Map();
if (PREV_DATA && Array.isArray(PREV_DATA.issues)) PREV_DATA.issues.forEach((it) => prevByIssue.set(it.issueId, it));

let legacyItems = [];
try {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets', 'js', 'magazine-data.js'), 'utf8'), ctx);
  legacyItems = (ctx.window.JISOO_MAGAZINE || {}).items || [];
} catch (e) { console.warn('legacy magazine-data.js skipped:', e.message); }

// ---------------------------- 角色与分区 ----------------------------
const ROLE_LABEL = {
  cover: '封面',
  cover_variant: '封面候选版本',
  editorial: '编辑内页',
  print_scan: '实体刊页扫描',
  interview_scan: '采访页扫描',
  bts: '拍摄花絮',
  in_mag_ad: '刊内广告',
  brand_publication: '品牌刊物',
  retrospective: '历史回顾'
};
const ROLE_ORDER = { cover: 0, cover_variant: 1, editorial: 2, print_scan: 3, interview_scan: 4, bts: 5, in_mag_ad: 6, brand_publication: 7, retrospective: 8 };
const APPENDIX_ROLES = ['print_scan', 'interview_scan', 'bts', 'in_mag_ad', 'brand_publication', 'retrospective'];
const MAIN_ROLES = ['cover', 'cover_variant', 'editorial'];
const sectionOf = (role) => (MAIN_ROLES.includes(role) ? (role === 'editorial' ? 'editorial' : 'cover') : 'appendix');

// ---------------------------- 文本解析：刊名 / 地区 / 期号 ----------------------------
const PUB_RULES = [
  [/VOGUE\s*服饰与美容|VOGUE\s*China|Vogue\s*China/i, 'VOGUE', '中国'],
  [/时尚芭莎/, "Harper's BAZAAR", '中国'],
  [/Harper['’]?s?\s*BAZAAR|BAZAAR/i, "Harper's BAZAAR", ''],
  [/VOGUE/i, 'VOGUE', ''],
  [/ELLE/i, 'ELLE', ''],
  [/Marie\s*Claire/i, 'Marie Claire', ''],
  [/DAZED/i, 'DAZED', ''],
  [/W\s*Korea/i, 'W Korea', '韩国'],
  [/\bGQ\b/, 'GQ', ''],
  [/NYLON/i, 'NYLON', ''],
  [/1st\s*Look/i, '1st Look', '韩国'],
  [/HIGH\s*CUT/i, 'HIGH CUT', '韩国'],
  [/Popteen/i, 'Popteen', '日本'],
  [/S\s*Cawaii/i, 'S Cawaii', '日本'],
  [/Madame\s*FIGARO/i, 'Madame FIGARO', ''],
  [/Numero/i, 'Numero', ''],
  [/ZIPPER/i, 'ZIPPER', '日本'],
  [/SHEL'?TTER/i, "SHEL'TTER", '日本'],
  [/Ceci|CéCi/i, 'Ceci', '韩国'],
  [/Allure/i, 'Allure', ''],
  [/InStyle/i, 'InStyle', ''],
  [/Rolling\s*Stone/i, 'Rolling Stone', '美国'],
  [/TIME/, 'TIME', '美国'],
  [/Billboard/i, 'Billboard', '美国'],
  [/Noblesse/i, 'Noblesse', ''],
  [/Esquire/i, 'Esquire', ''],
  [/Citta\s*Bella/i, 'Citta Bella', ''],
  [/LE\s*MAGAZiNE/i, 'LE MAGAZINE', ''],
  [/Dior\s*Magazine/i, 'Dior Magazine', ''],
  [/\bWWD\b/i, 'WWD', ''],
  [/V\s*中文版/i, 'V', '中国'],
  [/V\s*Magazine/i, 'V Magazine', '美国'],
  [/《T》|T》中文版/, 'T', '中国'],
  [/K-SOCIETY/i, 'K-SOCIETY', ''],
  [/K!\s*WORLD/i, 'K! WORLD', ''],
  [/Teenage/i, 'Teenage', '']
];
const REGION_RULES = [
  [/Hong\s*Kong|\bHK\b/i, '中国香港'],
  [/Taiwan|台湾/i, '中国台湾'],
  [/Korea|한국/i, '韩国'],
  [/Japan|東京|Tokyo/i, '日本'],
  [/USA|\bUS\b|United States/i, '美国'],
  [/Thailand/i, '泰国'],
  [/Singapore/i, '新加坡'],
  [/Malaysia/i, '马来西亚'],
  [/Vietnam/i, '越南'],
  [/Indonesia/i, '印度尼西亚'],
  [/Australia/i, '澳大利亚'],
  [/Brasil|Brazil/i, '巴西'],
  [/France/i, '法国'],
  [/China|服饰与美容|时尚芭莎|世界时装之苑|中文版/i, '中国'],
  [/\bUK\b|United Kingdom/i, '英国']
];
function parsePublication(title) {
  for (const [re, pub, defRegion] of PUB_RULES) {
    if (re.test(title)) return { publication: pub, defaultRegion: defRegion };
  }
  return { publication: '', defaultRegion: '' };
}
function parseRegion(title, defaultRegion) {
  for (const [re, region] of REGION_RULES) if (re.test(title)) return region;
  return defaultRegion || '';
}
const pad2 = (n) => String(n).padStart(2, '0');
function parseIssueMeta(row) {
  const id = row.issue_id, title = row.title;
  const { publication, defaultRegion } = parsePublication(title);
  const editionRegion = parseRegion(title, defaultRegion);
  const yearRaw = String(row.year == null ? '' : row.year);
  const issueYear = /^\d{4}$/.test(yearRaw) ? Number(yearRaw) : null;
  let month = null;
  const mm = id.match(/^\d{4}(\d{2})_/);
  if (mm && issueYear) month = Number(mm[1]);
  let season = null;
  for (const k of ['春季', '夏季', '秋季', '冬季']) if (title.includes(k)) { season = k; month = null; }
  // 已核实/文档指出的特例（与旧版保持一致，不虚构月份）
  if (id === '202009_dazed') { month = 10; season = null; }              // DAZED 第155期：10 月刊，9 月公布
  if (id === '202601-02_vogue-sg-digital') { month = null; }             // 1/2 月合刊数码封面
  if (id === '2023_elle-hongkong-digital') { month = null; }             // 仅知 2023 数字封面
  if (id === '202503_billboard') { month = null; }                       // 准确刊期待核验
  if (id === '202006_elle-unknown') { month = null; }                    // 6–7 月刊期待核
  if (id === '202605_vmagazine') { month = null; season = '夏季'; }
  let volumeOrNumber = '';
  const v1 = title.match(/Vol\.?\s*(\d+)/i); if (v1) volumeOrNumber = `Vol.${v1[1]}`;
  const v2 = title.match(/第\s*(\d+)\s*期/); if (!volumeOrNumber && v2) volumeOrNumber = `第 ${v2[1]} 期`;
  const v3 = title.match(/\bV(\d{2,4})\b/); if (!volumeOrNumber && v3) volumeOrNumber = `V${v3[1]}`;
  return {
    issueId: id, displayTitle: title, issueYear, issueMonth: month, issueSeason: season,
    volumeOrNumber, issueLabel: title, publication, editionRegion,
    yearLabel: issueYear ? null : '待核验'
  };
}
function mapScope(s) {
  const v = String(s || '');
  if (/JISOO cover\/editorial candidate/i.test(v)) return 'solo';
  if (/双人|duo/i.test(v)) return 'duo';
  if (/团体|BLACKPINK group|\bgroup\b/i.test(v)) return 'group';
  return 'unknown';
}
function deriveFormat(meta, assets) {
  const covers = assets.filter((a) => a.role === 'cover' || a.role === 'cover_variant');
  if (!covers.length) return 'editorial_only';
  const t = `${meta.displayTitle} ${meta.issueId}`;
  if (/数字|数码|电子|digital/i.test(t)) return 'digital_cover';
  if (/别册|副刊|supplement/i.test(t)) return 'supplement';
  if (/特刊|特别版|特别刊|special|Big Black Book|WAVE|假日特刊/i.test(t)) return 'special';
  return 'print_cover';
}

// ---------------------------- 来源标签 ----------------------------
const SOURCE_TYPE_LABEL = {
  legacy_weibo_post: '微博公开帖（@Perisoo_小球 / @逻辑画像 等整理）',
  publisher: '杂志 / 品牌官方发布',
  'publisher via crosslink': '杂志官方发布（交叉链接）',
  'publisher retrospective': '杂志官方回顾',
  agency: '艺人公司官方报道',
  media: '媒体报道',
  'editorial media republication': '媒体转载',
  'fan archive': '粉丝索引（待核实）',
  'fan archive / not individually verified': '粉丝索引（未逐项核实）'
};
const sourceTypeLabel = (t) => SOURCE_TYPE_LABEL[String(t || '').trim()] || (t || '来源待核实');

// ---------------------------- 逐图清单（02 CSV）索引 ----------------------------
const keepById = new Map();
for (const r of KEEP) keepById.set(r.ID, r);

// ---------------------------- 访谈映射（08 CSV → 刊期） ----------------------------
const IV_MAP = {
  '2017-12|InStyle Korea': '201712_instyle',
  '2019-06|Harper’s BAZAAR Korea': '201906_harpers-bazaar',
  '2020-10|DAZED Korea': '202009_dazed',
  '2020-10|ELLE US': '202010_elle',
  '2022-09|Marie Claire Korea': '202209_marie-claire',
  '2023-01|Marie Claire Korea': '202301_marie-claire',
  '2023-03|VOGUE France': '202303_vogue',
  '2023-08|ELLE Korea': '202308_elle',
  '2023-09|Marie Claire Korea': '202309_marie-claire',
  '2023|ELLE Hong Kong 数字封面': '2023_elle-hongkong-digital',
  '2024-06|VOGUE Hong Kong': '202406_vogue',
  '2024-12|ELLE Korea': '202412_elle',
  '2025-04|VOGUE Korea': '202504_vogue',
  '2025|VOGUE Singapore 数字版': '202506_vogue-sg-digital',
  '2025-07|ELLE Korea': '202507_elle',
  '2025-11|GQ Korea': '202511_gq',
  '2025-12|ELLE Korea': '202512_elle',
  '2026-02|ELLE Hong Kong': '202602_elle-hongkong',
  '2026|Esquire Korea 特刊': '202603_esquire',
  '2026-03|Billboard Brasil': '202603_billboard-brazil',
  '2026 Summer · V160|V Magazine': '202605_vmagazine'
};
const v2IssueIds = new Set(DATA.issues.map((x) => x.issue_id));
const interviewsByIssue = new Map();
if (IV.length) {
  for (const r of IV) {
    const key = `${r.issue_period}|${r.publication}`;
    const issueId = IV_MAP[key];
    if (!issueId || !v2IssueIds.has(issueId)) throw new Error(`访谈未映射到刊期: ${key}`);
    if (!interviewsByIssue.has(issueId)) interviewsByIssue.set(issueId, []);
    const lang = /繁中/.test(r.source_type) ? 'zh-Hant' : 'zh-Hans';
    interviewsByIssue.get(issueId).push({
      title: `${r.publication} · ${r.source_type}`,
      url: r.source_url || '',
      language: lang,
      sourceType: r.source_type || '',
      summaryZh: r.chinese_summary_or_report_note || '',
      publishedAt: null,
      note: r.usage_note || ''
    });
  }
} else if (PREV_DATA) {
  // 兜底：若清单缺少 08 表，保留旧版已整理访谈
  for (const it of PREV_DATA.issues) if (it.interviews && it.interviews.length) interviewsByIssue.set(it.issueId, it.interviews);
}

// ---------------------------- 生成主列表刊期（110 期） ----------------------------
const TEMPLATE_NOTE = '按正式刊期、版本与原刊图片核实后，收录封面与编辑画报；未核实内容暂不显示。';
const issues = DATA.issues.map((row) => {
  const meta = parseIssueMeta(row);
  const prev = prevByIssue.get(meta.issueId) || null;
  const assets = (row.images || []).map((im) => {
    const csv = keepById.get(im.id) || {};
    const role = im.role;
    const sub = String(im.path).replace(/^images\//, '');
    return {
      id: im.id,
      role,
      roleLabel: ROLE_LABEL[role] || role,
      roleReview: csv['原分类'] === 'group_editorial_review' ? 'group_editorial_review' : '',
      section: sectionOf(role),
      path: `assets/img/magazine/v2/${sub}`,
      thumb: `assets/img/magazine/v2-thumbs/${im.id}.webp`,
      width: Number(im.width) || 0,
      height: Number(im.height) || 0,
      sha256: im.sha256 || '',
      sourceUrl: im.source_url || csv['原刊来源'] || '',
      sourceType: csv['来源类型'] || '',
      sourceLabel: sourceTypeLabel(csv['来源类型']),
      origin: csv['来源'] === '网站原图库' ? 'existing_repo' : 'supplemental',
      originLabel: csv['来源'] || '',
      rightsStatus: im.rights || '使用权未核实；仅供研究/整理，不自动公开',
      verificationStatus: 'needs_review'
    };
  });
  assets.sort((a, b) => {
    const ra = ROLE_ORDER[a.role] == null ? 99 : ROLE_ORDER[a.role];
    const rb = ROLE_ORDER[b.role] == null ? 99 : ROLE_ORDER[b.role];
    if (ra !== rb) return ra - rb;
    return String(a.id).localeCompare(String(b.id));
  });
  const covers = assets.filter((a) => a.role === 'cover' || a.role === 'cover_variant');
  const editorial = assets.filter((a) => a.role === 'editorial');
  const appendix = assets.filter((a) => a.section === 'appendix');
  const appendixByRole = {};
  APPENDIX_ROLES.forEach((r) => { const n = appendix.filter((a) => a.role === r).length; if (n) appendixByRole[r] = n; });
  const format = deriveFormat(meta, assets);
  const appendixOnly = !!row.is_appendix_only;
  const peopleScope = mapScope(row.scope);
  const interviews = interviewsByIssue.get(meta.issueId) || [];
  const aliases = new Set([meta.displayTitle]);
  if (prev) (prev.aliases || []).forEach((x) => aliases.add(x));
  const variants = covers.map((a, i) => ({
    id: `v-${a.id}`,
    label: (covers.length > 1 ? (a.role === 'cover_variant' ? '封面版本 ' : '封面 ') + String.fromCharCode(65 + (i % 26)) : (a.role === 'cover_variant' ? '封面版本候选' : '封面候选')) + `（${a.id}）`,
    format,
    imageId: a.id,
    role: a.role,
    sourceUrl: a.sourceUrl,
    verificationStatus: 'needs_review',
    credit: a.sourceLabel
  }));
  // 逐期说明：旧版已写好的非模板说明优先保留；否则用 V2 清单说明；附录刊期若为统一模板则据实改写
  let reviewNote = (prev && prev.reviewNote && prev.reviewNote !== TEMPLATE_NOTE) ? prev.reviewNote : (row.description || '');
  if (!meta.issueYear && (!reviewNote || reviewNote === TEMPLATE_NOTE)) {
    reviewNote = `${meta.displayTitle}；刊期年份待核验，图片按候选处理，不虚构发行日期或刊期。`;
  }
  if (appendixOnly && (!reviewNote || reviewNote === TEMPLATE_NOTE)) {
    const labels = Object.keys(appendixByRole).map((r) => `${ROLE_LABEL[r]} ${appendixByRole[r]} 张`).join('、');
    reviewNote = `${meta.displayTitle}；本版收录附录资料（${labels}），独立分区，不计正式封面或内页候选；原刊期与使用授权待核实。`;
  }
  return {
    issueId: meta.issueId,
    publication: meta.publication,
    editionRegion: meta.editionRegion,
    issueYear: meta.issueYear,
    issueMonth: meta.issueMonth,
    issueSeason: meta.issueSeason,
    volumeOrNumber: meta.volumeOrNumber,
    issueLabel: meta.issueLabel,
    displayTitle: meta.displayTitle,
    yearLabel: meta.yearLabel,
    announcedAt: prev && prev.announcedAt ? prev.announcedAt : null,
    aliases: Array.from(aliases),
    format,
    appendixOnly,
    peopleScope,
    scopeCandidate: row.scope || '',
    editorialId: prev && prev.editorialId ? prev.editorialId : meta.issueId,
    relatedIssues: prev && Array.isArray(prev.relatedIssues) ? prev.relatedIssues.filter((x) => v2IssueIds.has(x)) : [],
    status: 'needs_review',
    summaryZh: null,
    reviewNote,
    counts: {
      coverCandidates: covers.length,
      coverOnly: assets.filter((a) => a.role === 'cover').length,
      coverVariants: assets.filter((a) => a.role === 'cover_variant').length,
      editorialCandidates: editorial.length,
      appendixCandidates: appendix.length,
      appendixByRole,
      totalCandidates: assets.length,
      coverVerified: 0,
      interviews: interviews.length
    },
    variants,
    assets,
    interviews,
    sourceLinks: Array.isArray(row.sources) ? row.sources : [],
    legacyIds: prev ? (prev.legacyIds || []) : [],
    legacyLabels: prev ? (prev.legacyLabels || []) : [],
    legacyTitles: prev ? (prev.legacyTitles || []).slice(0, 12) : []
  };
});
issues.sort((a, b) => {
  const ka = `${a.issueYear || 0}-${pad2(a.issueMonth || 0)}-${a.issueId}`;
  const kb = `${b.issueYear || 0}-${pad2(b.issueMonth || 0)}-${b.issueId}`;
  return kb.localeCompare(ka);
});

// ---------------------------- 排除 / 备查 / 重复 / 关联 ----------------------------
const excludedIssues = OUTLIST.filter((r) => r['本版处理'] === '排除').map((r) => ({
  id: r.ID, displayTitle: r['原刊期'] || '', period: r['年份'] || '', displayCategory: r['本版分类'] || ''
}));
const referenceRows = OUTLIST.filter((r) => r['本版处理'] !== '排除');
const duplicateMap = {};
for (const r of DUP) if (r.ID && r['首选ID']) duplicateMap[r.ID] = r['首选ID'];
const relations = ((PREV_DATA && PREV_DATA.relations) || []).filter((r) => v2IssueIds.has(r.issueA) && v2IssueIds.has(r.issueB));
// legacy 旧帖 → 新刊期（沿用旧版映射，仅保留仍存在于新列表的目标）
const legacyToIssue = {};
for (const it of legacyItems) {
  const id = String(it.id);
  const hit = issues.find((x) => x.legacyIds.includes(id));
  const prevTarget = PREV_DATA && PREV_DATA.legacyToIssue ? PREV_DATA.legacyToIssue[id] : null;
  legacyToIssue[id] = hit ? hit.issueId : (prevTarget && v2IssueIds.has(prevTarget) ? prevTarget : null);
}
const legacyUnmapped = Object.entries(legacyToIssue).filter(([, v]) => !v).map(([k]) => k);

// ---------------------------- 统计与自检 ----------------------------
const scopeCounts = { solo: 0, duo: 0, group: 0, unknown: 0 };
const formatCounts = { print_cover: 0, digital_cover: 0, supplement: 0, special: 0, editorial_only: 0 };
issues.forEach((it) => { scopeCounts[it.peopleScope]++; formatCounts[it.format] = (formatCounts[it.format] || 0) + 1; });
const allAssets = issues.flatMap((it) => it.assets);
const roleCounts = {};
allAssets.forEach((a) => { roleCounts[a.role] = (roleCounts[a.role] || 0) + 1; });
const appendixByRoleAll = {};
APPENDIX_ROLES.forEach((r) => { appendixByRoleAll[r] = roleCounts[r] || 0; });
const mainImages = allAssets.filter((a) => a.section !== 'appendix').length;
const appendixImages = allAssets.filter((a) => a.section === 'appendix').length;
const shaSet = new Set(allAssets.map((a) => a.sha256));
const stats = {
  dataVersion: DATA.version || '',
  inputs: (DATA.summary && DATA.summary.source_total) || 1313,
  galleryTotal: allAssets.length,
  mainImages,
  appendixImages,
  coverOnly: roleCounts.cover || 0,
  coverVariants: roleCounts.cover_variant || 0,
  coverCandidates: (roleCounts.cover || 0) + (roleCounts.cover_variant || 0),
  editorialCandidates: roleCounts.editorial || 0,
  appendixByRole: appendixByRoleAll,
  roles: roleCounts,
  mainIssues: issues.length,
  appendixOnlyIssues: issues.filter((it) => it.appendixOnly).length,
  unknownIssues: issues.filter((it) => !it.issueYear).length,
  unknownIssueIds: issues.filter((it) => !it.issueYear).map((it) => it.issueId),
  appendixOnlyIssueIds: issues.filter((it) => it.appendixOnly).map((it) => it.issueId),
  referenceOnly: referenceRows.length,
  duplicates: DUP.length,
  excluded: excludedIssues.length,
  uniqueOriginals: shaSet.size,
  uniqueSha: shaSet.size,
  thumbnails: allAssets.length,
  source: {
    existingRepo: allAssets.filter((a) => a.origin === 'existing_repo').length,
    supplemental: allAssets.filter((a) => a.origin !== 'existing_repo').length
  },
  scope: scopeCounts,
  format: formatCounts,
  interviews: issues.reduce((n, it) => n + it.interviews.length, 0),
  verifiedIssues: 0,
  verifiedCovers: 0,
  legacyPosts: legacyItems.length,
  legacyMapped: legacyItems.length - legacyUnmapped.length,
  legacyUnmapped
};

// 硬校验：数量必须与 gallery-data.json 一致，否则立即失败
const expect = {
  issues: DATA.issues.length,
  assets: DATA.issues.reduce((n, it) => n + (it.images || []).length, 0),
  main: DATA.issues.reduce((n, it) => n + (Number(it.main_image_count) || 0), 0),
  appendix: DATA.issues.reduce((n, it) => n + (Number(it.appendix_image_count) || 0), 0)
};
if (stats.galleryTotal !== expect.assets || stats.mainImages !== expect.main || stats.appendixImages !== expect.appendix || issues.length !== expect.issues) {
  throw new Error(`数量校验失败：got ${stats.galleryTotal}/${stats.mainImages}/${stats.appendixImages}/${issues.length} expect ${expect.assets}/${expect.main}/${expect.appendix}/${expect.issues}`);
}
if (expect.assets !== 846 || expect.main !== 732 || expect.appendix !== 114 || expect.issues !== 110) {
  console.warn('[magazine-archive] 注意：本次数量与任务口径(846/732/114/110)不同', expect);
}
if (stats.uniqueOriginals !== stats.galleryTotal) {
  throw new Error(`唯一 SHA 数 ${stats.uniqueOriginals} 与图库总数 ${stats.galleryTotal} 不一致`);
}

const payload = {
  version: '3.0.0',
  generatedAt: new Date().toISOString().slice(0, 10),
  source: 'D:/JISOO-Magazine-V2（gallery-data.json + 02/03/04/08 清单）；原图 assets/img/magazine/v2/，缩略图 assets/img/magazine/v2-thumbs/',
  statusNote: '所有刊期与图片均为候选状态（needs_review）：来源、版次与转载授权待核实，不自动公开为已核实内容；verified 计数为 0。',
  stats,
  issues,
  pendingUnknown: [],
  excludedIssues,
  relations,
  duplicateMap,
  legacyToIssue
};

const out = `/* =========================================================\n   JISOO ARCHIVE · 杂志档案规范数据层（V2 图库版，自动生成，请勿手改）\n   生成脚本：tools/build-magazine-archive.mjs\n   数据来源：${payload.source}\n   生成日期：${payload.generatedAt}\n   刊期：${stats.mainIssues} 期（附录刊期 ${stats.appendixOnlyIssues} 期 · 刊期待核 ${stats.unknownIssues} 期）\n   图片：主图 ${stats.mainImages} 张（封面 ${stats.coverOnly} + 封面版本 ${stats.coverVariants} + 内页 ${stats.editorialCandidates}）+ 附录 ${stats.appendixImages} 张 = ${stats.galleryTotal} 张\n   备查 ${stats.referenceOnly} 张不上页面 · 重复映射 ${stats.duplicates} 条 · 排除 ${stats.excluded} 张\n   访谈：${stats.interviews} 篇 · 状态：全部候选 needs_review\n   ========================================================= */\nwindow.JISOO_MAGAZINE_ARCHIVE = ${JSON.stringify(payload)};\n`;
fs.writeFileSync(OUT, out, 'utf8');
console.log('[magazine-archive] written', path.relative(ROOT, OUT), (out.length / 1024).toFixed(1) + 'KB');
console.log('[magazine-archive] source dir', SRC_DIR, '| image roots', IMAGE_ROOTS.length);
console.log('[magazine-archive] stats', JSON.stringify({ ...stats, legacyUnmapped: undefined, unknownIssueIds: undefined, appendixOnlyIssueIds: undefined }, null, 1));
console.log('[magazine-archive] issues', issues.length, 'assets', allAssets.length, 'main', mainImages, 'appendix', appendixImages, 'roles', JSON.stringify(roleCounts));
