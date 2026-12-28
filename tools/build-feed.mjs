// 生成 Atom 订阅源：feed.xml（最新动态）
// 数据来源：Supabase news 表（已发布）+ assets/data/news-live.json（GitHub Actions 采集快照，已发布）+ data.js 历史归档。
// 用法：node tools/build-feed.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://jisooforever.click';
const OUT = path.join(ROOT, 'feed.xml');
const MAX = 40;

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
function cleanText(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/(?:^|\s)www\.\S+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
const iso = (v) => {
  const t = Date.parse(v || '');
  return Number.isFinite(t) ? new Date(t).toISOString() : '';
};

const entries = new Map();
const put = (id, e) => {
  const key = String(id || '').trim();
  if (!key || !e || !e.title || !e.updated) return;
  const prev = entries.get(key);
  if (!prev || e.updated > prev.updated) entries.set(key, { ...e, id: key });
};
const entryOf = (id, title, summary, link, updated, cat) => ({
  id: `tag:jisooforever.click,2026:news/${id}`,
  title, link, updated, summary, cat: cat || ''
});

// 1) Supabase news 表（已发布）
try {
  const cfg = read('assets/js/news-config.js');
  const url = (cfg.match(/url:\s*'([^']+)'/) || [])[1];
  const key = (cfg.match(/anonKey:\s*'([^']+)'/) || [])[1];
  if (url && key) {
    const r = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/news?select=*&publish_status=eq.published&order=published_at.desc&limit=200`, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' }
    });
    if (r.ok) {
      const rows = await r.json();
      (Array.isArray(rows) ? rows : []).forEach((row) => {
        put(row.id, entryOf(
          row.id,
          row.title_zh || row.original_title || '（无标题）',
          cleanText(row.summary_zh || row.original_text || ''),
          `${SITE}/news.html#nw-${encodeURIComponent(row.id)}`,
          iso(row.published_at || row.fetched_at || row.created_at),
          row.category || ''
        ));
      });
    } else console.warn('supabase news http', r.status);
  }
} catch (e) { console.warn('supabase news skipped:', e.message); }

// 2) GitHub Actions 采集快照（news-live.json，已发布）
try {
  const feed = JSON.parse(read('assets/data/news-live.json'));
  (feed.items || []).filter((it) => it && it.publish_status === 'published').forEach((it) => {
    put(it.id, entryOf(
      it.id,
      it.title_zh || it.original_title || '（无标题）',
      cleanText(it.summary_zh || it.original_text || ''),
      `${SITE}/news.html#nw-${encodeURIComponent(it.id)}`,
      iso(it.published_at || it.fetched_at || it.updated_at),
      it.category || ''
    ));
  });
} catch (e) { console.warn('news-live.json skipped:', e.message); }

// 3) data.js 历史归档（仅当上面两个来源都没有内容时兜底）
if (!entries.size) {
  try {
    const ctx = { window: {} };
    vm.createContext(ctx);
    vm.runInContext(read('assets/js/data.js'), ctx);
    ((ctx.window.JISOO_DATA || {}).news || []).forEach((n) => {
      const d = String(n.date || '').replace(/\./g, '-');
      put(n.id, entryOf(
        n.id, n.title || '（无标题）', cleanText(n.body || ''),
        `${SITE}/news.html#nw-${encodeURIComponent(n.id)}`,
        iso(`${d}T00:00:00+09:00`), n.cat || ''
      ));
    });
  } catch (e) { console.warn('data.js skipped:', e.message); }
}

const list = [...entries.values()].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, MAX);
const feedUpdated = list[0] ? list[0].updated : new Date().toISOString();

const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="zh-CN">
  <title>JISOO ARCHIVE · 最新动态</title>
  <subtitle>JISOO（金智秀）非官方粉丝作品档案：最新动态、行程与作品消息</subtitle>
  <link href="${SITE}/feed.xml" rel="self" type="application/atom+xml"/>
  <link href="${SITE}/news.html" rel="alternate" type="text/html"/>
  <id>${SITE}/</id>
  <updated>${esc(feedUpdated)}</updated>
  <author><name>JISOO ARCHIVE</name><uri>${SITE}/</uri></author>
  <rights>非官方粉丝站，内容版权归原权利人所有</rights>
  <generator uri="${SITE}/">jisoo-archive build-feed</generator>
${list.map((e) => `  <entry>
    <title>${esc(e.title)}</title>
    <link href="${esc(e.link)}" rel="alternate" type="text/html"/>
    <id>${esc(e.id)}</id>
    <updated>${esc(e.updated)}</updated>
${e.cat ? `    <category term="${esc(e.cat)}"/>\n` : ''}    <summary type="text">${esc(e.summary)}</summary>
  </entry>`).join('\n')}
</feed>
`;
fs.writeFileSync(OUT, xml, 'utf8');
console.log(`generated feed.xml entries=${list.length} updated=${feedUpdated}`);
