#!/usr/bin/env node
// ============================================================================
// JISOO ARCHIVE · 杂志档案 v2 规范数据构建脚本
// ----------------------------------------------------------------------------
// 输入（默认 D:/JISOO-统一分类表与WorkBuddy说明，可用 --src 覆盖）：
//   01_全量逐图分类表.csv / 02_保留图片.csv / 03_重复替换映射.csv / 04_移出及待核验清单.csv
//   05_相似但保留差异.csv / 06_统一刊期分类与统计.csv / 07_访谈及编辑报道.csv / summary.json
// 输出：
//   assets/js/magazine-archive-data.js  → window.JISOO_MAGAZINE_ARCHIVE
// 原则：
//   · 以 01–06 为准：02 保留图进入候选资产；03 重复映射写入 duplicateMap；04 不进主列表；
//     unknown 候选（period=unknown / review_*）单独放 pendingUnknown，不进入主列表。
//   · 不编造刊期、采访、摄影师、封面数量：所有候选状态一律 needs_review，verified 计数为 0，
//     只有人工/官方核实后才可改为 verified（由后续维护脚本或人工更新）。
//   · 不删除任何原文件；旧 magazine-data.js 保持原样用于回滚与 legacy ID 对照。
// 用法：node tools/build-magazine-archive.mjs [--src <dir>]
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (flag, def) => { const i = process.argv.indexOf(flag); return i >= 0 ? process.argv[i + 1] : def; };
const SRC = arg('--src', 'D:/JISOO-统一分类表与WorkBuddy说明');
const OUT = path.join(ROOT, 'assets', 'js', 'magazine-archive-data.js');

// ---------------------------- CSV 解析 ----------------------------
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
const readCSV = (name) => parseCSV(fs.readFileSync(path.join(SRC, name), 'utf8'));

const A = readCSV('01_全量逐图分类表.csv');
const KEEP = readCSV('02_保留图片.csv');
const DUP = readCSV('03_重复替换映射.csv');
const OUTLIST = readCSV('04_移出及待核验清单.csv');
const SIM = readCSV('05_相似但保留差异.csv');
const ISS = readCSV('06_统一刊期分类与统计.csv');
const IV = readCSV('07_访谈及编辑报道.csv');
const SUMMARY = JSON.parse(fs.readFileSync(path.join(SRC, 'summary.json'), 'utf8'));

