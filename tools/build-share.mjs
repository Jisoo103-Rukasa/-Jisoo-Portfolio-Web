// 生成每条动态的独立分享卡片页：share/<id>.html + assets/js/share-pages.js
// 用途：社交平台（X / 微信 / Telegram 等）抓取链接预览时能读到该条动态自己的标题、摘要与封面图；
//       用户点开后立刻跳到 news.html#nw-<id> 定位并高亮该条动态。
// 数据来源：assets/data/news-live.json（GitHub Actions 采集快照）+ Supabase news 表（已发布）+ data.js 历史归档。
// 用法：node tools/build-share.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://jisooforever.click';
const OUT_DIR = path.join(ROOT, 'share');
const MAP_FILE = path.join(ROOT, 'assets', 'js', 'share-pages.js');
const HERO = `${SITE}/assets/img/hero-red.webp?v=20261227`;

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
function evalWindow(rel) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(read(rel), ctx);
  return ctx.window;
}
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
function cleanText(s, max = 120) {
  const t = String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/(?:^|\s)www\.\S+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
}
function absCover(c) {
  const s = String(c || '').trim();
  if (!s) return HERO;
  if (/^https?:\/\//i.test(s)) return s;
  return `${SITE}/${s.replace(/^\/+/, '')}`;
}

const covers = (() => { try { return evalWindow('assets/js/news-covers.js').JISOO_NEWS_COVERS || {}; } catch (_e) { return {}; } })();
const items = new Map();
const put = (id, data) => {
  const key = String(id || '').trim();
  if (!key || !data || !data.title) return;
  if (!items.has(key)) items.set(key, { id: key, ...data });
};

// 1) GitHub Actions 采集快照（news-live.json）
try {
  const feed = JSON.parse(read('assets/data/news-live.json'));
  (feed.items || []).filter((it) => it && it.publish_status === 'published').forEach((it) => {
    put(it.id, {
      title: it.title_zh || it.original_title || '',
      summary: cleanText(it.summary_zh || it.original_text || ''),
      cover: absCover(covers[String(it.id)] || it.cover_url),
      date: it.published_at || it.fetched_at || ''
    });
  });
} catch (e) { console.warn('news-live.json skipped:', e.message); }

// 2) Supabase news 表（已发布）
try {
  const cfg = read('assets/js/news-config.js');
  const url = (cfg.match(/url:\s*'([^']+)'/) || [])[1];
  const key = (cfg.match(/anonKey:\s*'([^']+)'/) || [])[1];
  if (url && key) {
    const r = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/news?select=*&publish_status=eq.published&order=published_at.desc&limit=300`, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' }
    });
    if (r.ok) {
      const rows = await r.json();
      (Array.isArray(rows) ? rows : []).forEach((row) => {
        put(row.id, {
          title: row.title_zh || row.original_title || '',
          summary: cleanText(row.summary_zh || row.original_text || ''),
          cover: absCover(covers[String(row.id)] || row.cover_url),
          date: row.published_at || row.fetched_at || ''
        });
      });
    } else console.warn('supabase news http', r.status);
  }
} catch (e) { console.warn('supabase news skipped:', e.message); }

// 3) data.js 历史归档
try {
  const D = evalWindow('assets/js/data.js').JISOO_DATA || {};
  (D.news || []).forEach((n) => {
    put(n.id, {
      title: n.title || '',
      summary: cleanText(n.body || ''),
      cover: absCover(n.img),
      date: n.date || ''
    });
  });
} catch (e) { console.warn('data.js skipped:', e.message); }

fs.mkdirSync(OUT_DIR, { recursive: true });
const keep = new Set();
const map = {};
for (const it of items.values()) {
  const file = `${it.id}.html`;
  keep.add(file);
  map[it.id] = 1;
  const title = `${it.title} · JISOO ARCHIVE`;
  const desc = it.summary || 'JISOO（金智秀）最新动态 · 非官方粉丝作品档案';
  const target = `../news.html#nw-${encodeURIComponent(it.id)}`;
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}/news.html#nw-${esc(encodeURIComponent(it.id))}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="JISOO 作品档案">
<meta property="og:locale" content="zh_CN">
<meta property="og:title" content="${esc(it.title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}/share/${esc(encodeURIComponent(it.id))}.html">
<meta property="og:image" content="${esc(it.cover)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(it.title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(it.cover)}">
<meta http-equiv="refresh" content="0; url=${esc(target)}">
<style>html,body{margin:0;height:100%}body{display:grid;place-items:center;background:#1a1113;color:#f7f2ea;font-family:system-ui,-apple-system,"PingFang SC",sans-serif;text-align:center;padding:24px}a{color:#f3d9a4}</style>
<script>location.replace(${JSON.stringify(target)});</script>
</head>
<body><p>正在打开动态… <a href="${esc(target)}">点击查看</a></p></body>
</html>`;
  fs.writeFileSync(path.join(OUT_DIR, file), html, 'utf8');
}
// 清理已不存在的旧分享页
for (const f of fs.readdirSync(OUT_DIR)) {
  if (f.endsWith('.html') && !keep.has(f)) fs.unlinkSync(path.join(OUT_DIR, f));
}
fs.writeFileSync(MAP_FILE, `/* 由 tools/build-share.mjs 自动生成：存在独立分享卡片页的动态 id 列表 */\nwindow.JISOO_SHARE_PAGES = ${JSON.stringify(map)};\n`, 'utf8');
console.log(`generated share pages: ${keep.size} → share/*.html, map → assets/js/share-pages.js`);
