#!/usr/bin/env node
// ============================================================================
// JISOO ARCHIVE V2.0 · 已发布旧数据规范化（离线，不联网、不写数据库）
// 作用：把「旧公开快照（news-live.json）」与「数据库已发布行快照（只读导出）」合并去重后：
//   · 生成新的公开静态快照 assets/data/news-live.json（只含已发布、已去重合并的条目 + 来源实名）
//   · 生成私有队列 .jisoo-news/news-queue.json（保留全部历史：已发布 / 合并归档 archived / 待审核 / 已拒绝）
//   · 生成迁移报告（合并分组、拒绝/待审原因、数量变化）
// 原则：不删除任何历史记录；重复记录使用「合并 + 关联 + 归档（merged_into）」处理。
// 用法：
//   node tools/news-normalize-published.mjs --db <db-published.json> --feed <old-news-live.json> \
//        [--out-feed assets/data/news-live.json] [--out-queue .jisoo-news/news-queue.json] [--report <file>]
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  assessRelevance, tierOfSource, normalizeTier, mergeDuplicates, buildPublicFeed, eventKeyOf,
  importanceScore, isChineseTitle, isTitleOnly, clip, SOURCE_LABELS
} from '../supabase/functions/collect-news/news-core.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (flag, def) => { const i = process.argv.indexOf(flag); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def; };
const DB_FILE = arg('--db', '');
const FEED_IN = arg('--feed', path.join(ROOT, 'assets', 'data', 'news-live.json'));
const OUT_FEED = arg('--out-feed', path.join(ROOT, 'assets', 'data', 'news-live.json'));
const OUT_QUEUE = arg('--out-queue', path.join(ROOT, '.jisoo-news', 'news-queue.json'));
const REPORT = arg('--report', '');
const nowIso = new Date().toISOString();

const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'news-sources.json'), 'utf8'));
const srcMap = Object.fromEntries(cfg.sources.map((s) => [s.id, s]));
const oldFeed = JSON.parse(fs.readFileSync(FEED_IN, 'utf8'));
const dbRows = DB_FILE && fs.existsSync(DB_FILE) ? (JSON.parse(fs.readFileSync(DB_FILE, 'utf8')).rows || []) : [];
const feedSources = Object.fromEntries((oldFeed.sources || []).map((s) => [s.id, s]));

function normFromDb(r) {
  const src = srcMap[r.source_id] || {};
  const refs = (r.news_references || []).filter((x) => x && x.source_url).map((x) => ({
    source_platform: x.source_platform || src.platform || '', source_account: x.source_account || src.account || '',
    source_url: x.source_url, original_title: x.original_title || '', published_at: x.published_at || ''
  }));
  return {
    id: String(r.id), source_id: r.source_id || '', source_platform: r.source_platform || src.platform || '',
    source_account: r.source_account || src.account || '', publisher: r.publisher || null,
    external_id: r.external_id || '', original_title: r.original_title || '', title_zh: r.title_zh || r.original_title || '',
    original_text: r.original_text || '', summary_zh: r.summary_zh || '', source_url: r.source_url || '', cover_url: r.cover_url || null,
    category: r.category || '公开行程', tags: Array.isArray(r.tags) ? r.tags : [],
    published_at: r.published_at || '', event_at: r.event_at || null, fetched_at: r.fetched_at || '', updated_at: r.updated_at || '',
    reviewed_at: r.reviewed_at || '', language: r.language || 'en', verification_status: r.verification_status || 'unverified',
    publish_status: 'published', is_featured: !!r.is_featured, is_repost: !!r.is_repost,
    source_tier: normalizeTier(r.source_tier) || tierOfSource(src), translation_status: r.translation_status || 'manual',
    dedupe_key: r.dedupe_key || '', event_key: r.event_key || eventKeyOf(r), references: refs,
    _from: 'db'
  };
}
function normFromFeed(it) {
  const src = srcMap[it.source_id] || {};
  const refs = (Array.isArray(it.references) ? it.references : []).filter((x) => x && x.source_url).map((x) => ({
    source_platform: x.source_platform || '', source_account: x.source_account || '', source_url: x.source_url,
    original_title: x.original_title || '', published_at: x.published_at || ''
  }));
  return {
    ...it,
    publisher: it.publisher || null,
    source_platform: it.source_platform || src.platform || '', source_account: it.source_account || src.account || '',
    source_tier: normalizeTier(it.source_tier) || tierOfSource(src),
    is_repost: !!it.is_repost, references: refs, event_key: it.event_key || eventKeyOf(it),
    title_zh: it.title_zh || it.original_title || '',
    _from: 'feed'
  };
}