// ---------------------------- 旧数据（legacy 对照） ----------------------------
let legacyItems = [];
try {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets', 'js', 'magazine-data.js'), 'utf8'), ctx);
  legacyItems = (ctx.window.JISOO_MAGAZINE || {}).items || [];
} catch (e) { console.warn('legacy magazine-data.js skipped:', e.message); }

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
  [/China|服饰与美容|时尚芭莎|中文版/i, '中国'],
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
const SEASON_MAP = { '春季': '春季', '夏季': '夏季', '秋季': '秋季', '冬季': '冬季' };
function parseIssueMeta(row) {
  const id = row.issue_id, title = row.display_title, period = row.period;
  const { publication, defaultRegion } = parsePublication(title);
  const editionRegion = parseRegion(title, defaultRegion);
  const year = /^\d{4}$/.test(period) ? Number(period) : Number((id.match(/^(\d{4})/) || [])[1] || 0) || null;
  let month = null;
  const mm = id.match(/^\d{4}(\d{2})_/);
  if (mm) month = Number(mm[1]);
  let season = null;
  for (const k of Object.keys(SEASON_MAP)) if (title.includes(k)) { season = SEASON_MAP[k]; month = null; }
  // 已核实/文档指出的特例（WORKBUDDY_MAGAZINE_REBUILD.md）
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
  let issueLabel = title;
  let issueMonth = month;
  if (id === '202212_time') issueLabel = '2022 年 12 月 26 日号';
  if (id === '202503_billboard') issueLabel = '2025 Artist Edition（准确刊期待核验）';
  if (id === '202609_w') issueLabel = '2026 年 9 月刊（Vol.9）';
  if (id === '202611_vogue-china') issueLabel = '2026 年 11 月刊';
  return { issueId: id, displayTitle: title, period, publication, editionRegion, issueYear: year, issueMonth, issueSeason: season, volumeOrNumber, issueLabel };
}
function mapScope(s) {
  const v = String(s || '');
  if (/JISOO cover\/editorial candidate/i.test(v)) return 'solo';
  if (/双人|duo/i.test(v)) return 'duo';
  if (/团体|BLACKPINK group|\bgroup\b/i.test(v)) return 'group';
  return 'unknown';
}
function deriveFormat(issue, assets) {
  const t = `${issue.displayTitle} ${issue.issueId}`;
  const covers = assets.filter((a) => a.role === 'cover');
  if (!covers.length) return 'editorial_only';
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

// ---------------------------- 资产（02 保留图） ----------------------------
const mainFormal = ISS.filter((r) => r.display_category.startsWith('正式杂志候选') && /^\d{4}$/.test(r.period));
const unknownFormal = ISS.filter((r) => r.display_category.startsWith('正式杂志候选') && !/^\d{4}$/.test(r.period));
const excludedIssues = ISS.filter((r) => !r.display_category.startsWith('正式杂志候选'));
const mainIds = new Set(mainFormal.map((r) => r.issue_id));

const assetsByIssue = new Map();
for (const r of KEEP) {
  if (!mainIds.has(r.issue_id)) continue;
  const existing = r.origin === 'existing_repo';
  const assetPath = existing
    ? r.preferred_source_path
    : `assets/img/magazine/archive/${r.preferred_organized_path}`;
  const role = r.role === 'cover_candidate' ? 'cover' : 'editorial';
  const asset = {
    id: r.id,
    role,
    roleReview: r.role === 'group_editorial_review' ? 'group_editorial_review' : '',
    path: assetPath,
    thumb: `assets/img/magazine/v2-thumbs/${r.id}.webp`,
    width: Number(r.width) || 0,
    height: Number(r.height) || 0,
    sha256: r.sha256 || '',
    sourceUrl: r.source_url || '',
    sourceType: r.source_type || '',
    sourceLabel: sourceTypeLabel(r.source_type),
    credit: r.role_evidence || '',
    origin: r.origin,
    rightsStatus: r.rights_status || '使用权未核实；仅供研究/整理，不自动公开',
    verificationStatus: 'needs_review'
  };
  if (!assetsByIssue.has(r.issue_id)) assetsByIssue.set(r.issue_id, []);
  assetsByIssue.get(r.issue_id).push(asset);
}
for (const list of assetsByIssue.values()) {
  list.sort((a, b) => (a.role === b.role ? a.id.localeCompare(b.id) : a.role === 'cover' ? -1 : 1));
}

// ---------------------------- 05 关联关系 → editorialId ----------------------------
const relAdj = new Map();
for (const r of SIM) {
  if (!r.issueA || !r.issueB || r.issueA === r.issueB) continue;
  if (!mainIds.has(r.issueA) || !mainIds.has(r.issueB)) continue;
  if (!relAdj.has(r.issueA)) relAdj.set(r.issueA, new Set());
  if (!relAdj.has(r.issueB)) relAdj.set(r.issueB, new Set());
  relAdj.get(r.issueA).add(r.issueB);
  relAdj.get(r.issueB).add(r.issueA);
}
const compOf = new Map();
for (const id of mainIds) {
  if (compOf.has(id)) continue;
  const stack = [id], comp = [];
  while (stack.length) {
    const cur = stack.pop();
    if (compOf.has(cur)) continue;
    compOf.set(cur, null);
    comp.push(cur);
    for (const nx of (relAdj.get(cur) || [])) if (!compOf.has(nx)) stack.push(nx);
  }
  comp.sort();
  const gid = comp.length > 1 ? `ed:${comp[0]}` : id;
  comp.forEach((c) => compOf.set(c, { editorialId: gid, relatedIssues: comp.filter((x) => x !== c) }));
}

// ---------------------------- 07 访谈映射 ----------------------------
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
const interviewsByIssue = new Map();
for (const r of IV) {
  const key = `${r.issue_period}|${r.publication}`;
  const issueId = IV_MAP[key];
  if (!issueId || !mainIds.has(issueId)) throw new Error(`访谈未映射到主列表刊期: ${key}`);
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

// ---------------------------- 生成主列表刊期 ----------------------------
const CURATED_ALIASES = {
  '202609_w': ['W Korea 2026 Vol.9', 'W Korea 2026 年 9 月刊'],
  '202611_vogue-china': ['VOGUE China 2026 年 11 月刊', 'VOGUE 服饰与美容 2026 年 11 月刊'],
  '202605_vmagazine': ['V Magazine V160 普通版', 'V Magazine V160 特别版', 'V Magazine V160 韩文翻译版'],
  '202701_elle-japan': ['ELLE Japan 2027 年 1 月刊'],
  '202009_dazed': ['DAZED Korea 2020 年第 155 期（10 月刊）']
};
const legacyLabelsByIssue = new Map();
for (const r of A) {
  if (!mainIds.has(r.issue_id)) continue;
  if (!legacyLabelsByIssue.has(r.issue_id)) legacyLabelsByIssue.set(r.issue_id, { labels: new Set(), legacyIds: new Set(), titles: new Set() });
  const box = legacyLabelsByIssue.get(r.issue_id);
  if (r.original_issue_labels) box.labels.add(r.original_issue_labels.trim());
  if (r.legacy_ids) String(r.legacy_ids).split(/[;,|]/).map((s) => s.trim()).filter(Boolean).forEach((x) => box.legacyIds.add(x));
  if (r.legacy_titles) box.titles.add(r.legacy_titles.trim());
}

const issues = mainFormal.map((row) => {
  const meta = parseIssueMeta(row);
  const assets = assetsByIssue.get(meta.issueId) || [];
  const covers = assets.filter((a) => a.role === 'cover');
  const editorials = assets.filter((a) => a.role === 'editorial');
  const format = deriveFormat(meta, assets);
  const peopleScope = mapScope(row.scope_candidate);
  const comp = compOf.get(meta.issueId) || { editorialId: meta.issueId, relatedIssues: [] };
  const interviews = interviewsByIssue.get(meta.issueId) || [];
  const legacyBox = legacyLabelsByIssue.get(meta.issueId) || { labels: new Set(), legacyIds: new Set(), titles: new Set() };
  const aliases = new Set([meta.displayTitle]);
  (CURATED_ALIASES[meta.issueId] || []).forEach((x) => aliases.add(x));
  const variants = covers.map((a, i) => ({
    id: `v-${a.id}`,
    label: covers.length > 1 ? `封面候选 ${i + 1}（${a.id}）` : `封面候选（${a.id}）`,
    format,
    imageId: a.id,
    sourceUrl: a.sourceUrl,
    verificationStatus: 'needs_review',
    credit: a.sourceLabel
  }));
  const sourceLinks = String(row.source_links || '').split('|').map((s) => s.trim()).filter(Boolean);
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
    announcedAt: meta.issueId === '202701_elle-japan' ? '2026-11' : null,
    aliases: Array.from(aliases),
    format,
    peopleScope,
    scopeCandidate: row.scope_candidate || '',
    editorialId: comp.editorialId,
    relatedIssues: comp.relatedIssues,
    status: 'needs_review',
    summaryZh: null,
    reviewNote: row.detail_draft || '',
    counts: {
      coverCandidates: covers.length,
      editorialCandidates: editorials.length,
      coverVerified: 0,
      interviews: interviews.length
    },
    variants,
    assets,
    interviews,
    sourceLinks,
    legacyIds: Array.from(legacyBox.legacyIds),
    legacyLabels: Array.from(legacyBox.labels),
    legacyTitles: Array.from(legacyBox.titles).slice(0, 12)
  };
});
issues.sort((a, b) => {
  const ka = `${a.issueYear}-${pad2(a.issueMonth || 0)}-${a.issueId}`;
  const kb = `${b.issueYear}-${pad2(b.issueMonth || 0)}-${b.issueId}`;
  return kb.localeCompare(ka);
});

// ---------------------------- 未核实 / 排除 / 重复 / 关联 ----------------------------
const pendingUnknown = unknownFormal.map((row) => {
  const meta = parseIssueMeta(row);
  const assets = (assetsByIssue.get(meta.issueId) || []);
  return {
    issueId: meta.issueId, displayTitle: meta.displayTitle, scopeCandidate: row.scope_candidate || '',
    counts: { coverCandidates: assets.filter((a) => a.role === 'cover').length, editorialCandidates: assets.filter((a) => a.role === 'editorial').length },
    reason: '刊期年份未核实，单列 unknown 归档，不进入网页主列表'
  };
});
const duplicateMap = {};
for (const r of DUP) if (r.id && r.canonical_image_id) duplicateMap[r.id] = r.canonical_image_id;
const relations = [];
for (const r of SIM) {
  if (!r.issueA || !r.issueB || r.issueA === r.issueB) continue;
  relations.push({ issueA: r.issueA, issueB: r.issueB, action: r.action || '', imageA: r.imageA || '', imageB: r.imageB || '' });
}
// legacy 旧帖 → 新刊期
const legacyToIssue = {};
for (const it of legacyItems) {
  const id = String(it.id);
  const hit = issues.find((x) => x.legacyIds.includes(id));
  legacyToIssue[id] = hit ? hit.issueId : null;
}
const legacyUnmapped = Object.entries(legacyToIssue).filter(([, v]) => !v).map(([k]) => k);

const scopeCounts = { solo: 0, duo: 0, group: 0, unknown: 0 };
const formatCounts = { print_cover: 0, digital_cover: 0, supplement: 0, special: 0, editorial_only: 0 };
issues.forEach((it) => { scopeCounts[it.peopleScope]++; formatCounts[it.format] = (formatCounts[it.format] || 0) + 1; });
const allAssets = issues.flatMap((it) => it.assets);
const stats = {
  inputs: SUMMARY.inputs,
  keptCandidates: KEEP.length,
  duplicates: DUP.length,
  movedOrArchived: OUTLIST.filter((r) => r.decision === '移出主图库-独立归档').length,
  excluded: OUTLIST.filter((r) => r.decision === '排除-不删除原文件').length,
  pendingReviewImages: OUTLIST.filter((r) => r.decision === '待核验-暂不上线').length,
  mainIssues: issues.length,
  unknownIssues: pendingUnknown.length,
  excludedIssues: excludedIssues.length,
  scope: scopeCounts,
  format: formatCounts,
  coverCandidates: allAssets.filter((a) => a.role === 'cover').length,
  editorialCandidates: allAssets.filter((a) => a.role === 'editorial').length,
  groupEditorialReview: allAssets.filter((a) => a.roleReview === 'group_editorial_review').length,
  interviews: issues.reduce((n, it) => n + it.interviews.length, 0),
  verifiedIssues: 0,
  verifiedCovers: 0,
  legacyPosts: legacyItems.length,
  legacyMapped: legacyItems.length - legacyUnmapped.length,
  legacyUnmapped
};

const payload = {
  version: '2.0.0',
  generatedAt: new Date().toISOString().slice(0, 10),
  source: 'D:/JISOO-统一分类表与WorkBuddy说明（01–07 CSV + summary.json）；以 01/02/03/04/05/06 为准',
  statusNote: '所有刊期与图片均为候选状态（needs_review）：来源、版次与转载授权待核实，不自动公开为已核实内容；verified 计数为 0。',
  stats,
  issues,
  pendingUnknown,
  excludedIssues: excludedIssues.map((r) => ({ issueId: r.issue_id, displayTitle: r.display_title, period: r.period, displayCategory: r.display_category })),
  relations,
  duplicateMap,
  legacyToIssue
};

const out = `/* =========================================================\n   JISOO ARCHIVE · 杂志档案规范数据层（v2，自动生成，请勿手改）\n   生成脚本：tools/build-magazine-archive.mjs\n   数据来源：01–07 CSV（${payload.source}）\n   生成日期：${payload.generatedAt}\n   主列表刊期：${stats.mainIssues} 期候选（另 unknown ${stats.unknownIssues} 期 / 独立归档 ${stats.excludedIssues} 条不入主列表）\n   封面候选：${stats.coverCandidates} 款 · 内页候选：${stats.editorialCandidates} 张 · 访谈：${stats.interviews} 篇\n   状态：全部候选 needs_review，未核实内容不计入 verified 统计\n   ========================================================= */\nwindow.JISOO_MAGAZINE_ARCHIVE = ${JSON.stringify(payload)};\n`;
fs.writeFileSync(OUT, out, 'utf8');
console.log('[magazine-archive] written', path.relative(ROOT, OUT), (out.length / 1024).toFixed(1) + 'KB');
console.log('[magazine-archive] stats', JSON.stringify(stats, null, 1));
console.log('[magazine-archive] issues', issues.length, 'assets', allAssets.length, 'legacy mapped', stats.legacyMapped, '/', stats.legacyPosts);
