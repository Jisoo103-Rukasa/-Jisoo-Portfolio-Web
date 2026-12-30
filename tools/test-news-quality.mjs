#!/usr/bin/env node
// ============================================================================
// JISOO ARCHIVE V1.6 · 动态质量规则单元测试（无网络、无数据库）
// 用法：node tools/test-news-quality.mjs
// 覆盖：来源分级、发布判定、结构化事件去重、来源合并/升级、公开快照清洗、标题/原文规则
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  tierOfSource, decidePublish, sameEvent, eventKeyOf, analyzeItem, hasSubstantiveBody, isChineseTitle, isTitleOnly,
  ruleModeration, toPublicItem, buildPublicFeed, assessRelevance, countJisooMentions, importanceScore, isImportant,
  pickHomeNews, mergeDuplicates, displaySourceOf, sourceLabelOf, extractDates, detectType, extractEntities
} from '../supabase/functions/collect-news/news-core.mjs';
import { ingestItem } from './collect-news.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const results = [];
function ok(name, cond, extra = '') {
  if (cond) { pass += 1; results.push(`  ✓ ${name}`); }
  else { fail += 1; results.push(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); }
}
function section(t) { results.push(`\n${t}`); }

// ---------------------------------------------------------------------------
section('1. 信息源分级（news-sources.json）');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'news-sources.json'), 'utf8'));
const srcMap = Object.fromEntries(cfg.sources.map((s) => [s.id, s]));
ok('每个来源都配置了 A/B/C/D 分级', cfg.sources.every((s) => ['A', 'B', 'C', 'D'].includes(s.tier)));
ok('JISOO 官方 YouTube / BLISSOO 官网 / 官方微博 = A 级', ['yt_jisoo', 'blissoo_site', 'wb_official'].every((id) => srcMap[id].tier === 'A'));
ok('BLACKPINK 官方 YouTube = B 级（所属团体官方）', srcMap.yt_blackpink.tier === 'B');
ok('粉丝搬运微博（Echo / StarDust）与搜索聚合（Google News）= D 级', ['wb_echo', 'wb_stardust', 'google_news_en', 'google_news_ko'].every((id) => srcMap[id].tier === 'D'));
ok('D 级来源 autoPublish 全部为 false', cfg.sources.filter((s) => s.tier === 'D').every((s) => s.autoPublish === false));
ok('A/B 官方来源允许自动发布（autoPublishOfficial=true）', cfg.autoPublishOfficial === true && ['yt_jisoo', 'blissoo_site', 'wb_official'].every((id) => srcMap[id].autoPublish === true));
ok('旧数据没有 tier 时按 source_type 兜底（official→A, social→D）', tierOfSource({ source_type: 'official' }) === 'A' && tierOfSource({ source_type: 'social' }) === 'D' && tierOfSource({ source_type: 'media' }) === 'C');

// ---------------------------------------------------------------------------
section('2. 发布判定 decidePublish');
const base = { tier: 'A', sourceType: 'official', ruleAction: null, aiVerdict: 'approve', aiReason: 'AI 审核通过', aiStatus: 'ai', hasBody: true, chineseTitle: true, isRepost: false, autoPublishOfficial: true };
ok('A 级官方 + 中文标题 + AI approve → published', decidePublish(base).status === 'published');
ok('A 级官方 + 未翻译英文标题 → pending', decidePublish({ ...base, chineseTitle: false }).status === 'pending');
ok('A 级官方 + AI reject → 不直接拒绝，转人工复核 pending', (() => { const d = decidePublish({ ...base, aiVerdict: 'reject' }); return d.status === 'pending' && /官方来源转人工复核/.test(d.reason); })());
ok('A 级官方 + AI 未返回结论（fallback）+ 中文标题 → published', decidePublish({ ...base, aiVerdict: 'review', aiStatus: 'fallback' }).status === 'published');
ok('A 级官方 + AI 明确 review → pending', decidePublish({ ...base, aiVerdict: 'review', aiStatus: 'ai' }).status === 'pending');
ok('B 级合作方官方 + AI approve → published', decidePublish({ ...base, tier: 'B' }).status === 'published');
ok('D 级粉丝搬运 + AI approve → 仍 pending（不自动发布）', (() => { const d = decidePublish({ ...base, tier: 'D', sourceType: 'social' }); return d.status === 'pending' && /D 级来源/.test(d.reason); })());
ok('D 级 + AI reject → rejected', decidePublish({ ...base, tier: 'D', aiVerdict: 'reject' }).status === 'rejected');
ok('C 级媒体 + approve + 有原文 + 中文标题 → published', decidePublish({ ...base, tier: 'C', sourceType: 'media' }).status === 'published');
ok('C 级媒体 + 只有标题（无原文）→ pending 待核实', (() => { const d = decidePublish({ ...base, tier: 'C', sourceType: 'media', hasBody: false }); return d.status === 'pending' && /缺少原文/.test(d.reason); })());
ok('C 级媒体 + 未翻译 → pending', decidePublish({ ...base, tier: 'C', sourceType: 'media', chineseTitle: false }).status === 'pending');
ok('C 级转载 / 搬运 → pending', decidePublish({ ...base, tier: 'C', sourceType: 'media', isRepost: true }).status === 'pending');
ok('关键词拒绝规则（任何等级）→ rejected', decidePublish({ ...base, ruleAction: 'reject', ruleReason: '关键词限制：广告' }).status === 'rejected');
ok('关键词人工审核规则 → pending', decidePublish({ ...base, ruleAction: 'hold', ruleReason: '转人工' }).status === 'pending');