// 1) 已发布池：数据库已发布行 + 旧快照里已发布的条目
const publishedPool = [];
const seenId = new Set();
for (const r of dbRows) { const it = normFromDb(r); if (!seenId.has(it.id)) { seenId.add(it.id); publishedPool.push(it); } }
for (const it of (oldFeed.items || [])) {
  if (!it || it.publish_status !== 'published') continue;
  if (seenId.has(it.id)) continue;
  seenId.add(it.id); publishedPool.push(normFromFeed(it));
}
const beforePublished = publishedPool.length;

// 2) 合并去重（同事件多来源 → 主记录 + 参考来源；被合并行归档，不删除）
const { list: primaries, merged } = mergeDuplicates(publishedPool, srcMap);
const primaryById = new Map(primaries.map((p) => [p.id, p]));
const archived = [];
for (const p of primaries) {
  for (const mid of (p.merged_ids || [])) {
    if (mid === p.id) continue;
    const old = publishedPool.find((x) => x.id === mid);
    if (!old) continue;
    archived.push({
      ...old, publish_status: 'archived', merged_into: p.id, merged_at: nowIso,
      archived_from: 'published', pending_reason: null
    });
  }
}
const queueItems = [];
for (const p of primaries) {
  queueItems.push({
    ...p, publish_status: 'published',
    pending_reason: null, ai_verdict: 'approve', ai_reason: '旧数据规范化：保留已发布主记录', ai_moderated_at: nowIso,
    merged_count: p.merged_count || 1, merged_ids: p.merged_ids || [p.id]
  });
}
queueItems.push(...archived);

// 3) 旧快照中未发布的条目（pending / rejected / archived）→ 留在私有队列，不进入公开快照
//    重新做相关性判定：不相关 / 饭圈 / 传闻 → rejected（保留记录与原因，不删除）；其余保持 pending
const oldUnpublished = (oldFeed.items || []).filter((it) => it && it.publish_status !== 'published');
let rejByRelevance = 0;
for (const raw of oldUnpublished) {
  if (seenId.has(raw.id)) continue;
  const it = normFromFeed(raw);
  const src = srcMap[it.source_id] || {};
  const rel = assessRelevance(it, { tier: tierOfSource(src), platform: src.platform || it.source_platform });
  const status = raw.publish_status === 'rejected' ? 'rejected' : (rel.relevant ? 'pending' : 'rejected');
  if (status === 'rejected' && raw.publish_status !== 'rejected') rejByRelevance += 1;
  queueItems.push({
    ...it,
    publish_status: status,
    relevance_reason: rel.reason,
    pending_reason: status === 'pending' ? (raw.pending_reason || (rel.relevant ? '待人工审核 / 翻译（D 级或未翻译内容不自动发布）' : rel.reason)) : null,
    ai_reason: status === 'rejected' ? (rel.reason || raw.ai_reason || '已拒绝') : (raw.ai_reason || null),
    ai_verdict: status === 'rejected' ? 'reject' : (raw.ai_verdict || 'review')
  });
}

