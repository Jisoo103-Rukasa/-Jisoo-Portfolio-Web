// ============================================================================
// JISOO ARCHIVE V1.2 · collect-news —— Supabase Edge Function（Deno）
// 职责：按信息源适配器抓取公开动态 → 去重 / 合并多来源 → 翻译摘要 → 入库（默认待审核）
// 调用方式：
//   · Supabase Cron（pg_net）每 15 分钟：POST { "mode": "due" }，请求头 x-cron-secret
//   · 管理后台手动触发：POST { "mode": "force", "sourceIds": ["yt_jisoo"] }，请求头 Authorization: Bearer <管理员 JWT>
// 环境变量（Supabase → Edge Functions → Secrets）：
//   NEWS_CRON_SECRET        必填：定时任务调用密钥（同时写入 Vault 供 pg_cron 使用）
//   AUTO_PUBLISH_OFFICIAL   可选：'true' 时才允许官方白名单账号自动发布；第一版保持未设置 / false
//   LLM_API_KEY / LLM_BASE_URL / LLM_MODEL  可选：OpenAI 兼容接口，用于中文标题与摘要；未配置时使用原文回退
//   WEIBO_COOKIE            可选：微博登录 Cookie（weibo.com 用户时间线采集；未配置或失效时微博来源报错，其它来源不受影响）
// SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 由 Supabase 自动注入，无需配置。
// ============================================================================

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const CATEGORIES = ['官方公告', '社交媒体', '音乐', '影视', '时尚', '舞台', '综艺', '荣誉', '公开行程'];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...CORS } });
}

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const CRON_SECRET = Deno.env.get('NEWS_CRON_SECRET') || '';
const AUTO_PUBLISH = (Deno.env.get('AUTO_PUBLISH_OFFICIAL') || '').toLowerCase() === 'true';
const LLM_KEY = Deno.env.get('LLM_API_KEY') || '';
const LLM_BASE = (Deno.env.get('LLM_BASE_URL') || 'https://api.openai.com/v1').replace(/\/+$/, '');
const LLM_MODEL = Deno.env.get('LLM_MODEL') || 'gpt-4o-mini';
const YT_KEY = Deno.env.get('YOUTUBE_API_KEY') || '';
const WEIBO_COOKIE = Deno.env.get('WEIBO_COOKIE') || '';

const rest = (path: string) => `${SUPABASE_URL}/rest/v1/${path}`;
const svcHeaders = (extra: Record<string, string> = {}) => ({
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  'Content-Type': 'application/json',
  ...extra
});