// ---------------------------------------------------------------------------
section('3. 原文 / 标题规则');
ok('只有标题（原文=标题）→ isTitleOnly=true, hasSubstantiveBody=false', isTitleOnly({ original_title: 'JISOO releases blur', original_text: 'JISOO releases blur' }) && !hasSubstantiveBody({ original_title: 'JISOO releases blur', original_text: 'JISOO releases blur' }));
ok('Google News「来源 报道：标题」壳 → 视为无正文', isTitleOnly({ original_title: 'JISOO releases blur', original_text: 'Soompi 报道：JISOO releases blur' }) && !hasSubstantiveBody({ original_title: 'JISOO releases blur', original_text: 'Soompi 报道：JISOO releases blur' }));
ok('YouTube 长简介 → 有实质正文', hasSubstantiveBody({ original_title: 'JISOO - CLICK M/V', original_text: 'JISOO - CLICK M/V\n\nJISOO 2nd Single Album [CLICK] is out now. Listen on Apple Music, Spotify and more. #JISOO #CLICK' }));
ok('简体中文标题识别：中文=true / 韩文=false / 英文=false', isChineseTitle('JISOO 正规专辑《blur》定档 4 月 2 日') && !isChineseTitle('지수 정규앨범 발매') && !isChineseTitle('JISOO releases blur'));
ok('广告引流命中 reject', ruleModeration('加微信 abcdef 免费领取专辑').action === 'reject');
ok('只提 BLACKPINK 不提 JISOO → hold', ruleModeration('BLACKPINK 成员 Jennie 今日出席活动').action === 'hold');
ok('同时提到 BLACKPINK 与 JISOO → 不转 hold', ruleModeration('BLACKPINK 지수, 정규앨범 발매').action === null);

// ---------------------------------------------------------------------------
section('4. 结构化事件去重 sameEvent');
const at = (iso) => ({ published_at: iso });
const blurEn = { original_title: "JISOO's first studio album 'blur' to be released on April 2, 2027", original_text: "JISOO's first studio album 'blur' to be released on April 2, 2027", ...at('2026-12-25T03:00:00Z') };
const blurKo = { original_title: '지수, 첫 정규앨범 blur 2027년 4월 2일 발매', original_text: '지수, 첫 정규앨범 blur 2027년 4월 2일 발매 확정', ...at('2026-12-25T05:00:00Z') };
const blurZh = { original_title: 'JISOO 首张正规专辑《blur》定档 2027 年 4 月 2 日', original_text: 'JISOO 首张正规专辑《blur》定稿 2027 年 4 月 2 日发行', ...at('2026-12-25T08:00:00Z') };
ok('英 / 韩 / 中 三篇同事件报道（不同标题）→ 判为同一事件', sameEvent(blurEn, blurKo) && sameEvent(blurKo, blurZh) && sameEvent(blurEn, blurZh));
ok('事件签名包含人物/类型/主实体/日期', eventKeyOf(blurEn) === 'jisoo|release|blur|2027-04-02', eventKeyOf(blurEn));
const vogue = { original_title: 'JISOO 登上 VOGUE KOREA 2027 年 1 月封面', original_text: 'JISOO 登上 VOGUE KOREA 2027 年 1 月封面', ...at('2026-12-26T02:00:00Z') };
const elle = { original_title: 'JISOO 登上 ELLE 2027 年 2 月封面', original_text: 'JISOO 登上 ELLE 2027 年 2 月封面', ...at('2026-12-26T03:00:00Z') };
ok('不同杂志封面（VOGUE vs ELLE）→ 不合并', !sameEvent(vogue, elle));
const chu1 = { original_title: 'JISOO CHU-GETHER Party 2027 年 1 月 3 日举行', original_text: 'JISOO CHU-GETHER Party 2027 年 1 月 3 日举行', ...at('2026-12-26T02:00:00Z') };
const chu2 = { original_title: 'JISOO CHU-GETHER Party 2027 年 2 月 14 日加场', original_text: 'JISOO CHU-GETHER Party 2027 年 2 月 14 日加场', ...at('2026-12-26T03:00:00Z') };
ok('同一活动但明确日期不同 → 不合并', !sameEvent(chu1, chu2));
const award = { original_title: 'JISOO 获 2023 MAMA 最佳女艺人奖', original_text: 'JISOO 获 2023 MAMA 最佳女艺人奖', ...at('2026-12-26T02:00:00Z') };
const cover2 = { original_title: 'JISOO 获 2027 年度最佳着装奖', original_text: 'JISOO 获 2027 年度最佳着装奖', ...at('2026-12-26T03:00:00Z') };
ok('事件类型不同（封面 magazine vs 获奖 award）→ 不合并', !sameEvent(vogue, cover2));
const bpOnly = { original_title: 'BLACKPINK 宣布 2027 世界巡演 4 月 2 日开跑', original_text: 'BLACKPINK 宣布 2027 世界巡演 4 月 2 日开跑', ...at('2026-12-25T03:00:00Z') };
ok('只提 BLACKPINK 未提 JISOO → 不与 JISOO 事件合并', !sameEvent(blurEn, bpOnly));
const unrelated = { original_title: 'JISOO 今日现身仁川机场前往巴黎', original_text: 'JISOO 今日现身仁川机场前往巴黎', ...at('2026-12-25T03:30:00Z') };
ok('同一天但完全不同事件 → 不合并', !sameEvent(blurEn, unrelated));
const sameA = { original_title: 'JISOO《CLICK》舞台视频公开', original_text: 'JISOO《CLICK》舞台视频公开', ...at('2026-12-26T10:00:00Z') };
const sameB = { original_title: 'JISOO《CLICK》特别舞台视频公开', original_text: 'JISOO《CLICK》特别舞台视频公开', ...at('2026-12-26T11:00:00Z') };
ok('同作品 + 同类型 + 48 小时内 → 合并', sameEvent(sameA, sameB));
const old = { ...blurEn, published_at: '2026-12-20T03:00:00Z' };
ok('超出 96 小时窗口 → 不合并', !sameEvent(blurEn, old));
const a1 = { original_title: 'JISOO 今日机场出发', original_text: '', ...at('2026-12-26T10:00:00Z') };
const a2 = { original_title: 'JISOO 今日机场出发', original_text: '', ...at('2026-12-26T10:30:00Z') };
ok('无实体时高度相似标题（补充信号）→ 合并', sameEvent(a1, a2));

