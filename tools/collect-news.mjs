#!/usr/bin/env node
// ============================================================================
// JISOO ARCHIVE V1.2 · 静态动态采集器（Node 22，无第三方依赖）
// 作用：作为 Supabase Edge Function 的「零密钥」备选/回退通道——由 GitHub Actions 每 30 分钟
//       在云端运行，抓取公开信息源（官方 YouTube RSS、BLISSOO 官网、Wikipedia API、Google News RSS），
//       去重合并后写入 assets/data/news-live.json；网站前端在数据库不可用或未配置时读取它。
// 用法：
//   node tools/collect-news.mjs                 抓取到期来源
//   node tools/collect-news.mjs --force         忽略间隔，强制抓取全部启用来源
//   node tools/collect-news.mjs --list          查看当前 feed 中的条目与状态
//   node tools/collect-news.mjs --approve <id>  审核通过（发布）
//   node tools/collect-news.mjs --reject <id>   拒绝收录
//   node tools/collect-news.mjs --feature <id>  置顶 / --unfeature 取消置顶
// 本地需要代理访问 Google 时：NEWS_PROXY=http://127.0.0.1:9527 node tools/collect-news.mjs
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES_FILE = path.join(ROOT, 'news-sources.json');
const FEED_FILE = path.join(ROOT, 'assets', 'data', 'news-live.json');
const PROXY = process.env.NEWS_PROXY || '';
const YT_KEY = process.env.YOUTUBE_API_KEY || '';
const WEIBO_COOKIE = process.env.WEIBO_COOKIE || '';
const UA = 'JISOO-Archive-NewsBot/1.3 (+https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web/)';
const CATEGORIES = ['官方公告', '社交媒体', '音乐', '影视', '时尚', '舞台', '综艺', '荣誉', '公开行程'];

const nowIso = () => new Date().toISOString();
const sha = (s, len = 40) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, len);
const stripHtml = (s) => String(s || '')
  .replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/\s+/g, ' ').trim();
const normKey = (s) => String(s || '').toLowerCase().normalize('NFKC').replace(/[\s\p{P}\p{S}]+/gu, '');
const clip = (s, n) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  const chars = Array.from(t);
  return chars.length > n ? `${chars.slice(0, Math.max(0, n - 1)).join('')}…` : t;
};

function classify(item, platform) {
  const t = `${item.original_title} ${item.original_text}`;
  // 英文关键词加词边界，避免 "host" 里的 "ost" 被当成音乐类
  if (/\b(tour|concert|fan ?meeting|meet ?& ?greet|meet and greet|event|party|birthday)\b|见面会|演唱会|巡演|活动|生日|见面/i.test(t) && !/music show|\bmv\b|album|single|behind/i.test(t)) return '公开行程';
  if (/\b(stage|performance|performs?|fancam|music show|red carpet|mc|host|hosting)\b|무대|직캠|特别舞台|舞台|红毯|主持/i.test(t) && !/\b(album|single|comeback)\b|预售/i.test(t)) return '舞台';
  if (/\b(variety|entertainment show)\b|综艺|예능/i.test(t)) return '综艺';
  if (/\b(album|single|mv|music|song|track|ost|release|comeback|billboard|chart|teaser|debut)\b|专辑|单曲|新歌|发行|预售|음원|컴백|앨범/i.test(t)) return '音乐';
  if (/\b(drama|film|movie|series|netflix|acting|actor|actress)\b|剧|电影|开播|上映|收视|演技|드라마|영화/i.test(t)) return '影视';
  if (/\b(dior|cartier|vogue|elle|bazaar|w korea|magazine|cover|brand|ambassador|fashion|dress|gown|outfit|styling|met gala|campaign|jewelry)\b|时装|杂志|封面|代言|品牌|画报|礼服|造型|드레스|패션|화보|주얼리|스타일링/i.test(t)) return '时尚';
  if (/\b(award|prize|wins?|winning|honor)\b|奖|颁奖|荣誉|대상|수상/i.test(t)) return '荣誉';
  if (platform === 'weibo' || platform === 'instagram' || platform === 'x') return '社交媒体';
  if (item.category_hint && CATEGORIES.includes(item.category_hint)) return item.category_hint;
  return '公开行程';
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function fetchOnce(url, timeoutMs = 20000) {
  if (PROXY) {
    const out = execFileSync('curl', ['-sS', '-L', '--max-time', String(Math.round(timeoutMs / 1000)), '-x', PROXY, '-A', UA, '-w', '\n__HTTP__%{http_code}', url], { encoding: 'utf8', maxBuffer: 24 * 1024 * 1024 });
    const m = out.match(/\n__HTTP__(\d+)$/);
    const status = m ? Number(m[1]) : 0;
    return { status, text: m ? out.slice(0, m.index) : out };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, Accept: '*/*' } });
    return { status: res.status, text: await res.text() };
  } finally { clearTimeout(timer); }
}
// 与 Edge Function 对齐：429 / 408 / 5xx / 网络错误按指数退避重试（约 600ms → 1500ms → 3600ms）
async function fetchText(url, timeoutMs = 20000, retries = 2) {
  let last = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const r = await fetchOnce(url, timeoutMs);
      const retryable = r.status === 429 || r.status === 408 || r.status >= 500;
      if (retryable && attempt < retries) { last = r; await sleep(600 * Math.pow(2.4, attempt)); continue; }
      return r;
    } catch (err) {
      if (attempt >= retries) throw err;
      await sleep(600 * Math.pow(2.4, attempt));
    }
  }
  return last || { status: 0, text: '' };
}