async function restGet(path: string) {
  const r = await fetch(rest(path), { headers: svcHeaders() });
  if (!r.ok) throw new Error(`GET ${path} -> ${r.status} ${(await r.text()).slice(0, 160)}`);
  return r.json();
}
async function restPost(path: string, body: unknown, prefer = 'return=representation') {
  const r = await fetch(rest(path), { method: 'POST', headers: svcHeaders({ Prefer: prefer }), body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`POST ${path} -> ${r.status} ${(await r.text()).slice(0, 160)}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
async function restPatch(path: string, body: unknown) {
  const r = await fetch(rest(path), { method: 'PATCH', headers: svcHeaders({ Prefer: 'return=minimal' }), body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`PATCH ${path} -> ${r.status} ${(await r.text()).slice(0, 160)}`);
}

// 带指数退避的文本抓取：429 / 408 / 5xx 与网络错误自动重试
// 退避序列约 600ms → 1500ms → 3600ms；服务端返回 Retry-After 时取较大值（上限 8 秒）
async function httpText(url: string, timeoutMs = 15000, retries = 2): Promise<{ status: number; text: string; attempts: number }> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'JISOO-Archive-NewsBot/1.3 (+https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web/)', Accept: '*/*' }
      });
      const text = await res.text();
      clearTimeout(timer);
      const retryable = res.status === 429 || res.status === 408 || res.status >= 500;
      if (retryable && attempt < retries) {
        const ra = Number(res.headers.get('retry-after') || 0);
        const wait = Math.min(8000, Math.max(600 * Math.pow(2.4, attempt), Number.isFinite(ra) && ra > 0 ? ra * 1000 : 0));
        await new Promise((r) => setTimeout(r, wait));
        continue;
      }
      return { status: res.status, text, attempts: attempt + 1 };
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 600 * Math.pow(2.4, attempt)));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('fetch failed');
}

// ---------------------------------------------------------------------------
// 文本工具
// ---------------------------------------------------------------------------
function stripHtml(s: string) {
  return String(s || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ').trim();
}
async function sha256Hex(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
function normKey(s: string) {
  return String(s || '').toLowerCase().normalize('NFKC').replace(/[\s\p{P}\p{S}]+/gu, '');
}
function clip(s: string, n: number) {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}
function classify(item: { title: string; text: string; hint?: string; platform: string }) {
  const t = `${item.title} ${item.text}`;
  // 英文关键词统一加词边界，避免 "host" 里的 "ost"、"window" 里的 "win" 这类误判
  if (/\b(tour|concert|fan ?meeting|meet ?& ?greet|meet and greet|event|party|birthday)\b|见面会|演唱会|巡演|活动|生日|见面/i.test(t) && !/music show|\bmv\b|album|single|behind/i.test(t)) return '公开行程';
  if (/\b(stage|performance|performs?|fancam|music show|red carpet|mc|host|hosting)\b|무대|직캠|特别舞台|舞台|红毯|主持/i.test(t) && !/\b(album|single|comeback)\b|预售/i.test(t)) return '舞台';
  if (/\b(variety|entertainment show)\b|综艺|예능/i.test(t)) return '综艺';
  if (/\b(album|single|mv|music|song|track|ost|release|comeback|billboard|chart|teaser|debut)\b|专辑|单曲|新歌|发行|预售|음원|컴백|앨범/i.test(t)) return '音乐';
  if (/\b(drama|film|movie|series|netflix|acting|actor|actress)\b|剧|电影|开播|上映|收视|演技|드라마|영화/i.test(t)) return '影视';
  if (/\b(dior|cartier|vogue|elle|bazaar|w korea|magazine|cover|brand|ambassador|fashion|dress|gown|outfit|styling|met gala|campaign|jewelry)\b|时装|杂志|封面|代言|品牌|画报|礼服|造型|드레스|패션|화보|주얼리|스타일링/i.test(t)) return '时尚';
  if (/\b(award|prize|wins?|winning|honor)\b|奖|颁奖|荣誉|대상|수상/i.test(t)) return '荣誉';
  if (item.platform === 'instagram' || item.platform === 'x') return '社交媒体';
  if (item.hint && CATEGORIES.includes(item.hint)) return item.hint;
  return '公开行程';
}

// ---------------------------------------------------------------------------
// 适配器：每个平台一个独立函数，返回统一结构
// ---------------------------------------------------------------------------
type RawItem = {
  external_id: string; original_title: string; original_text: string; source_url: string;
  cover_url?: string | null; published_at: string; language: string; event_at?: string | null;
  category_hint?: string;
};

// 官方 YouTube Data API v3（可选，优先于 RSS）：需要环境变量 YOUTUBE_API_KEY。
// 只调用 playlistItems.list（part=snippet,contentDetails），每次 1 个配额单位；
// 上传列表 ID = 频道 ID 的 UC 前缀换成 UU。免费配额 10,000 单位/天，足够每 15 分钟轮询多个频道。
async function adaptYoutubeDataApi(channelId: string, filter: RegExp | null): Promise<RawItem[]> {
  const uploads = 'UU' + channelId.slice(2);
  const api = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=15&playlistId=${encodeURIComponent(uploads)}&key=${encodeURIComponent(YT_KEY)}`;
  const res = await httpText(api, 15000, 1);
  if (res.status !== 200) throw new Error(`youtube data api http ${res.status}: ${clip(res.text, 140)}`);
  const data = JSON.parse(res.text);
  const out: RawItem[] = [];
  for (const it of (data.items || [])) {
    const sn = it.snippet || {};
    const cd = it.contentDetails || {};
    const id = cd.videoId || sn.resourceId?.videoId;
    const title = stripHtml(sn.title || '');
    const desc = stripHtml(sn.description || '');
    const published = cd.videoPublishedAt || sn.publishedAt;
    if (!id || !title || !published) continue;
    if (filter && !filter.test(`${title} ${desc}`)) continue;
    out.push({
      external_id: id, original_title: title, original_text: desc || title,
      source_url: `https://www.youtube.com/watch?v=${id}`,
      cover_url: sn.thumbnails?.high?.url || sn.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      published_at: new Date(published).toISOString(), language: 'en', category_hint: '音乐'
    });
  }
  return out.slice(0, 10);
}

async function adaptYoutubeRss(src: any): Promise<RawItem[]> {
  const channelId = String(src.config?.channelId || '');
  if (!channelId) throw new Error('missing channelId');
  const filter = src.config?.filter ? new RegExp(String(src.config.filter), 'i') : null;
  // 配置了 YOUTUBE_API_KEY 时优先走官方 Data API；失败再退回 RSS
  if (YT_KEY && /^UC/.test(channelId)) {
    try {
      const viaApi = await adaptYoutubeDataApi(channelId, filter);
      if (viaApi.length) return viaApi;
    } catch (_err) { /* 继续尝试 RSS */ }
  }
  // 主源：频道 RSS；备用：同一频道的「上传列表」RSS（UC… → UU…），仍属 YouTube 官方公开 feed。
  // 频道 RSS 偶发 503 时自动切换，并各自带指数退避重试。
  const urls = [`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`];
  if (/^UC/.test(channelId)) urls.push(`https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent('UU' + channelId.slice(2))}`);
  const errors: string[] = [];
  let text = '';
  for (const url of urls) {
    const kind = url.includes('playlist_id') ? 'uploads' : 'channel';
    try {
      const res = await httpText(url, 15000, 2);
      if (res.status === 200 && /<entry>/.test(res.text)) { text = res.text; break; }
      errors.push(`${kind} rss http ${res.status} after ${res.attempts} tries`);
    } catch (err) {
      errors.push(`${kind} rss ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  if (!text) throw new Error(`youtube rss unavailable (${errors.join('; ')})`);
  const out: RawItem[] = [];
  for (const m of text.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const b = m[1];
    const id = (b.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
    const title = stripHtml((b.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
    const published = (b.match(/<published>([^<]+)<\/published>/) || [])[1];
    const desc = stripHtml((b.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || '');
    if (!id || !title || !published) continue;
    if (filter && !filter.test(`${title} ${desc}`)) continue;
    out.push({
      external_id: id, original_title: title, original_text: desc || title,
      source_url: `https://www.youtube.com/watch?v=${id}`, cover_url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      published_at: new Date(published).toISOString(), language: 'en', category_hint: '音乐'
    });
  }
  return out.slice(0, 10);
}

async function adaptBlissooSite(src: any): Promise<RawItem[]> {
  const url = String(src.config?.url || 'https://blissoo.com/');
  const { status, text } = await httpText(url);
  if (status !== 200) throw new Error(`blissoo http ${status}`);
  const out: RawItem[] = [];
  for (const m of text.matchAll(/href="([^"]*\/news\/view\/\?name=([a-z0-9\-_]+)[^"]*)"[^>]*class="container-card"[\s\S]*?<img src="([^"]+)"[^>]*>[\s\S]*?<strong[^>]*>([\s\S]*?)<\/strong>([\s\S]{0,240}?)<\/article>/gi)) {
    const slug = m[2];
    const href = m[1].startsWith('http') ? m[1] : `https://blissoo.com${m[1]}`;
    const img = m[3];
    const title = stripHtml(m[4]);
    const tail = stripHtml(m[5]);
    if (!slug || !title) continue;
    const dm = tail.match(/(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+(20\d{2})/i);
    let published = new Date().toISOString();
    if (dm) {
      const mon = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'].indexOf(dm[1].toUpperCase());
      published = new Date(Date.UTC(Number(dm[2]), mon, 1, 0, 0, 0)).toISOString();
    }
    out.push({
      external_id: slug, original_title: title, original_text: `${title}${dm ? ` · ${tail}` : ''}`,
      source_url: href, cover_url: img || null, published_at: published, language: 'ko', category_hint: '官方公告'
    });
  }
  return out.slice(0, 12);
}

async function adaptWikipediaRevision(src: any): Promise<RawItem[]> {
  const lang = String(src.config?.lang || 'en');
  const title = String(src.config?.title || 'Jisoo');
  const api = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=revisions&titles=${encodeURIComponent(title)}&rvlimit=1&rvprop=timestamp%7Cids%7Ccomment%7Cuser&format=json&origin=*`;
  const { status, text } = await httpText(api);
  if (status !== 200) throw new Error(`wikipedia http ${status}`);
  const data = JSON.parse(text);
  const pages = data?.query?.pages || {};
  const page: any = Object.values(pages)[0];
  const rev = page?.revisions?.[0];
  if (!rev?.revid) return [];
  const comment = stripHtml(rev.comment || '');
  return [{
    external_id: String(rev.revid),
    original_title: `Wikipedia「${title}」条目更新（${lang.toUpperCase()}）`,
    original_text: comment || `修订版本 ${rev.revid}`,
    source_url: `https://${lang}.wikipedia.org/w/index.php?title=${encodeURIComponent(title)}&diff=prev&oldid=${rev.revid}`,
    cover_url: null, published_at: new Date(rev.timestamp).toISOString(), language: lang === 'ko' ? 'ko' : (lang === 'ja' ? 'ja' : 'en'), category_hint: '公开行程'
  }];
}