// ---------------------------------------------------------------------------
section('5. 静态采集 ingestItem：合并 / 升级 / 分级 / 公开快照');
const src = (id) => {
  const s = cfg.sources.find((x) => x.id === id);
  return { id: s.id, name: s.name, platform: s.platform, account: s.account, sourceType: s.sourceType, tier: s.tier, autoPublish: s.autoPublish };
};
const rawWeiboFan = (id, title, text, iso) => ({ external_id: `weibo:${id}`, original_title: title, original_text: text, source_url: `https://weibo.com/3977696020/${id}`, cover_url: null, published_at: iso, language: 'zh', category_hint: '社交媒体', publisher: '@金智秀_KimJisooEcho', is_repost: false });
const rawOfficial = (id, title, text, iso) => ({ external_id: `weibo:${id}`, original_title: title, original_text: text, source_url: `https://weibo.com/7458000931/${id}`, cover_url: null, published_at: iso, language: 'zh', category_hint: '社交媒体', publisher: '@sooyaaa_智秀（官方）', is_repost: false });
const rawNews = (id, title, outlet, iso) => ({ external_id: `gn:${id}`, original_title: title, original_text: `${outlet} 报道：${title}`, source_url: `https://news.google.com/rss/articles/${id}`, cover_url: null, published_at: iso, language: 'en', category_hint: '公开行程', publisher: outlet, is_repost: false });