// ------------------------------- 适配器 -------------------------------
// 官方 YouTube Data API v3（可选，配置 YOUTUBE_API_KEY 后优先使用；每次 1 配额单位）
async function adaptYoutubeDataApi(channelId, filter) {
  const uploads = 'UU' + channelId.slice(2);
  const api = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=15&playlistId=${encodeURIComponent(uploads)}&key=${encodeURIComponent(YT_KEY)}`;
  const res = await fetchText(api, 15000, 1);
  if (res.status !== 200) throw new Error(`youtube data api http ${res.status}: ${clip(res.text || '', 140)}`);
  const data = JSON.parse(res.text);
  const out = [];
  for (const it of (data.items || [])) {
    const sn = it.snippet || {}; const cd = it.contentDetails || {};
    const id = cd.videoId || (sn.resourceId && sn.resourceId.videoId);
    const title = stripHtml(sn.title || ''); const desc = stripHtml(sn.description || '');
    const published = cd.videoPublishedAt || sn.publishedAt;
    if (!id || !title || !published) continue;
    if (filter && !filter.test(`${title} ${desc}`)) continue;
    out.push({ external_id: id, original_title: title, original_text: desc || title, source_url: `https://www.youtube.com/watch?v=${id}`, cover_url: (sn.thumbnails && sn.thumbnails.high && sn.thumbnails.high.url) || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, published_at: new Date(published).toISOString(), language: 'en', category_hint: '音乐' });
  }
  return out.slice(0, 10);
}
async function adaptYoutubeRss(src) {
  const channelId = String(src.config.channelId || '');
  if (!channelId) throw new Error('missing channelId');
  const filter = src.config.filter ? new RegExp(src.config.filter, 'i') : null;
  if (YT_KEY && /^UC/.test(channelId)) {
    try { const viaApi = await adaptYoutubeDataApi(channelId, filter); if (viaApi.length) return viaApi; } catch (_e) { /* 退回 RSS */ }
  }
  // 主源：频道 RSS；备用：同一频道的上传列表 RSS（UC… → UU…），仍是 YouTube 官方公开 feed
  const urls = [`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`];
  if (/^UC/.test(channelId)) urls.push(`https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent('UU' + channelId.slice(2))}`);
  const errors = [];
  let text = '';
  for (const url of urls) {
    const kind = url.includes('playlist_id') ? 'uploads' : 'channel';
    try {
      const res = await fetchText(url, 20000, 2);
      if (res.status === 200 && /<entry>/.test(res.text)) { text = res.text; break; }
      errors.push(`${kind} rss http ${res.status}`);
    } catch (err) { errors.push(`${kind} rss ${err.message}`); }
  }
  if (!text) throw new Error(`youtube rss unavailable (${errors.join('; ')})`);
  const out = [];
  for (const m of text.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const b = m[1];
    const id = (b.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
    const title = stripHtml((b.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
    const published = (b.match(/<published>([^<]+)<\/published>/) || [])[1];
    const desc = stripHtml((b.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || '');
    if (!id || !title || !published) continue;
    if (filter && !filter.test(`${title} ${desc}`)) continue;
    out.push({ external_id: id, original_title: title, original_text: desc || title, source_url: `https://www.youtube.com/watch?v=${id}`, cover_url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, published_at: new Date(published).toISOString(), language: 'en', category_hint: '音乐' });
  }
  return out.slice(0, 10);
}

async function adaptBlissooSite(src) {
  const { status, text } = await fetchText(src.config.url || 'https://blissoo.com/');
  if (status !== 200) throw new Error(`blissoo http ${status}`);
  const out = [];
  for (const m of text.matchAll(/href="([^"]*\/news\/view\/\?name=([a-z0-9\-_]+)[^"]*)"[^>]*class="container-card"[\s\S]*?<img src="([^"]+)"[^>]*>[\s\S]*?<strong[^>]*>([\s\S]*?)<\/strong>([\s\S]{0,240}?)<\/article>/gi)) {
    const href = m[1].startsWith('http') ? m[1] : `https://blissoo.com${m[1]}`;
    const title = stripHtml(m[4]);
    const tail = stripHtml(m[5]);
    if (!m[2] || !title) continue;
    const dm = tail.match(/(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+(20\d{2})/i);
    let published = nowIso();
    if (dm) {
      const mon = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'].indexOf(dm[1].toUpperCase());
      published = new Date(Date.UTC(Number(dm[2]), mon, 1, 0, 0, 0)).toISOString();
    }
    out.push({ external_id: m[2], original_title: title, original_text: `${title}${dm ? ` · ${tail}` : ''}`, source_url: href, cover_url: m[3] || null, published_at: published, language: 'ko', category_hint: '官方公告' });
  }
  return out.slice(0, 12);
}

async function adaptWikipediaRevision(src) {
  const lang = src.config.lang || 'en';
  const title = src.config.title || 'Jisoo';
  const api = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=revisions&titles=${encodeURIComponent(title)}&rvlimit=1&rvprop=timestamp%7Cids%7Ccomment%7Cuser&format=json&origin=*`;
  const { status, text } = await fetchText(api);
  if (status !== 200) throw new Error(`wikipedia http ${status}`);
  const page = Object.values(JSON.parse(text)?.query?.pages || {})[0];
  const rev = page?.revisions?.[0];
  if (!rev?.revid) return [];
  const comment = stripHtml(rev.comment || '');
  return [{ external_id: String(rev.revid), original_title: `Wikipedia「${title}」条目更新（${lang.toUpperCase()}）`, original_text: comment || `修订版本 ${rev.revid}`, source_url: `https://${lang}.wikipedia.org/w/index.php?title=${encodeURIComponent(title)}&diff=prev&oldid=${rev.revid}`, cover_url: null, published_at: new Date(rev.timestamp).toISOString(), language: lang === 'ko' ? 'ko' : 'en', category_hint: '公开行程' }];
}

async function adaptGoogleNewsRss(src) {
  const q = encodeURIComponent(src.config.query || 'JISOO when:2d');
  const { status, text } = await fetchText(`https://news.google.com/rss/search?q=${q}&hl=${src.config.hl || 'en-US'}&gl=${src.config.gl || 'US'}&ceid=${src.config.ceid || 'US:en'}`);
  if (status !== 200) throw new Error(`google news rss http ${status}`);
  const filter = src.config.filter ? new RegExp(src.config.filter, 'i') : null;
  const out = [];
  for (const m of text.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const b = m[1];
    const rawTitle = stripHtml((b.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
    const link = stripHtml((b.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '');
    const pub = (b.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1];
    const source = stripHtml((b.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1] || 'Google News');
    if (!rawTitle || !link || !pub) continue;
    if (filter && !filter.test(`${rawTitle} ${source}`)) continue;
    const title = rawTitle.replace(/\s+-\s+[^-]+$/, '').trim() || rawTitle;
    out.push({ external_id: sha(`${normKey(title)}|${source}`, 32), original_title: title, original_text: `${source} 报道：${title}`, source_url: link, cover_url: null, published_at: new Date(pub).toISOString(), language: String(src.config.hl || '').startsWith('ko') ? 'ko' : 'en', category_hint: '公开行程' });
    if (out.length >= 10) break;
  }
  return out;
}

// V1.4 微博内容清洗 / 跨来源去重（与 supabase/functions/collect-news/index.ts 保持一致）
// 粉丝站常把「直邮 / 生日应援 / 大屏 / 信息汇总」等固定推广尾巴贴在正文末尾，先截掉再判断噪音。
const WEIBO_FOOTER_RE = /🪐|🪞|🚌|🌇|🚩|🪻|🚞|🍽️|🗼|🚇|🏙️|🛍️|📢|📣|𝐛𝐥𝐮𝐫\]?\s*信息汇总|信息汇总\s*[:：]?\s*https?:\/\//;
// 饭圈噪音：应援任务 / 大屏解锁 / 打投集资 / 代购团购 / 饭拍饭制 / 版头壁纸 等，命中即不采集
const WEIBO_NOISE_RE = /应援|大屏|解锁任务|任务\s*[0-9０-９①-⑳]|任务汇总|打投|投票|集资|抽奖|中奖|名单公布|代\s*go|代购|直邮|团购|拼车|招新|简章|特典|手幅|灯牌|应援物|饭拍|饭制|直拍|壁纸|表情包|打榜|刷瓜|控评|空瓶|反黑|净化|词条|版头|打卡|咖啡厅|卡车|地铁广告|见评论|评论区|解锁.{0,4}任务|定金|补款|抽签|中签|拼团|冲销量|切瓜|数据一则|播放量|(?:^|[\s（(])cr\.|(?:ins|ig|story|小红书|官推|推特)[^。！？\n]{0,12}更新[^。！？\n]{0,4}智秀相关/i;
function weiboMainText(raw) {
  const s = String(raw || '');
  const m = s.search(WEIBO_FOOTER_RE);
  return (m > 0 ? s.slice(0, m) : s).trim();
}
function isWeiboNoise(text) { return WEIBO_NOISE_RE.test(String(text || '')); }
function extractYoutubeId(text) {
  const m = String(text || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?[^#\s]*v=|shorts\/|live\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}
function bigrams(s) {
  const t = String(s || '').toLowerCase().normalize('NFKC').replace(/#[^#\s]{1,30}#?/g, ' ').replace(/[\s\p{P}\p{S}]+/gu, '');
  const set = new Set();
  for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2));
  return set;
}
function titleSim(a, b) {
  const A = bigrams(a), B = bigrams(b);
  if (A.size < 3 || B.size < 3) return 0;
  let inter = 0;
  A.forEach((g) => { if (B.has(g)) inter += 1; });
  return (2 * inter) / (A.size + B.size);
}
const SIM_THRESHOLD = 0.62;
const SIM_WINDOW_MS = 72 * 3600 * 1000;

// 微博（weibo.com AJAX）：需要环境变量 WEIBO_COOKIE（登录后的 Cookie 字符串）。
// 抓取用户主页时间线 /ajax/statuses/mymblog，仅收集 maxAgeDays 天内的新帖（默认含转帖）。
async function adaptWeiboAjax(src) {
  const uid = String(src.config.uid || '');
  if (!uid) throw new Error('missing uid');
  if (!WEIBO_COOKIE) throw new Error('未配置 WEIBO_COOKIE（微博采集需要登录 Cookie）');
  const maxPages = Math.min(Math.max(Number(src.config.maxPages) || 1, 1), 3);
  const maxAgeDays = Math.max(1, Number(src.config.maxAgeDays) || 2);
  const includeRetweets = src.config.includeRetweets !== false;
  const filter = src.config.filter ? new RegExp(src.config.filter, 'i') : null;
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  const cutoff = Date.now() - maxAgeDays * 86400000;
  const out = [];
  for (let page = 1; page <= maxPages; page++) {
    const api = `https://weibo.com/ajax/statuses/mymblog?uid=${encodeURIComponent(uid)}&page=${page}&feature=0`;
    let status = 0, text = '';
    for (let attempt = 0; attempt <= 1; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      try {
        const res = await fetch(api, { signal: ctrl.signal, headers: { 'User-Agent': ua, Accept: 'application/json', Referer: `https://weibo.com/u/${uid}`, Cookie: WEIBO_COOKIE } });
        status = res.status; text = await res.text(); clearTimeout(timer);
        if (status === 200) break;
        if ((status === 429 || status >= 500) && attempt === 0) { await new Promise((r) => setTimeout(r, 1500)); continue; }
      } catch (err) {
        clearTimeout(timer);
        if (attempt === 0) { await new Promise((r) => setTimeout(r, 1500)); continue; }
        throw err;
      }
    }
    if (status !== 200) {
      const hint = [401, 403, 432].includes(status) ? '（Cookie 可能已失效，请更新 WEIBO_COOKIE）' : '';
      throw new Error(`weibo http ${status}${hint}`);
    }
    let data;
    try { data = JSON.parse(text); } catch (_e) { throw new Error('weibo json parse failed'); }
    if (data?.ok === -100 || /请先登录|登录|passport/i.test(String(data?.msg || ''))) throw new Error('weibo cookie expired（请更新 WEIBO_COOKIE）');
    const list = (data && data.data && data.data.list) || [];
    if (!list.length) break;
    for (const m of list) {
      if (m.retweeted_status && !includeRetweets) continue;
      const post = m.retweeted_status || m;
      const id = String(m.idstr || m.id || '');
      if (!id) continue;
      const created = new Date(String(m.created_at || ''));
      if (isNaN(created.getTime()) || created.getTime() < cutoff) continue;
      const textRaw = weiboMainText(stripHtml(String(post.text_raw || post.text || '')));
      const pics = [];
      const infos = post.pic_infos || {};
      for (const key of Object.keys(infos)) {
        const pi = infos[key];
        const cand = pi && (pi.largest || pi.original || pi.large || pi.mw2000);
        if (cand && cand.url) pics.push(String(cand.url).replace(/^http:/, 'https:').replace(/\/(orj\d+|orj480|mw\d+|thumbnail|bmiddle|largecover)\//, '/large/'));
      }
      if (filter && !filter.test(textRaw)) continue;
      if (isWeiboNoise(textRaw)) continue;
      if (!textRaw && !pics.length) continue;
      const cleanTitle = clip(textRaw.replace(/#[^#\s]{1,30}#?/g, ' ').replace(/\[[^\]]{1,4}\]/g, ' ').replace(/\s+/g, ' ').trim(), 80) || '微博动态';
      out.push({
        external_id: `weibo:${id}`, original_title: cleanTitle, original_text: textRaw || cleanTitle,
        // 微博图片有防盗链（跨站直连会被拦截），前端用纸色标签条兜底，不写 cover_url
        source_url: `https://weibo.com/${uid}/${id}`, cover_url: null,
        published_at: created.toISOString(), language: 'zh', category_hint: '社交媒体'
      });
    }
    if (out.length >= 20) break;
  }
  const seen = new Set(); const uniq = [];
  for (const it of out.sort((a, b) => b.published_at.localeCompare(a.published_at))) {
    if (seen.has(it.external_id)) continue;
    seen.add(it.external_id); uniq.push(it);
  }
  return uniq.slice(0, 20);
}

const ADAPTERS = { youtube_rss: adaptYoutubeRss, blissoo_site: adaptBlissooSite, wikipedia_revision: adaptWikipediaRevision, google_news_rss: adaptGoogleNewsRss, weibo_ajax: adaptWeiboAjax };

// ------------------------------- feed 读写 -------------------------------
function emptyFeed(cfg) {
  return { version: '1.2.1', generatedAt: nowIso(), lastCheckedAt: null, lastPublishedAt: null, lastReviewedAt: null, lastContentAt: null, mode: 'static-feed', autoPublishOfficial: !!cfg.autoPublishOfficial, sources: [], items: [], logs: [] };
}
function loadFeed(cfg) {
  try { return JSON.parse(fs.readFileSync(FEED_FILE, 'utf8')); } catch (_e) { return emptyFeed(cfg); }
}
function saveFeed(feed) {
  fs.mkdirSync(path.dirname(FEED_FILE), { recursive: true });
  fs.writeFileSync(FEED_FILE, JSON.stringify(feed, null, 1), 'utf8');
}

async function collect() {
  const cfg = JSON.parse(fs.readFileSync(SOURCES_FILE, 'utf8'));
  const force = process.argv.includes('--force');
  const feed = loadFeed(cfg);
  feed.autoPublishOfficial = !!cfg.autoPublishOfficial;
  feed.generatedAt = nowIso();
  const now = Date.now();
  let newCount = 0, mergedCount = 0;
  for (const src of cfg.sources) {
    const prev = feed.sources.find((s) => s.id === src.id) || {};
    const meta = { id: src.id, name: src.name, platform: src.platform, account: src.account, sourceType: src.sourceType, enabled: !!src.enabled, autoPublish: !!src.autoPublish, intervalMinutes: src.intervalMinutes, disabledReason: src.disabledReason || null, lastCheckedAt: prev.lastCheckedAt || null, lastSuccessAt: prev.lastSuccessAt || null, lastFailureAt: prev.lastFailureAt || null, failureCount: prev.failureCount || 0, lastContentAt: prev.lastContentAt || null, lastError: prev.lastError || null };
    if (!src.enabled) {
      meta.itemCount = feed.items.filter((i) => i.source_id === src.id).length;
      feed.sources = feed.sources.filter((s) => s.id !== src.id).concat(meta);
      continue;
    }
    const due = force || !prev.lastCheckedAt || now - new Date(prev.lastCheckedAt).getTime() >= Math.max(5, src.intervalMinutes || 30) * 60000;
    if (!due) { meta.itemCount = feed.items.filter((i) => i.source_id === src.id).length; feed.sources = feed.sources.filter((s) => s.id !== src.id).concat(meta); continue; }
    const started = Date.now();
    const log = { source_id: src.id, trigger: 'github_actions', started_at: nowIso(), status: 'success', items_found: 0, items_new: 0, items_merged: 0 };
    try {
      const adapter = ADAPTERS[src.adapter];
      if (!adapter) throw new Error(`adapter ${src.adapter} 未启用（需要配置对应平台的 API 凭据）`);
      const items = await adapter(src);
      log.items_found = items.length;
      for (const it of items) {
        const dedupeKey = sha(normKey(it.original_title), 40);
        if (feed.items.some((x) => x.source_id === src.id && x.external_id === it.external_id)) continue;
        const dup = feed.items.find((x) => x.dedupe_key === dedupeKey || x.source_url === it.source_url);
        const pushRef = (target) => {
          target.references = Array.isArray(target.references) ? target.references : [];
          if (!target.references.some((r) => r.source_url === it.source_url)) target.references.push({ source_platform: src.platform, source_account: src.account, source_url: it.source_url, original_title: it.original_title, published_at: it.published_at });
          log.items_merged += 1; mergedCount += 1;
        };
        if (dup) {
          if (dup.source_id !== src.id) pushRef(dup);
          continue;
        }
        // 跨来源去重：搬运的 YouTube 链接 / 「YouTube 更新」纯搬运 / 标题相似（72 小时内）
        const t0 = Date.parse(it.published_at) || Date.now();
        const recentItems = feed.items.filter((x) => x.publish_status !== 'rejected' && Math.abs((Date.parse(x.published_at) || 0) - t0) <= SIM_WINDOW_MS);
        const ytId = extractYoutubeId(it.original_text) || extractYoutubeId(it.source_url);
        if (ytId && src.platform !== 'youtube') {
          const ytHit = recentItems.find((x) => (x.source_platform === 'youtube' && String(x.external_id) === ytId) || (x.source_url && String(x.source_url).includes(ytId)));
          if (ytHit) { pushRef(ytHit); continue; }
        }
        if (src.platform === 'weibo' && /(youtube|油管|youtu\.be)/i.test(it.original_text) && /(更新|上传|公开|视频)/i.test(it.original_text)) {
          const near = recentItems.find((x) => x.source_platform === 'youtube' && Math.abs((Date.parse(x.published_at) || 0) - t0) <= 6 * 3600 * 1000);
          if (near) { pushRef(near); continue; }
        }
        let simHit = null, simScore = 0;
        for (const r of recentItems) {
          const sc = Math.max(titleSim(it.original_title, r.original_title || ''), r.title_zh ? titleSim(it.original_title, r.title_zh) : 0);
          if (sc > simScore) { simScore = sc; simHit = r; }
        }
        if (simHit && simScore >= SIM_THRESHOLD) {
          if (simHit.source_id !== src.id) pushRef(simHit);
          continue;
        }
        const autoPublish = !!cfg.autoPublishOfficial && src.autoPublish === true && src.sourceType === 'official';
        const verification = src.sourceType === 'official' ? 'official' : (src.sourceType === 'reference' ? 'verified' : (src.sourceType === 'media' ? 'reported' : 'unverified'));
        feed.items.push({
          id: 'lv-' + sha(`${src.id}|${it.external_id}`, 16), source_id: src.id, source_platform: src.platform, source_account: src.account,
          external_id: it.external_id, original_title: it.original_title, title_zh: it.original_title, original_text: it.original_text,
          summary_zh: clip(it.original_text || it.original_title, 140), source_url: it.source_url, cover_url: it.cover_url || null,
          category: classify(it, src.platform), tags: [], published_at: it.published_at, event_at: it.event_at || null, fetched_at: nowIso(),
          language: it.language || 'en', verification_status: verification, publish_status: autoPublish ? 'published' : 'pending',
          is_featured: false, dedupe_key: dedupeKey, translation_status: 'fallback', references: []
        });
        log.items_new += 1; newCount += 1;
      }
      meta.lastCheckedAt = nowIso(); meta.lastSuccessAt = nowIso(); meta.lastError = null; meta.failureCount = 0;
      const newest = items.reduce((m, x) => (!m || x.published_at > m ? x.published_at : m), null);
      if (log.items_new > 0 && newest) meta.lastContentAt = newest;
      else if (prev.lastContentAt) meta.lastContentAt = prev.lastContentAt;
    } catch (err) {
      log.status = 'error';
      meta.failureCount = (meta.failureCount || 0) + 1;
      meta.lastFailureAt = nowIso();
      log.failure_count = meta.failureCount;
      const reason = clip(err.message, 260);
      log.message = meta.failureCount > 1 ? `${reason}（连续失败 ${meta.failureCount} 次）` : reason;
      meta.lastCheckedAt = nowIso(); meta.lastError = log.message;
    }
    log.finished_at = nowIso(); log.duration_ms = Date.now() - started;
    feed.logs = [log, ...(feed.logs || [])].slice(0, 80);
    meta.itemCount = feed.items.filter((i) => i.source_id === src.id).length;
    feed.sources = feed.sources.filter((s) => s.id !== src.id).concat(meta);
    console.log(`[collect] ${src.id}: ${log.status} found=${log.items_found} new=${log.items_new} merged=${log.items_merged}${log.message ? ' err=' + log.message : ''}`);
  }
  const checked = feed.sources.map((s) => s.lastCheckedAt).filter(Boolean).sort();
  feed.lastCheckedAt = checked.length ? checked[checked.length - 1] : null;
  const published = feed.items.filter((i) => i.publish_status === 'published');
  const latest = published.map((i) => i.published_at).filter(Boolean).sort();
  feed.lastPublishedAt = latest.length ? latest[latest.length - 1] : null;
  feed.lastContentAt = feed.lastPublishedAt;
  const reviewed = published.map((i) => i.reviewed_at).filter(Boolean).sort();
  feed.lastReviewedAt = reviewed.length ? reviewed[reviewed.length - 1] : (feed.lastReviewedAt || null);
  saveFeed(feed);
  console.log(`[collect] done. items=${feed.items.length} published=${published.length} new=${newCount} merged=${mergedCount}`);
}

// ------------------------------- 审核 CLI（静态模式） -------------------------------
function findItem(feed, key) {
  return feed.items.find((i) => i.id === key || i.external_id === key || i.id === 'lv-' + key);
}
function reviewCli() {
  const cfg = JSON.parse(fs.readFileSync(SOURCES_FILE, 'utf8'));
  const feed = loadFeed(cfg);
  const arg = (flag) => { const i = process.argv.indexOf(flag); return i >= 0 ? process.argv[i + 1] : null; };
  if (process.argv.includes('--list')) {
    feed.items.slice().sort((a, b) => (b.published_at || '').localeCompare(a.published_at || '')).forEach((i) => console.log(`${i.publish_status.padEnd(9)} | ${i.category} | ${(i.published_at || '').slice(0, 10)} | ${i.id} | ${i.source_id} | ${clip(i.title_zh || i.original_title, 46)}`));
    console.log(`total=${feed.items.length} published=${feed.items.filter((i) => i.publish_status === 'published').length} pending=${feed.items.filter((i) => i.publish_status === 'pending').length}`);
    return;
  }
  const act = ['--approve', '--reject', '--archive', '--feature', '--unfeature'].find((f) => process.argv.includes(f));
  if (!act) return;
  const item = findItem(feed, arg(act));
  if (!item) { console.error('item not found:', arg(act)); process.exitCode = 1; return; }
  if (act === '--approve') item.publish_status = 'published';
  if (act === '--reject') item.publish_status = 'rejected';
  if (act === '--archive') item.publish_status = 'archived';
  if (act === '--feature') { item.is_featured = true; if (item.publish_status !== 'published') item.publish_status = 'published'; }
  if (act === '--unfeature') item.is_featured = false;
  if (act === '--approve' || act === '--feature') {
    const t = arg('--title'); const s = arg('--summary'); const c = arg('--category');
    if (t) item.title_zh = t; if (s) item.summary_zh = s; if (c && CATEGORIES.includes(c)) item.category = c;
    if (t || s) item.translation_status = 'manual';
  }
  item.reviewed_at = nowIso();
  item.updated_at = nowIso();
  const pubTimes = feed.items.filter((i) => i.publish_status === 'published').map((i) => i.published_at).filter(Boolean).sort();
  feed.lastPublishedAt = pubTimes.length ? pubTimes[pubTimes.length - 1] : null;
  feed.lastContentAt = feed.lastPublishedAt;
  feed.lastReviewedAt = nowIso();
  feed.generatedAt = nowIso();
  saveFeed(feed);
  console.log(`[review] ${item.id} -> ${item.publish_status}${item.is_featured ? ' (featured)' : ''}`);
}

const isReview = process.argv.includes('--list') || ['--approve', '--reject', '--archive', '--feature', '--unfeature'].some((f) => process.argv.includes(f));
if (isReview) reviewCli();
else collect().catch((e) => { console.error('[collect] fatal', e.message); process.exitCode = 1; });