// 4) 队列 sources（真实来源名 + 分级 + 最近检查时间）
const queueSources = cfg.sources.map((s) => {
  const prev = feedSources[s.id] || {};
  const times = oldUnpublished.map((x) => x.fetched_at).filter(Boolean).sort();
  return {
    id: s.id, name: s.name, platform: s.platform, account: s.account,
    sourceType: s.sourceType, tier: tierOfSource(s), enabled: !!s.enabled, autoPublish: !!s.autoPublish,
    intervalMinutes: s.intervalMinutes, disabledReason: s.disabledReason || null,
    lastCheckedAt: prev.lastCheckedAt || oldFeed.lastCheckedAt || null,
    lastSuccessAt: prev.lastSuccessAt || null, lastFailureAt: null, failureCount: 0,
    lastContentAt: prev.lastContentAt || null, lastError: null,
    itemCount: queueItems.filter((i) => i.source_id === s.id).length
  };
});
const queue = {
  version: '2.0', generatedAt: nowIso,
  lastReviewedAt: oldFeed.lastReviewedAt || null,
  autoPublishOfficial: !!cfg.autoPublishOfficial,
  sources: queueSources, items: queueItems, logs: oldFeed.logs || []
};
const feed = buildPublicFeed(queue, { generatedAt: nowIso });
// 静态快照补齐：只含已发布，已按事件去重；sources 保留公开元信息
feed.version = '2.0';
feed.mode = 'static-feed';

// 5) 报告
const countBy = (arr, key) => arr.reduce((m, x) => { const k = x[key] || '—'; m[k] = (m[k] || 0) + 1; return m; }, {});
const report = {
  generatedAt: nowIso,
  inputs: { dbSnapshot: DB_FILE || null, dbPublishedRows: dbRows.length, oldFeed: FEED_IN, oldFeedItems: (oldFeed.items || []).length, oldFeedPublished: (oldFeed.items || []).filter((x) => x.publish_status === 'published').length },
  before: { publishedRows: beforePublished, uniquePublishedBefore: beforePublished, pendingInFeed: (oldFeed.items || []).filter((x) => x.publish_status === 'pending').length },
  after: {
    publicFeedItems: feed.items.length,
    queueItems: queue.items.length,
    queueStatus: countBy(queue.items, 'publish_status'),
    queueTiers: countBy(queue.items, 'source_tier'),
    queueSources: countBy(queue.items, 'source_id'),
    rejByRelevance,
    archivedFromPublished: archived.length,
    mergedGroups: merged.length,
    mergedDroppedFromPublic: archived.length
  },
  mergedGroups: merged.map((m) => ({
    primaryId: m.primaryId, primaryTitle: m.title, mergedIds: m.mergedIds,
    mergedCount: m.mergedIds.length + 1
  })),
  archived: archived.map((a) => ({ id: a.id, merged_into: a.merged_into, source_id: a.source_id, title: a.title_zh || a.original_title, source_url: a.source_url })),
  rejectedByRelevance: queueItems.filter((i) => i.publish_status === 'rejected' && i.relevance_reason && i.ai_reason === i.relevance_reason).map((i) => ({ id: i.id, source_id: i.source_id, title: i.title_zh || i.original_title, reason: i.relevance_reason })),
  publicFeedPreview: feed.items.slice(0, 12).map((i) => ({ id: i.id, published_at: i.published_at, source_name: i.source_name, category: i.category, title: i.title_zh, importance: i.importance, refs: i.references.length }))
};

if (process.argv.includes('--dry-run')) {
  console.log(JSON.stringify({ before: report.before, after: report.after, mergedGroups: report.mergedGroups }, null, 1));
} else {
  fs.mkdirSync(path.dirname(OUT_FEED), { recursive: true });
  fs.mkdirSync(path.dirname(OUT_QUEUE), { recursive: true });
  fs.writeFileSync(OUT_FEED, JSON.stringify(feed, null, 1) + '\n', 'utf8');
  fs.writeFileSync(OUT_QUEUE, JSON.stringify(queue, null, 1) + '\n', 'utf8');
  if (REPORT) { fs.mkdirSync(path.dirname(REPORT), { recursive: true }); fs.writeFileSync(REPORT, JSON.stringify(report, null, 1) + '\n', 'utf8'); }
  console.log(`[normalize] published ${beforePublished} -> ${feed.items.length} unique public items; archived ${archived.length}; queue ${queue.items.length} (${JSON.stringify(report.after.queueStatus)}); rejectedByRelevance ${rejByRelevance}`);
}

export { };