{
  const q = { version: '1.6', autoPublishOfficial: true, sources: [], items: [], logs: [] };
  // D 级粉丝搬运先到：中文标题、内容正常 → 仍然 pending，不自动发布
  const r1 = ingestItem(q, src('wb_echo'), rawWeiboFan('1001', 'JISOO 正规专辑《blur》定档 2027 年 4 月 2 日', 'JISOO 正规专辑《blur》定档 2027 年 4 月 2 日，预售已开启。', '2026-12-25T02:00:00Z'), cfg);
  ok('D 级粉丝搬运首条 → pending', r1.action === 'new' && r1.status === 'pending');
  const fanItem = q.items.find((i) => i.id === r1.id);
  ok('D 级条目 verification=unverified、source_tier=D、pending_reason 有说明', fanItem.verification_status === 'unverified' && fanItem.source_tier === 'D' && /D 级来源/.test(fanItem.pending_reason || ''));
  ok('只有标题/无实质正文时 summary 不虚构（此处有正文则保留原文摘要）', fanItem.summary_zh.length > 0);
  // 另一家 D 级粉丝站同事件 → 合并为引用，不新增条目
  const r2 = ingestItem(q, src('wb_stardust'), rawWeiboFan('2002', 'JISOO 首张正规专辑 blur 4月2日发行', 'JISOO 首张正规专辑 blur 4月2日发行。', '2026-12-25T04:00:00Z'), cfg);
  ok('同事件第二个粉丝来源 → merged，不新增条目', r2.action === 'merged' && !r2.promoted && q.items.length === 1);
  ok('合并后保留两条来源链接（主 + references）', q.items[0].references.length === 1 && q.items[0].references[0].source_url.includes('2002'));
  // A 级官方晚到 → 升级为主记录，旧粉丝来源转为引用
  const r3 = ingestItem(q, src('wb_official'), rawOfficial('3003', 'JISOO 首张正规专辑《blur》2027 年 4 月 2 日发行', 'JISOO 首张正规专辑《blur》将于 2027 年 4 月 2 日发行，预售进行中。', '2026-12-25T06:00:00Z'), cfg);
  ok('A 级官方晚到同事件 → 升级主记录（promoted）并自动发布', r3.action === 'merged' && r3.promoted === true && q.items.length === 1 && q.items[0].publish_status === 'published');
  ok('升级后主记录 = 官方来源，旧主记录与另一粉丝链接都在 references（共 2 条）', q.items[0].source_id === 'wb_official' && q.items[0].verification_status === 'official' && q.items[0].references.length === 2 && q.items[0].references.some((r) => r.source_url.includes('1001')) && q.items[0].references.some((r) => r.source_url.includes('2002')));
  // 同来源同 external_id 幂等
  const r4 = ingestItem(q, src('wb_official'), rawOfficial('3003', 'JISOO 首张正规专辑《blur》2027 年 4 月 2 日发行', '重复抓取', '2026-12-25T06:00:00Z'), cfg);
  ok('同来源同 external_id 重复抓取 → skipped', r4.action === 'skipped');
  // 同事件的媒体稿（不同标题）→ 合并到已有条目，只追加来源链接，不新增条目
  const r5 = ingestItem(q, src('google_news_en'), rawNews('g1', "JISOO's 'blur' album set for April 2, 2027 release", 'Soompi', '2026-12-25T07:00:00Z'), cfg);
  ok('同事件媒体稿（英文标题不同）→ 合并到已有 blur 条目并保留链接', r5.action === 'merged' && !r5.promoted && q.items.length === 1 && q.items[0].references.some((r) => r.source_url.includes('/g1')));
  // C 级 / D 级媒体（只有标题、不同事件）→ 新建 pending，不自动发布
  const r5b = ingestItem(q, src('google_news_en'), rawNews('g2', 'JISOO to attend Paris Fashion Week on March 5, 2027', 'Korea Herald', '2026-12-25T09:00:00Z'), cfg);
  ok('Google News 媒体稿（只有标题）→ pending，不自动发布', r5b.action === 'new' && r5b.status === 'pending' && q.items.length === 2);
  const newsItem = q.items.find((i) => i.id === r5b.id);
  ok('搜索聚合媒体稿：verification=unverified、publisher=Korea Herald、summary 为空（不虚构正文）', newsItem.verification_status === 'unverified' && newsItem.publisher === 'Korea Herald' && newsItem.summary_zh === '');
  // C 级可靠媒体（有实质正文 + 中文标题）→ 可自动发布；缺正文 → pending
  const srcC = { id: 'test_media', name: 'Test Media', platform: 'news_rss', account: 'testmedia', sourceType: 'media', tier: 'C', autoPublish: false };
  const cFull = { external_id: 'c1', original_title: 'JISOO 确认出席 2027 巴黎时装周 3 月 5 日大秀', original_text: 'JISOO 确认出席 2027 巴黎时装周 3 月 5 日大秀。品牌方表示，本次行程包括看秀与品牌活动，具体安排将在临近日期公布，粉丝可通过官方渠道关注后续通知。', source_url: 'https://example.com/news/c1', cover_url: null, published_at: '2026-12-27T01:00:00Z', language: 'zh', category_hint: '时尚', publisher: 'Test Media', is_repost: false };
  const rC = ingestItem(q, srcC, cFull, cfg);
  ok('C 级可靠媒体（中文标题 + 实质正文）→ 静态通道无 AI 审核，保守留 pending 等人工 / Edge Function', rC.action === 'new' && rC.status === 'pending');
  const cTitleOnly = { ...cFull, external_id: 'c2', original_title: 'JISOO 将于 2 月 10 日出席首尔品牌快闪活动', original_text: 'JISOO 将于 2 月 10 日出席首尔品牌快闪活动', source_url: 'https://example.com/news/c2', published_at: '2026-12-27T02:00:00Z' };
  const rC2 = ingestItem(q, srcC, cTitleOnly, cfg);
  ok('C 级可靠媒体但只有标题 → pending 待核实', rC2.action === 'new' && rC2.status === 'pending');
  const cItem = q.items.find((i) => i.id === rC.id);
  ok('C 级媒体条目 verification=reported', cItem.verification_status === 'reported');
  // 官方中文 → published
  const r6 = ingestItem(q, src('wb_official'), rawOfficial('3004', 'JISOO 官方公告：BLISSOO 新年问候', 'JISOO 官方公告：BLISSOO 新年问候，感谢大家一直以来的支持。', '2026-12-26T01:00:00Z'), cfg);
  ok('A 级官方中文公告 → 自动发布', r6.action === 'new' && r6.status === 'published');
  // 官方英文 YouTube 标题（静态通道无翻译）→ pending
  const ytItem = { external_id: 'vid12345678', original_title: 'JISOO - CLICK M/V', original_text: 'JISOO - CLICK M/V\n\nJISOO 2nd Single Album [CLICK] is out now. Listen on Apple Music, Spotify and more.', source_url: 'https://www.youtube.com/watch?v=vid12345678', cover_url: 'https://i.ytimg.com/vi/vid12345678/hqdefault.jpg', published_at: '2026-12-26T02:00:00Z', language: 'en', category_hint: '音乐', publisher: null, is_repost: false };
  const r7 = ingestItem(q, src('yt_jisoo'), ytItem, cfg);
  ok('官方 YouTube 英文标题（静态通道未翻译）→ pending 等人工翻译', r7.action === 'new' && r7.status === 'pending');
  // 公开快照
  const feed = buildPublicFeed(q, { generatedAt: '2026-12-30T00:00:00Z' });
  ok('公开快照只含 published 条目（2 条）', feed.items.length === 2 && feed.items.every((i) => i.publish_status === 'published'));
  ok('公开快照不含 pending / rejected / logs 字段', !('logs' in feed) && !JSON.stringify(feed).includes('pending_reason') && !JSON.stringify(feed).includes('ai_reason'));
  ok('公开快照不含待审核条目标题', !JSON.stringify(feed).includes('CLICK M/V') && !JSON.stringify(feed).includes('Soompi'));
  const merged = feed.items.find((i) => i.source_id === 'wb_official' && i.references.length >= 2);
  ok('公开快照保留合并后的全部来源链接', !!merged && merged.references.some((r) => r.source_url.includes('1001')) && merged.references.some((r) => r.source_url.includes('2002')) && merged.references.some((r) => r.source_url.includes('/g1')));
  ok('公开快照来源元信息已清洗（无 lastError / failureCount）', feed.sources.every((s) => !('lastError' in s) && !('failureCount' in s) && 'tier' in s));
  ok('toPublicItem 会丢弃 ai_* / dedupe_key / event_key 等内部字段', (() => { const p = toPublicItem(q.items[0]); return !('ai_reason' in p) && !('dedupe_key' in p) && !('event_key' in p) && !('pending_reason' in p); })());
  // 被拒绝条目永远不会进入公开快照
  const r8 = ingestItem(q, src('wb_echo'), rawWeiboFan('9009', '加微信 abcdef 免费领取专辑', '加微信 abcdef 免费领取专辑', '2026-12-26T03:00:00Z'), cfg);
  const feed2 = buildPublicFeed(q, {});
  ok('广告条目 → rejected，且不进入公开快照', r8.status === 'rejected' && !JSON.stringify(feed2).includes('免费领取'));
}