async function adaptGoogleNewsRss(src: any): Promise<RawItem[]> {
  const q = encodeURIComponent(String(src.config?.query || 'JISOO when:2d'));
  const hl = src.config?.hl || 'en-US';
  const gl = src.config?.gl || 'US';
  const ceid = src.config?.ceid || 'US:en';
  const { status, text } = await httpText(`https://news.google.com/rss/search?q=${q}&hl=${hl}&gl=${gl}&ceid=${ceid}`);
  if (status !== 200) throw new Error(`google news rss http ${status}`);
  const filter = src.config?.filter ? new RegExp(String(src.config.filter), 'i') : null;
  const out: RawItem[] = [];
  for (const m of text.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const b = m[1];
    const rawTitle = stripHtml((b.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
    const link = stripHtml((b.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '');
    const pub = (b.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1];
    const source = stripHtml((b.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1] || 'Google News');
    if (!rawTitle || !link || !pub) continue;
    if (filter && !filter.test(`${rawTitle} ${source}`)) continue;
    const title = rawTitle.replace(/\s+-\s+[^-]+$/, '').trim() || rawTitle;
    const ext = (await sha256Hex(`${normKey(title)}|${source}`)).slice(0, 32);
    out.push({
      external_id: ext, original_title: title, original_text: `${source} 报道：${title}`,
      source_url: link, cover_url: null, published_at: new Date(pub).toISOString(),
      language: hl.startsWith('ko') ? 'ko' : (hl.startsWith('ja') ? 'ja' : 'en'), category_hint: '公开行程'
    });
    if (out.length >= 10) break;
  }
  return out;
}

// 微博（weibo.com AJAX）：需要环境变量 WEIBO_COOKIE（登录后的 Cookie 字符串）。
// 抓取用户主页时间线（/ajax/statuses/mymblog），仅收集 maxAgeDays 天内的新帖，默认包含转帖（可在 config.includeRetweets=false 关闭）。
async function adaptWeiboAjax(src: any): Promise<RawItem[]> {
  const uid = String(src.config?.uid || '');
  if (!uid) throw new Error('missing uid');
  if (!WEIBO_COOKIE) throw new Error('未配置 WEIBO_COOKIE（微博采集需要登录 Cookie，失效或缺失时此来源会保持失败状态，不影响其它来源）');
  const maxPages = Math.min(Math.max(Number(src.config?.maxPages) || 1, 1), 3);
  const maxAgeDays = Math.max(1, Number(src.config?.maxAgeDays) || 2);
  const includeRetweets = src.config?.includeRetweets !== false;
  const filter = src.config?.filter ? new RegExp(String(src.config.filter), 'i') : null;
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  const cutoff = Date.now() - maxAgeDays * 86400000;
  const out: RawItem[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const api = `https://weibo.com/ajax/statuses/mymblog?uid=${encodeURIComponent(uid)}&page=${page}&feature=0`;
    let status = 0;
    let text = '';
    for (let attempt = 0; attempt <= 1; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      try {
        const res = await fetch(api, {
          signal: ctrl.signal,
          headers: { 'User-Agent': ua, Accept: 'application/json', Referer: `https://weibo.com/u/${uid}`, Cookie: WEIBO_COOKIE }
        });
        status = res.status;
        text = await res.text();
        clearTimeout(timer);
        if (status === 200) break;
        if ((status === 429 || status >= 500) && attempt === 0) { await new Promise((r) => setTimeout(r, 1500)); continue; }
      } catch (err) {
        clearTimeout(timer);
        if (attempt === 0) { await new Promise((r) => setTimeout(r, 1500)); continue; }
        throw err;
      }
    }
    if (status !== 200) {
      const hint = (status === 403 || status === 432 || status === 401) ? '（Cookie 可能已失效，请更新 WEIBO_COOKIE）' : '';
      throw new Error(`weibo http ${status}${hint}`);
    }
    let data: any;
    try { data = JSON.parse(text); } catch (_err) { throw new Error('weibo json parse failed'); }
    if (data?.ok === -100 || /请先登录|登录|passport/i.test(String(data?.msg || ''))) throw new Error('weibo cookie expired（请更新 WEIBO_COOKIE）');
    const list: any[] = data?.data?.list || [];
    if (!list.length) break;
    for (const m of list) {
      if (m.retweeted_status && !includeRetweets) continue;
      const post = m.retweeted_status || m;
      const id = String(m.idstr || m.id || '');
      if (!id) continue;
      const created = new Date(String(m.created_at || ''));
      if (isNaN(created.getTime()) || created.getTime() < cutoff) continue;
      const textRaw = stripHtml(String(post.text_raw || post.text || ''));
      const pics: string[] = [];
      const infos = post.pic_infos || {};
      for (const key of Object.keys(infos)) {
        const pi = infos[key];
        const cand = pi?.largest || pi?.original || pi?.large || pi?.mw2000;
        if (cand?.url) pics.push(String(cand.url).replace(/^http:/, 'https:').replace(/\/(orj\d+|orj480|mw\d+|thumbnail|bmiddle|largecover)\//, '/large/'));
      }
      if (filter && !filter.test(textRaw)) continue;
      if (!textRaw && !pics.length) continue;
      const cleanTitle = clip(textRaw.replace(/#[^#\s]{1,30}#?/g, ' ').replace(/\s+/g, ' ').trim(), 80) || '微博动态';
      const pageInfo = post.page_info || {};
      const videoPic = pageInfo?.page_pic ? String(pageInfo.page_pic).replace(/^http:/, 'https:') : '';
      out.push({
        external_id: `weibo:${id}`,
        original_title: cleanTitle,
        original_text: textRaw || cleanTitle,
        source_url: `https://weibo.com/${uid}/${id}`,
        cover_url: pics[0] || videoPic || null,
        published_at: created.toISOString(),
        language: 'zh',
        category_hint: '社交媒体'
      });
    }
    if (out.length >= 20) break;
  }
  const seen = new Set<string>();
  const uniq: RawItem[] = [];
  for (const it of out.sort((a, b) => b.published_at.localeCompare(a.published_at))) {
    if (seen.has(it.external_id)) continue;
    seen.add(it.external_id);
    uniq.push(it);
  }
  return uniq.slice(0, 20);
}

const ADAPTERS: Record<string, (src: any) => Promise<RawItem[]>> = {
  youtube_rss: adaptYoutubeRss,
  blissoo_site: adaptBlissooSite,
  wikipedia_revision: adaptWikipediaRevision,
  google_news_rss: adaptGoogleNewsRss,
  weibo_ajax: adaptWeiboAjax
};

// ---------------------------------------------------------------------------
// 翻译 / 摘要（仅在配置了 LLM_API_KEY 时调用；提示词严格限定「只翻译和摘要，不补充事实」）
// ---------------------------------------------------------------------------
async function translateItem(item: RawItem, hint: string, allowLLM = true): Promise<{ title_zh: string; summary_zh: string; category: string; tags: string[]; status: 'ai' | 'fallback'; model: string | null }> {
  const fallback = {
    title_zh: item.original_title,
    summary_zh: clip(item.original_text || item.original_title, 140),
    category: classify({ title: item.original_title, text: item.original_text, hint: item.category_hint || hint, platform: '' }),
    tags: [],
    status: 'fallback' as const,
    model: null
  };
  if (!LLM_KEY || !allowLLM) return fallback;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    const prompt = [
      '你是韩娱资讯编辑。请只根据给出的原文完成以下任务，不得补充原文没有的事实、数字、日期或引语。',
      '1) 将标题翻译成自然准确的简体中文（若原文已是中文则保留）；',
      '2) 写一段 50–150 字的中文摘要，只概括原文信息；',
      `3) 从这些分类中选一个：${CATEGORIES.join('、')}；`,
      '4) 给出 2–5 个中文关键词标签。',
      '只输出 JSON：{"title_zh":"","summary_zh":"","category":"","tags":[""]}',
      `标题：${item.original_title}`,
      `正文：${clip(item.original_text, 1200)}`
    ].join('\n');
    const res = await fetch(`${LLM_BASE}/chat/completions`, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${LLM_KEY}` },
      body: JSON.stringify({ model: LLM_MODEL, temperature: 0.2, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] })
    });
    clearTimeout(timer);
    if (!res.ok) return fallback;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);
    const titleZh = stripHtml(parsed.title_zh || '') || fallback.title_zh;
    const summaryZh = stripHtml(parsed.summary_zh || '') || fallback.summary_zh;
    const category = CATEGORIES.includes(parsed.category) ? parsed.category : fallback.category;
    const tags = Array.isArray(parsed.tags) ? parsed.tags.map((t: unknown) => stripHtml(String(t))).filter(Boolean).slice(0, 5) : [];
    return { title_zh: titleZh, summary_zh: clip(summaryZh, 180), category, tags, status: 'ai', model: LLM_MODEL };
  } catch (_err) {
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// 单个来源采集（失败不影响其它来源）
// ---------------------------------------------------------------------------
// V1.2.1 新增列（failure_count / last_failure_at）在迁移执行前可能还不存在：
// 带新字段的 PATCH 失败时退回旧字段，避免把来源状态误标为失败。
async function patchSourceStatus(id: string, fields: Record<string, unknown>, fallbackFields?: Record<string, unknown>) {
  try {
    await restPatch(`news_sources?id=eq.${encodeURIComponent(id)}`, fields);
  } catch (err) {
    if (!fallbackFields) throw err;
    await restPatch(`news_sources?id=eq.${encodeURIComponent(id)}`, fallbackFields);
  }
}

async function collectSource(src: any, runId: string, trigger: string) {
  const started = Date.now();
  const startedAt = new Date().toISOString();
  const log: Record<string, unknown> = { run_id: runId, trigger, source_id: src.id, started_at: startedAt, status: 'success', items_found: 0, items_new: 0, items_merged: 0 };
  try {
    const adapter = ADAPTERS[src.adapter];
    if (!adapter) throw new Error(`adapter ${src.adapter} 未启用（需要配置对应平台的 API 凭据）`);
    const items = await adapter(src);
    log.items_found = items.length;
    let newestAt: string | null = null;
    let cursor: string | null = null;
    // 每次运行每个来源最多调用 8 次 LLM，避免首次全量入库时超出 Edge Function 执行时限；
    // 超出预算的条目回退原文并保持「待审核」，审核时手动改写中文标题与摘要即可。
    let llmBudget = 8;
    for (const item of items) {
      const dedupeKey = await sha256Hex(normKey(item.original_title));
      // 1) 同来源同外部 ID 已存在 → 跳过（幂等）
      const same = await restGet(`news?select=id&source_id=eq.${encodeURIComponent(src.id)}&external_id=eq.${encodeURIComponent(item.external_id)}&limit=1`);
      if (Array.isArray(same) && same.length) continue;
      // 2) 同一事件已被其它来源报道 → 只追加来源引用
      const dup = await restGet(`news?select=id,source_id&or=(dedupe_key.eq.${dedupeKey},source_url.eq.${encodeURIComponent(item.source_url)})&limit=1`);
      if (Array.isArray(dup) && dup.length && dup[0].source_id !== src.id) {
        await restPost('news_references', { news_id: dup[0].id, source_platform: src.platform, source_account: src.account, source_url: item.source_url, original_title: item.original_title, published_at: item.published_at }, 'resolution=ignore-duplicates,return=minimal');
        log.items_merged = Number(log.items_merged) + 1;
        continue;
      }
      if (Array.isArray(dup) && dup.length) continue;
      // 3) 新条目：翻译 / 分类 / 入库（默认待审核）
      const tr = await translateItem(item, src.category_hint || '公开行程', llmBudget > 0);
      if (src.platform === 'weibo') tr.category = '社交媒体';
      if (tr.status === 'ai') llmBudget -= 1;
      const autoPublish = AUTO_PUBLISH && src.auto_publish === true && src.source_type === 'official';
      const verification = src.source_type === 'official' ? 'official' : (src.source_type === 'reference' ? 'verified' : (src.source_type === 'media' ? 'reported' : 'unverified'));
      const row = {
        source_id: src.id, source_platform: src.platform, source_account: src.account, external_id: item.external_id,
        original_title: item.original_title, title_zh: tr.title_zh, original_text: item.original_text, summary_zh: tr.summary_zh,
        source_url: item.source_url, cover_url: item.cover_url || null, category: tr.category, tags: tr.tags,
        published_at: item.published_at, event_at: item.event_at || null, language: item.language || 'en',
        verification_status: verification, publish_status: autoPublish ? 'published' : 'pending',
        is_featured: false, dedupe_key: dedupeKey, translation_status: tr.status, ai_model: tr.model
      };
      const inserted = await restPost('news?on_conflict=source_id,external_id', row, 'resolution=ignore-duplicates,return=representation');
      if (Array.isArray(inserted) && inserted.length) {
        log.items_new = Number(log.items_new) + 1;
        if (!newestAt || item.published_at > newestAt) newestAt = item.published_at;
        cursor = item.external_id;
      }
    }
    const nowIso = new Date().toISOString();
    await patchSourceStatus(src.id, {
      last_checked_at: nowIso, last_success_at: nowIso, last_error: null, failure_count: 0,
      ...(newestAt ? { last_content_at: newestAt } : {}), ...(cursor ? { last_cursor: cursor } : {})
    }, {
      last_checked_at: nowIso, last_success_at: nowIso, last_error: null,
      ...(newestAt ? { last_content_at: newestAt } : {}), ...(cursor ? { last_cursor: cursor } : {})
    });
  } catch (err) {
    log.status = 'error';
    const nowIso = new Date().toISOString();
    const failures = Number(src.failure_count || 0) + 1;
    const reason = clip(err instanceof Error ? err.message : String(err), 260);
    // 注意：fetch_logs 没有 failure_count 列，失败次数只写进 message，避免日志行插入失败而丢失记录
    log.message = failures > 1 ? `${reason}（连续失败 ${failures} 次）` : reason;
    try {
      await patchSourceStatus(src.id, { last_checked_at: nowIso, last_error: String(log.message), failure_count: failures, last_failure_at: nowIso }, { last_checked_at: nowIso, last_error: String(log.message) });
    } catch (_e) { /* ignore */ }
  }
  log.finished_at = new Date().toISOString();
  log.duration_ms = Date.now() - started;
  try { await restPost('fetch_logs', log, 'return=minimal'); } catch (_e) { /* ignore */ }
  return log;
}

// ---------------------------------------------------------------------------
// AI 补译：历史「待审核 + fallback」条目 → 用当前 LLM 重新翻译中文标题 / 摘要 / 分类 / 标签
// 只更新仍为 pending 的条目，不改变发布状态、不写 reviewed_at；未配置 LLM_API_KEY 时返回明确错误
// ---------------------------------------------------------------------------
async function translatePending(limit: number, trigger: string) {
  const started = Date.now();
  if (!LLM_KEY) return { ok: false, error: 'llm_not_configured', message: '未配置 LLM_API_KEY，无法进行 AI 补译' };
  const log: Record<string, unknown> = { trigger, source_id: null, started_at: new Date().toISOString(), status: 'success', items_found: 0, items_new: 0, items_merged: 0 };
  const n = Math.min(Math.max(Math.round(limit) || 10, 1), 25);
  let rows: any[] = [];
  try {
    rows = await restGet(`news?select=id,original_title,original_text,category,language&publish_status=eq.pending&translation_status=eq.fallback&order=published_at.desc&limit=${n}`);
  } catch (err) {
    return { ok: false, error: 'query_failed', message: clip(err instanceof Error ? err.message : String(err), 200) };
  }
  const results: unknown[] = [];
  let translated = 0, failed = 0;
  for (const row of rows) {
    const item: RawItem = {
      external_id: String(row.id), original_title: String(row.original_title || ''),
      original_text: String(row.original_text || row.original_title || ''), source_url: '',
      published_at: new Date().toISOString(), language: row.language || 'en', category_hint: row.category || '公开行程'
    };
    const tr = await translateItem(item, row.category || '公开行程', true);
    if (tr.status !== 'ai') { failed += 1; results.push({ id: row.id, status: 'fallback' }); continue; }
    try {
      await restPatch(`news?id=eq.${encodeURIComponent(row.id)}`, {
        title_zh: tr.title_zh, summary_zh: tr.summary_zh, category: tr.category, tags: tr.tags,
        translation_status: 'ai', ai_model: tr.model
      });
      translated += 1;
      results.push({ id: row.id, status: 'ai', title_zh: tr.title_zh, category: tr.category });
    } catch (err) {
      failed += 1;
      results.push({ id: row.id, status: 'error', message: clip(err instanceof Error ? err.message : String(err), 120) });
    }
  }
  log.items_found = rows.length;
  log.items_new = translated;
  log.status = rows.length > 0 && translated === 0 ? 'error' : 'success';
  log.message = clip(`translate pending: translated=${translated} failed=${failed} model=${LLM_MODEL}`, 200);
  log.finished_at = new Date().toISOString();
  log.duration_ms = Date.now() - started;
  try { await restPost('fetch_logs', log, 'return=minimal'); } catch (_e) { /* ignore */ }
  return { ok: true, mode: 'translate', checked: rows.length, translated, failed, model: LLM_MODEL, results };
}

async function isAdminRequest(req: Request): Promise<boolean> {
  const auth = req.headers.get('Authorization') || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) return false;
  try {
    const ures = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${token}` } });
    if (!ures.ok) return false;
    const user = await ures.json();
    if (!user?.id) return false;
    const rows = await restGet(`news_admins?select=user_id&user_id=eq.${user.id}&limit=1`);
    return Array.isArray(rows) && rows.length > 0;
  } catch (_e) { return false; }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: 'server_not_configured' }, 500);

  const cronSecret = req.headers.get('x-cron-secret') || '';
  const authorized = (CRON_SECRET && cronSecret === CRON_SECRET) || (await isAdminRequest(req));
  if (!authorized) return json({ error: 'unauthorized' }, 401);

  let payload: any = {};
  try { payload = await req.json(); } catch (_e) { payload = {}; }
  const mode = payload.mode === 'force' ? 'force' : 'due';
  const trigger = cronSecret ? 'cron' : 'manual';
  const runId = crypto.randomUUID();
  const now = Date.now();

  // AI 补译：用当前 LLM 配置重新翻译「待审核且未翻译（fallback）」的历史条目（最多 25 条/次）
  if (payload.mode === 'translate' || payload.translatePending === true) {
    const limit = Number(payload.limit) > 0 ? Number(payload.limit) : 10;
    const out = await translatePending(limit, trigger);
    return json(out, out.ok === false && out.error === 'llm_not_configured' ? 400 : 200);
  }

  let sources: any[] = [];
  try {
    sources = await restGet('news_sources?select=*&enabled=eq.true&order=id');
  } catch (err) {
    return json({ error: 'sources_unavailable', message: clip(err instanceof Error ? err.message : String(err), 200) }, 500);
  }
  if (Array.isArray(payload.sourceIds) && payload.sourceIds.length) {
    sources = sources.filter((s) => payload.sourceIds.includes(s.id));
  }
  const due = sources.filter((s) => {
    if (mode === 'force') return true;
    if (!s.last_checked_at) return true;
    return now - new Date(s.last_checked_at).getTime() >= Math.max(5, Number(s.interval_minutes) || 30) * 60000;
  });

  const results: unknown[] = [];
  for (const src of due) {
    results.push(await collectSource(src, runId, trigger));
  }
  const summary = {
    ok: true, run_id: runId, mode, trigger, checked: due.length, skipped: sources.length - due.length,
    new: results.reduce((n: number, r: any) => n + (r.items_new || 0), 0),
    merged: results.reduce((n: number, r: any) => n + (r.items_merged || 0), 0),
    errors: results.filter((r: any) => r.status === 'error').length,
    auto_publish_official: AUTO_PUBLISH, results
  };
  try {
    await restPost('schedule_events', { job: 'collect-news', scheduled_at: new Date(now).toISOString(), started_at: new Date(now).toISOString(), finished_at: new Date().toISOString(), status: summary.errors ? 'error' : 'ok', message: clip(JSON.stringify({ run_id: runId, checked: summary.checked, new: summary.new, merged: summary.merged, errors: summary.errors }), 240) }, 'return=minimal');
  } catch (_e) { /* ignore */ }
  return json(summary);
});