// ---------------------------------------------------------------------------
section('6. 相关性判定 assessRelevance（只收录 JISOO 个人核心内容）');
const relOf = (title, text, opts = {}) => assessRelevance({ original_title: title, original_text: text || title }, { tier: 'D', platform: 'news_rss', ...opts });
ok('Google News：只提 BLACKPINK、未提 JISOO → 不相关（不得仅凭 BLACKPINK 关键词判定相关）', (() => { const r = relOf('BLACKPINK announces 2027 world tour', 'BLACKPINK announces 2027 world tour'); return !r.relevant && /未提及 JISOO/.test(r.reason); })());
ok('Google News：标题只讲其他成员（Jennie / Lisa / Rosé）→ 不相关', (() => { const r = relOf('BLACKPINK’s Lisa stuns at Paris Fashion Week', 'BLACKPINK’s Lisa stuns at Paris Fashion Week'); return !r.relevant && /其他成员|未提及/.test(r.reason); })());
ok('Google News：韩文标题「수지(Suzy)与제니의 친분」不是 JISOO → 不相关', (() => { const r = relOf('수지는 제니(블랙핑크)와의 친분에 대해 이야기했습니다.', '수지는 제니와의 친분'); return !r.relevant; })());
ok('Google News：正文顺带提到 JISOO 但标题主体是 BLACKPINK 团体 → 不相关（搜索聚合必须标题点名）', (() => { const r = relOf('BOYNEXTDOOR sings BLACKPINK songs during “The 100”', 'BOYNEXTDOOR covered BLACKPINK songs; Jisoo was not present.'); return !r.relevant && /标题主体不是 JISOO/.test(r.reason); })());
ok('Google News：标题明确点名 JISOO（个人专辑 / 品牌）→ 相关', relOf("JISOO’s blur Is Due April 2, 2027", 'Soompi 报道：JISOO’s blur Is Due April 2, 2027').relevant === true);
ok('团体活动但标题明确含 JISOO 个人内容（扎克伯格合照）→ 保留', (() => { const r = relOf('BLACKPINK’s Jisoo, Lisa and Rosé featured in Mark Zuckerberg’s 2026 year-end photos', ''); return r.relevant && r.groupRelated; })());
ok('纯团体通稿（标题只有 BLACKPINK、正文提 JISOO 但非个人内容）→ 不相关', (() => { const r = relOf('BLACKPINK to release group album in 2027', 'The group includes Jisoo, Jennie, Lisa and Rosé.'); return !r.relevant; })());
ok('饭圈应援 / 打投 / 代购团购 → 拒绝（非官方来源）', (() => { const r = relOf('JISOO 生日应援大屏解锁任务 集资打投', 'JISOO 生日应援 大屏 集资 打投 代购 特典 手幅'); return !r.relevant && /饭圈应援/.test(r.reason); })());
ok('营销推广 / 优惠券购买链接 → 拒绝', (() => { const r = relOf('JISOO 同款限时优惠 折扣码点击购买', 'JISOO 同款 优惠券 折扣码 点击购买 下单立减'); return !r.relevant; })());
ok('未经证实的传闻 / 私生活爆料 → 拒绝（任何等级，含官方来源）', (() => { const a = relOf('JISOO 与某演员热恋 爆料', 'JISOO 恋情 爆料', { tier: 'C', platform: 'news_rss' }); const b = relOf('JISOO 열애설 보도', 'JISOO 열애설', { tier: 'A', platform: 'youtube' }); return !a.relevant && !b.relevant && /传闻/.test(a.reason); })());
ok('官方来源（A/B）标题未点名但正文明确提到 JISOO → 保留', assessRelevance({ original_title: 'BLISSOO 2027 Season’s Greetings', original_text: 'BLISSOO 2027 季历公开，主角 JISOO 送上新年问候。' }, { tier: 'A', platform: 'website' }).relevant === true);
ok('韩文「주가지수（股价指数）」不算提到 JISOO', countJisooMentions('오늘 주가지수는 상승했다') === 0 && countJisooMentions('블랙핑크 지수, 새 앨범 발매') === 1);
ok('官方来源被判定不相关时 decidePublish → rejected（相关性优先于等级）', (() => { const d = decidePublish({ ...base, tier: 'A', ruleAction: null, relevance: { relevant: false, reason: '非 JISOO 核心' } }); return d.status === 'rejected'; })());

// ---------------------------------------------------------------------------
section('7. 实际案例（来自 2026-12-30 已发布旧数据备份）');
const DB = [
  { id: 'fc1f59e5', source_id: 'google_news_en', source_platform: 'news_rss', publisher: 'Howl.Link', published_at: '2026-12-30T11:03:52+00:00', category: '社交媒体', verification_status: 'reported', title_zh: 'BLACKPINK成员Jisoo、Lisa和Rosé出现在马克·扎克伯格的2026年终照片中', original_title: 'BLACKPINK’s Jisoo, Lisa and Rosé featured in Mark Zuckerberg’s 2026 year-end photos | KStarTrend', original_text: 'Howl.Link 报道：BLACKPINK’s Jisoo, Lisa and Rosé featured in Mark Zuckerberg’s 2026 year-end photos | KStarTrend', summary_zh: '据Howl.Link报道，BLACKPINK成员Jisoo、Lisa和Rosé出现在了马克·扎克伯格发布的2026年终回顾照片中。', source_url: 'https://news.google.com/rss/articles/zuck-en', references: [] },
  { id: 'cc9c4945', source_id: 'google_news_ko', source_platform: 'news_rss', publisher: '조선일보', published_at: '2026-12-30T01:59:00+00:00', category: '社交媒体', verification_status: 'reported', title_zh: 'BLACKPINK堂堂正正出现在Instagram创始人的年终总结中……扎克伯格亲自晒出与Jisoo、Lisa、Rosé的合影', original_title: '블랙핑크, 인스타 주인의 연말 결산에 당당히 등장…저커버그, 직접 지수·리사·로제와 한 컷 자랑 [핫피플]', original_text: '조선일보 报道：블랙핑크, 인스타 주인의 연말 결산에 당당히 등장…저커버그, 직접 지수·리사·로제와 한 컷 자랑', summary_zh: '据《朝鲜日报》报道，马克·扎克伯格在年终总结中发布了与BLACKPINK成员Jisoo、Lisa和Rosé的合影。', source_url: 'https://news.google.com/rss/articles/zuck-ko', references: [] },
  { id: '9e7ee49d', source_id: 'wb_echo', source_platform: 'weibo', published_at: '2026-12-30T01:31:31+00:00', category: '官方公告', verification_status: 'unverified', title_zh: '🎂 261230 BLISSOO X & Ins 动态更新：JISOO 生日贺卡 🎂', original_title: '🎂 261230 BLISSOO X & Ins story更新 JISOO 生日贺卡 🎂 一起庆祝 JISOO 的生日吧！', original_text: '#kimjisoo[超话]# 261230 BLISSOO X & Ins story更新 JISOO 生日贺卡 一起庆祝 JISOO 的生日吧！', summary_zh: '2026年12月30日，BLISSOO 通过官方 X 及 Instagram 发布了 JISOO 的生日贺卡。', source_url: 'https://weibo.com/3977696020/5381756790507166', references: [{ source_url: 'https://weibo.com/5192675496/5381756790507166', original_title: '261230 BLISSOO官推/story更新 JISOO 生日贺卡' }] },
  { id: '96e3d1b2', source_id: 'wb_stardust', source_platform: 'weibo', published_at: '2026-12-30T01:31:10+00:00', category: '官方公告', verification_status: 'unverified', title_zh: '🍀 【图片】261230 BLISSOO官推/story更新@sooyaaa_智秀 JISOO 生日贺卡 🎂 让我们一起为智秀庆祝生日吧！', original_title: '🍀 【图片】261230 BLISSOO官推/story更新@sooyaaa_智秀 JISOO 生日贺卡', original_text: '#kimjisoo[超话]# 261230 BLISSOO官推/story更新 JISOO 生日贺卡 让我们一起为智秀庆祝生日吧！', summary_zh: '2026年12月30日，BLISSOO官方社交账号发布了JISOO的生日贺卡，并邀请粉丝参与生日祝福活动。', source_url: 'https://weibo.com/5192675496/5381756790507166', references: [] },
  { id: 'bba10a6c', source_id: 'wb_echo', source_platform: 'weibo', published_at: '2026-12-30T07:53:25+00:00', category: '时尚', verification_status: 'unverified', title_zh: '261230 智秀 Dior Beauty 相关：智秀 X 全新 2027 Dior Addict 系列', original_title: '🍎 261230 智秀Dior beauty 相关 智秀 X NEW 2027 Dior Addict Collection', original_text: '#kimjisoo[超话]# 261230 智秀Dior beauty 相关 智秀 X NEW 2027 Dior Addict Collection', summary_zh: '2026年12月30日，金智秀与 Dior Beauty 的最新合作资讯，内容涉及全新 2027 Dior Addict 系列。', source_url: 'https://weibo.com/3977696020/5381853029231001', references: [] },
  { id: 'f0426dfe', source_id: 'google_news_en', source_platform: 'news_rss', publisher: 'Complex', published_at: '2026-12-28T16:30:02+00:00', category: '时尚', verification_status: 'reported', title_zh: 'Jisoo 分享全新 Dior Addict 照片并配文：“我迎接新年的新 Addict ♡”', original_title: 'Jisoo shares new Dior Addict photos with “My new Addict for the new year ♡” : BLACKPINK', original_text: 'Complex 报道：Jisoo shares new Dior Addict photos with “My new Addict for the new year ♡”', summary_zh: '据 Complex 报道，Jisoo 在社交媒体上分享了代言品牌 Dior Addict 的全新宣传照片。', source_url: 'https://news.google.com/rss/articles/dior-addict-en', references: [] },
  { id: 'b6522619', source_id: 'wb_echo', source_platform: 'weibo', published_at: '2026-12-28T09:00:27+00:00', category: '时尚', verification_status: 'unverified', title_zh: '261228 智秀Ins＆Story更新：新年新宠 @DiorBeauty', original_title: '261228 智秀Ins＆Story更新 🆕My new Addict for the new year ♡ @.diorbeauty', original_text: '#kimjisoo[超话]# 261228 智秀Ins＆Story更新 My new Addict for the new year @.diorbeauty', summary_zh: '2026年12月28日，JISOO 通过个人社交媒体账号分享了与 Dior Beauty 相关的内容。', source_url: 'https://weibo.com/3977696020/5381501234567890', references: [] },
  { id: '204bbdad', source_id: 'google_news_ko', source_platform: 'news_rss', publisher: 'mhnse.com', published_at: '2026-12-29T00:16:02+00:00', category: '时尚', verification_status: 'reported', title_zh: 'BLACKPINK Jisoo 惊艳亮相 Dior：解析其优雅的新年造型', original_title: 'BLACKPINK’s Jisoo Stuns in Dior: Inside Her Elegant New-Year Look', original_text: 'mhnse.com 报道：BLACKPINK’s Jisoo Stuns in Dior: Inside Her Elegant New-Year Look', summary_zh: '据 mhnse.com 报道，Jisoo 身着 Dior 服饰亮相，以优雅的新年造型惊艳全场。', source_url: 'https://news.google.com/rss/articles/dior-look', references: [] },
  { id: '649a8a31', source_id: 'google_news_ko', source_platform: 'news_rss', publisher: '한국면세뉴스', published_at: '2026-12-28T05:28:22+00:00', category: '时尚', verification_status: 'reported', title_zh: 'Dior 的新光芒：从 Haerin 到 JISOO、金妍儿 [KDF Radiance]', original_title: 'Dior in a New Light: From Haerin to JISOO, Yuna Kim [KDF Radiance]', original_text: '한국면세뉴스 报道：Dior in a New Light: From Haerin to JISOO, Yuna Kim', summary_zh: 'Dior 活动汇集了 Haerin、JISOO 以及金妍儿等艺人。', source_url: 'https://news.google.com/rss/articles/dior-newlight', references: [] }
];
{
  const byId = Object.fromEntries(DB.map((x) => [x.id, x]));
  ok('生日贺卡：两条微博（Echo / StarDust）判为同一事件', sameEvent(byId['9e7ee49d'], byId['96e3d1b2']));
  ok('生日贺卡：事件签名 = jisoo|social|birthday|2026-12-30（解析 261230）', eventKeyOf(byId['9e7ee49d']) === 'jisoo|social|birthday|2026-12-30', eventKeyOf(byId['9e7ee49d']));
  ok('扎克伯格合照：英文（Jisoo, Lisa and Rosé）与韩文报道判为同一事件', sameEvent(byId['fc1f59e5'], byId['cc9c4945']));
  ok('扎克伯格合照：韩文「저커버그」不被误判为杂志封面（magazine）', analyzeItem(byId['cc9c4945']).type !== 'magazine', analyzeItem(byId['cc9c4945']).type);
  ok('Dior Addict：英文报道 / 微博 Dior Addict / 微博 Ins 更新（My new Addict）判为同一事件', sameEvent(byId['f0426dfe'], byId['bba10a6c']) && sameEvent(byId['f0426dfe'], byId['b6522619']));
  ok('Dior Addict 与「Dior 新年造型」「Dior 新光芒（多人活动）」不误合并', !sameEvent(byId['bba10a6c'], byId['204bbdad']) && !sameEvent(byId['bba10a6c'], byId['649a8a31']));
  ok('Dior Addict 分类为「时尚」/ brand 类型', detectType(`${byId['bba10a6c'].title_zh} ${byId['bba10a6c'].original_title}`) === 'brand' && byId['bba10a6c'].category === '时尚');
  const { list, merged } = mergeDuplicates(DB);
  const byKey = Object.fromEntries(list.map((x) => [x.id, x]));
  ok('合并去重：9 条旧已发布记录 → 5 条唯一事件（3 组重复共合并 4 条）', list.length === 5 && merged.length === 3 && merged.reduce((n, m) => n + m.mergedIds.length, 0) === 4, `list=${list.length} merged=${merged.length}`);
  ok('生日贺卡合并为 1 条，另一条链接保留在 references', (() => { const b = list.filter((x) => /生日贺卡/.test(x.title_zh || '')); return b.length === 1 && b[0].references.some((r) => /5381756790507166/.test(r.source_url)) && b[0].merged_count === 2; })(), JSON.stringify(list.filter((x) => /生日贺卡/.test(x.title_zh || '')).map((x) => ({ id: x.id, refs: x.references.map((r) => r.source_url) }))));
  ok('扎克伯格合照合并为 1 条，中/韩/英来源链接保留', (() => { const b = list.filter((x) => /扎克伯格/.test(x.title_zh || '')); return b.length === 1 && b[0].references.length === 1 && /zuck-ko|zuck-en/.test(JSON.stringify(b[0].references) + b[0].source_url) && b[0].merged_count === 2; })());
  ok('Dior Addict 合并为 1 条（3 条来源），且不与 Dior 新年造型 / 新光芒合并', (() => { const b = list.filter((x) => /Dior Addict/i.test(`${x.title_zh} ${x.original_title}`)); const look = byKey['204bbdad'], nl = byKey['649a8a31']; return b.length === 1 && b[0].merged_count === 3 && b[0].references.length === 2 && !!look && !!nl; })(), JSON.stringify(list.filter((x) => /Dior Addict/i.test(`${x.title_zh} ${x.original_title}`)).map((x) => ({ id: x.id, n: x.merged_count, refs: x.references.map((r) => r.source_url) }))));
  ok('合并后仍保留全部原文链接（主记录 source_url + references）', list.every((x) => !!x.source_url));
  // 首页 1 重要 + 3 最新（用 9 条旧数据合并后的 5 条）
  const home = pickHomeNews(list, 4);
  ok('首页最多 4 条：1 条重要动态 + 其余按最新时间补足，不足 4 条按实际数量', home.length === 4 && isImportant(home[0]) && new Set(home.map((x) => x.id)).size === 4, home.map((x) => `${importanceScore(x)}:${x.id}`).join(', '));
  ok('首页无重要动态时按最新时间展示 4 条', (() => { const plain = DB.slice(0, 2).map((x) => ({ ...x, category: '公开行程', title_zh: x.title_zh.replace(/专辑|封面|官宣/g, ''), original_title: x.original_title })); const h = pickHomeNews(plain, 4); return h.length === 2 && h[0].published_at >= h[1].published_at; })());
  // 来源显示名
  ok('来源实名：wb_echo / wb_stardust / google_news_ko 不显示内部代码', sourceLabelOf('wb_echo') === '微博 · @金智秀_KimJisooEcho' && sourceLabelOf('wb_stardust') === '微博 · @KimJisoo金智秀_StarDust' && sourceLabelOf('google_news_ko') === 'Google News · 지수 (KO)' && !/wb_echo|google_news_ko/.test(sourceLabelOf('wb_echo') + sourceLabelOf('google_news_ko')));
  ok('来源实名：Google News 条目优先显示真实媒体名（如 Complex（Google News））', displaySourceOf(byId['f0426dfe']) === 'Complex（Google News）', displaySourceOf(byId['f0426dfe']));
  ok('来源实名：无 publisher 的旧数据回退为配置来源名（不显示内部 ID）', displaySourceOf({ source_id: 'google_news_en', source_platform: 'news_rss' }) === 'Google News · JISOO (EN)');
}

// ---------------------------------------------------------------------------
section('8. 采集器 ingestItem：相关性 / 传闻 / 饭圈 / 来源实名 / 重要度');
{
  const q = { version: '2.0', autoPublishOfficial: true, sources: [], items: [], logs: [] };
  const gn = (id, title, outlet, iso, extra = {}) => ({ external_id: `gn:${id}`, original_title: title, original_text: `${outlet} 报道：${title}`, source_url: `https://news.google.com/rss/articles/${id}`, cover_url: null, published_at: iso, language: 'en', category_hint: '公开行程', publisher: outlet, is_repost: false, ...extra });
  const rGroup = ingestItem(q, src('google_news_en'), gn('g-bp', 'BLACKPINK announces 2027 world tour', 'Soompi', '2026-12-30T03:00:00Z'), cfg);
  ok('Google News 只提 BLACKPINK 的团体通稿 → rejected，不进入公开动态流', rGroup.action === 'new' && rGroup.status === 'rejected' && /未提及 JISOO/.test(q.items.find((i) => i.id === rGroup.id).pending_reason || q.items.find((i) => i.id === rGroup.id).ai_reason || ''), JSON.stringify(rGroup));
  const rOther = ingestItem(q, src('google_news_ko'), gn('g-lisa', 'BLACKPINK’s Lisa stuns at Paris Fashion Week', 'OSEN', '2026-12-30T03:10:00Z'), cfg);
  ok('其他成员为主（Lisa）→ rejected', rOther.action === 'new' && rOther.status === 'rejected');
  const rZuck = ingestItem(q, src('google_news_en'), gn('g-zuck-en', 'BLACKPINK’s Jisoo, Lisa and Rosé featured in Mark Zuckerberg’s 2026 year-end photos', 'Howl.Link', '2026-12-30T11:03:00Z'), cfg);
  ok('扎克伯格合照（标题点名 JISOO）→ 保留为 pending（D 级搜索聚合不自动发布）', rZuck.action === 'new' && rZuck.status === 'pending');
  const rZuckKo = ingestItem(q, src('google_news_ko'), gn('g-zuck-ko', '블랙핑크, 인스타 주인의 연말 결산에 당당히 등장…저커버그, 직접 지수·리사·로제와 한 컷 자랑', '조선일보', '2026-12-30T01:59:00Z'), cfg);
  ok('扎克伯格合照韩文报道 → 合并到同事件（不新增条目），链接保留为参考来源', rZuckKo.action === 'merged' && q.items.length === 1 + 2 && q.items.find((i) => i.id === rZuck.id).references.some((r) => /g-zuck-ko/.test(r.source_url)));
  const rRumor = ingestItem(q, src('wb_echo'), { external_id: 'weibo:r1', original_title: 'JISOO 恋情曝光 与某演员热恋', original_text: 'JISOO 恋情 爆料 热恋', source_url: 'https://weibo.com/3977696020/r1', cover_url: null, published_at: '2026-12-30T04:00:00Z', language: 'zh', category_hint: '社交媒体', publisher: '@金智秀_KimJisooEcho', is_repost: false }, cfg);
  ok('未经证实的传闻（恋情爆料）→ rejected', rRumor.status === 'rejected');
  const rFan = ingestItem(q, src('wb_stardust'), { external_id: 'weibo:f1', original_title: 'JISOO 生日应援大屏解锁 集资打投', original_text: 'JISOO 生日应援 大屏 解锁任务 集资 打投 特典 手幅', source_url: 'https://weibo.com/5192675496/f1', cover_url: null, published_at: '2026-12-30T04:10:00Z', language: 'zh', category_hint: '社交媒体', publisher: '@KimJisoo金智秀_StarDust', is_repost: false }, cfg);
  ok('饭圈应援 / 打投 / 集资 → rejected', rFan.status === 'rejected');
  // 生日贺卡：两个粉丝站先后到达 → 合并为 1 条；官方晚到升级
  const card1 = { external_id: 'weibo:c1', original_title: '261230 BLISSOO X & Ins 动态更新：JISOO 生日贺卡', original_text: '261230 BLISSOO X & Ins story更新 JISOO 生日贺卡 一起庆祝 JISOO 的生日吧！', source_url: 'https://weibo.com/3977696020/c1', cover_url: null, published_at: '2026-12-30T01:31:31Z', language: 'zh', category_hint: '官方公告', publisher: '@金智秀_KimJisooEcho', is_repost: false };
  const card2 = { external_id: 'weibo:c2', original_title: '【图片】261230 BLISSOO官推/story更新@sooyaaa_智秀 JISOO 生日贺卡', original_text: '261230 BLISSOO官推/story更新 JISOO 生日贺卡 让我们一起为智秀庆祝生日吧！', source_url: 'https://weibo.com/5192675496/c2', cover_url: null, published_at: '2026-12-30T01:31:10Z', language: 'zh', category_hint: '官方公告', publisher: '@KimJisoo金智秀_StarDust', is_repost: false };
  const before = q.items.length;
  const c1 = ingestItem(q, src('wb_echo'), card1, cfg);
  const c2 = ingestItem(q, src('wb_stardust'), card2, cfg);
  ok('生日贺卡：两个粉丝站同事件 → 只新增 1 条，第二条合并并保留链接', c1.action === 'new' && c2.action === 'merged' && q.items.length === before + 1 && q.items.find((i) => i.id === c1.id).references.length === 1, JSON.stringify({ c1, c2 }));
  const c3 = ingestItem(q, src('wb_official'), { ...card1, external_id: 'weibo:c3', original_title: 'JISOO 生日贺卡：一起为智秀送上祝福', source_url: 'https://weibo.com/7458000931/c3', publisher: '@sooyaaa_智秀（官方）', published_at: '2026-12-30T02:00:00Z' }, cfg);
  ok('生日贺卡：官方来源晚到 → 升级为主记录并自动发布，原两条链接保留为参考来源', c3.action === 'merged' && c3.promoted === true && q.items.find((i) => i.id === c1.id).source_id === 'wb_official' && q.items.find((i) => i.id === c1.id).publish_status === 'published' && q.items.find((i) => i.id === c1.id).references.length === 2);
  const feed = buildPublicFeed(q, {});
  const pub = feed.items.find((i) => i.source_id === 'wb_official' && /生日贺卡/.test(i.title_zh));
  ok('公开快照：已发布条目带 source_name（真实来源名），不出现内部代码', !!pub && pub.source_name === '微博 · @sooyaaa_智秀（官方）' && feed.items.every((i) => !!i.source_name && !/^[a-z0-9_\-]+$/i.test(i.source_name)), pub && pub.source_name);
  ok('公开快照：不含 rejected（团体通稿 / 传闻 / 饭圈）条目', !JSON.stringify(feed).includes('world tour') && !JSON.stringify(feed).includes('热恋') && !JSON.stringify(feed).includes('应援大屏'));
  ok('公开快照：每条都带 importance 字段（供首页 1 重要 + 3 最新选取）', feed.items.every((i) => typeof i.importance === 'number') && feed.items.some((i) => i.importance >= 24));
}

// ---------------------------------------------------------------------------
console.log(results.join('\n'));
console.log(`\n合计：${pass} 通过 / ${fail} 失败`);
if (fail) process.exitCode = 1;
