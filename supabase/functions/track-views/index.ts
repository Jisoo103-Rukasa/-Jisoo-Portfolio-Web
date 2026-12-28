// =========================================================
// V1.5 MV 播放量追踪（track-views）
//   · mode=daily  ：YouTube Data API 每日采样 → mv_snapshots（真实观测）+ mv_daily（相邻日差值 = 真实每日新增）
//   · mode=kworb  ：Kworb 视频页 → 最近约 12 天每日值（真实，source=kworb）+ 月度/年度估算（estimated）
//   · mode=wayback：Wayback Machine 历史快照里的 viewCount → mv_snapshots（真实观测点，时间不规则）
//   原则：不把月度估算拆成每日、不补造缺失日期；每条记录都带 source / kind
// =========================================================
const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const CRON_SECRET = Deno.env.get('NEWS_CRON_SECRET') || '';
const YT_KEY = Deno.env.get('YOUTUBE_API_KEY') || '';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...CORS } });
const rest = (path: string) => `${SUPABASE_URL}/rest/v1/${path}`;
const svcHeaders = (extra: Record<string, string> = {}) => ({ apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', ...extra });

async function restGet(path: string): Promise<any[]> {
  const r = await fetch(rest(path), { headers: svcHeaders() });
  if (!r.ok) throw new Error(`GET ${path} -> ${r.status} ${await r.text()}`);
  return await r.json();
}
async function restUpsert(path: string, body: unknown, prefer = 'resolution=merge-duplicates,return=minimal') {
  const r = await fetch(rest(path), { method: 'POST', headers: svcHeaders({ Prefer: prefer }), body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`UPSERT ${path} -> ${r.status} ${(await r.text()).slice(0, 200)}`);
}
async function restPatch(path: string, body: unknown) {
  const r = await fetch(rest(path), { method: 'PATCH', headers: svcHeaders({ Prefer: 'return=minimal' }), body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`PATCH ${path} -> ${r.status} ${(await r.text()).slice(0, 200)}`);
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---- 时间工具：统计日界线用 KST（UTC+9）
const KST_OFF = 9 * 3600 * 1000;
function kstDateStr(ts: number | string | Date): string {
  const d = new Date(new Date(ts).getTime() + KST_OFF);
  return d.toISOString().slice(0, 10);
}
function kstHour(ts: number | string | Date): number {
  return new Date(new Date(ts).getTime() + KST_OFF).getUTCHours();
}
function addDays(dateStr: string, n: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function kstDayStartUtcIso(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00+09:00`).toISOString();
}

// ---- YouTube Data API：一次最多 50 个视频，只花 1 个配额单位
async function fetchYoutubeStats(ids: string[]): Promise<Record<string, { views: number; likes: number }>> {
  const out: Record<string, { views: number; likes: number }> = {};
  if (!YT_KEY) throw new Error('YOUTUBE_API_KEY 未配置');
  for (let i = 0; i < ids.length; i += 40) {
    const chunk = ids.slice(i, i + 40);
    const url = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(chunk.join(','))}&key=${encodeURIComponent(YT_KEY)}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`youtube api ${r.status}: ${(await r.text()).slice(0, 160)}`);
    const data = await r.json();
    for (const it of data.items || []) {
      const st = it.statistics || {};
      out[it.id] = { views: Number(st.viewCount) || 0, likes: Number(st.likeCount) || 0 };
    }
  }
  return out;
}

// ---- mode=daily：采样 + 计算「昨日」真实新增
async function runDaily(trigger: string) {
  const videos = await restGet('mv_videos?select=*&enabled=eq.true&order=sort');
  const stats = await fetchYoutubeStats(videos.map((v) => v.video_id));
  const now = new Date();
  const todayKst = kstDateStr(now);
  const yesterday = addDays(todayKst, -1);
  const todayStartIso = kstDayStartUtcIso(todayKst);
  let snapshots = 0, dailyRows = 0;
  const results: unknown[] = [];
  for (const v of videos) {
    const st = stats[v.video_id];
    if (!st) { results.push({ id: v.id, error: 'no stats' }); continue; }
    await restUpsert('mv_snapshots?on_conflict=video_id,captured_at,source', { video_id: v.video_id, captured_at: now.toISOString(), views: st.views, source: 'youtube_api' }, 'resolution=ignore-duplicates,return=minimal');
    snapshots += 1;
    await restPatch(`mv_videos?id=eq.${encodeURIComponent(v.id)}`, { views_total: st.views, views_updated_at: now.toISOString() });
    const prev = await restGet(`mv_snapshots?select=views,captured_at&video_id=eq.${encodeURIComponent(v.video_id)}&source=eq.youtube_api&captured_at=lt.${encodeURIComponent(todayStartIso)}&order=captured_at.desc&limit=1`);
    let deltaInfo: unknown = null;
    if (prev.length) {
      const prevTs = new Date(prev[0].captured_at).getTime();
      const gapH = (now.getTime() - prevTs) / 3600000;
      const prevDate = kstDateStr(prevTs);
      const prevHour = kstHour(prevTs);
      // 仅当上一次采样落在「昨天 KST 0–1 点」（每日 00:10 定时采样）且间隔约 24h，才记为昨天的真实新增
      if (prevDate === yesterday && prevHour <= 1 && gapH >= 21 && gapH <= 27) {
        const delta = st.views - Number(prev[0].views);
        if (delta >= 0) {
          await restUpsert('mv_daily?on_conflict=video_id,date', { video_id: v.video_id, date: yesterday, delta, total: st.views, kind: 'real', source: 'youtube_api', updated_at: now.toISOString() });
          dailyRows += 1;
          deltaInfo = { date: yesterday, delta };
        }
      }
    }
    results.push({ id: v.id, views: st.views, delta: deltaInfo });
    await sleep(80);
  }
  return { ok: true, mode: 'daily', trigger, date_kst: todayKst, snapshots, daily_rows: dailyRows, results };
}

// ---- mode=kworb：每日值（真实，source=kworb）+ 月度估算（estimated）
function parseKworb(html: string) {
  const sec = (name: string) => {
    const i = html.indexOf(name);
    if (i < 0) return [] as Array<[string, string]>;
    const seg = html.slice(i, i + 8000);
    const j = seg.indexOf('</table>');
    const body = j > 0 ? seg.slice(0, j) : seg;
    const rows: Array<[string, string]> = [];
    const re = /<td>([^<]+)<\/td><td>([^<]+)<\/td>/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body))) rows.push([m[1].trim(), m[2].trim()]);
    return rows;
  };
  const num = (s: string) => Number(String(s).replace(/[~,\s]/g, '')) || 0;
  const daily = sec('Most recent data').map(([d, v]) => ({ date: d.replace(/\//g, '-'), views: num(v) })).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.date));
  const monthly = sec('Monthly estimates').map(([m, v]) => ({ month: `${m.replace(/\//g, '-')}-01`, views: num(v) })).filter((x) => /^\d{4}-\d{2}-01$/.test(x.month));
  const yearly = sec('Yearly estimates').map(([y, v]) => ({ year: y, views: num(v) })).filter((x) => /^\d{4}$/.test(x.year));
  const totalM = html.match(/Total views:\s*([0-9,]+)/);
  const pubM = html.match(/Published:\s*([0-9]{4})\/([0-9]{2})\/([0-9]{2})/);
  const maxM = html.match(/Most views in a day:\s*([0-9,]+)\s*\(([0-9/]+)\)/);
  return {
    daily, monthly, yearly,
    total: totalM ? num(totalM[1]) : null,
    published: pubM ? `${pubM[1]}-${pubM[2]}-${pubM[3]}` : null,
    maxDay: maxM ? { views: num(maxM[1]), date: maxM[2].replace(/\//g, '-') } : null
  };
}
async function runKworb(trigger: string) {
  const videos = await restGet('mv_videos?select=*&enabled=eq.true&order=sort');
  const now = new Date().toISOString();
  const results: unknown[] = [];
  let dailyRows = 0, monthlyRows = 0;
  for (const v of videos) {
    try {
      const r = await fetch(`https://kworb.net/youtube/video/${encodeURIComponent(v.video_id)}.html`, { headers: { 'User-Agent': UA } });
      if (!r.ok) { results.push({ id: v.id, error: `http ${r.status}` }); continue; }
      const html = await r.text();
      const k = parseKworb(html);
      const existing = await restGet(`mv_daily?select=date,source&video_id=eq.${encodeURIComponent(v.video_id)}`);
      const apiDates = new Set(existing.filter((x) => x.source === 'youtube_api').map((x) => x.date));
      const rows = k.daily.filter((d) => !apiDates.has(d.date)).map((d) => ({ video_id: v.video_id, date: d.date, delta: d.views, total: null, kind: 'real', source: 'kworb', updated_at: now }));
      if (rows.length) { await restUpsert('mv_daily?on_conflict=video_id,date', rows); dailyRows += rows.length; }
      const existM = await restGet(`mv_monthly?select=month,kind&video_id=eq.${encodeURIComponent(v.video_id)}`);
      const realMonths = new Set(existM.filter((x) => x.kind === 'real').map((x) => String(x.month).slice(0, 7)));
      const mrows = k.monthly.filter((m) => !realMonths.has(m.month.slice(0, 7))).map((m) => ({ video_id: v.video_id, month: m.month, views: m.views, kind: 'estimated', source: 'kworb', updated_at: now }));
      if (mrows.length) { await restUpsert('mv_monthly?on_conflict=video_id,month', mrows); monthlyRows += mrows.length; }
      if (k.published && !v.published_at) await restPatch(`mv_videos?id=eq.${encodeURIComponent(v.id)}`, { published_at: k.published });
      results.push({ id: v.id, daily: k.daily.length, monthly: k.monthly.length, total: k.total, published: k.published, maxDay: k.maxDay });
    } catch (err) {
      results.push({ id: v.id, error: String(err instanceof Error ? err.message : err).slice(0, 140) });
    }
    await sleep(400);
  }
  return { ok: true, mode: 'kworb', trigger, daily_rows: dailyRows, monthly_rows: monthlyRows, results };
}

// ---- mode=wayback：历史快照（真实观测点）
function parseWaybackViews(html: string): number | null {
  const pats = [
    /"viewCount":"(\d+)"/,
    /"viewCount":\s*\{[^}]*"simpleText":"([\d,]+) views?"/,
    /itemprop="interactionCount"\s+content="(\d+)"/,
    /watch-view-count[^>]*>\s*([\d,]+)\s*</
  ];
  for (const p of pats) {
    const m = html.match(p);
    if (m) return Number(String(m[1]).replace(/,/g, '')) || null;
  }
  return null;
}
async function runWayback(trigger: string, opts: { videoId?: string; maxPerVideo?: number; from?: string }) {
  let videos = await restGet('mv_videos?select=*&enabled=eq.true&order=sort');
  if (opts.videoId) videos = videos.filter((v) => v.video_id === opts.videoId || v.id === opts.videoId);
  const maxPer = Math.min(Math.max(opts.maxPerVideo || 30, 1), 80);
  const from = opts.from || '2023';
  const results: unknown[] = [];
  let inserted = 0;
  for (const v of videos) {
    try {
      const cdx = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(`youtube.com/watch?v=${v.video_id}`)}&output=json&filter=statuscode:200&collapse=timestamp:8&fl=timestamp&from=${from}&limit=400`;
      const r = await fetch(cdx, { headers: { 'User-Agent': UA } });
      if (!r.ok) { results.push({ id: v.id, error: `cdx http ${r.status}` }); continue; }
      const text = await r.text();
      let rows: string[][] = [];
      try { rows = JSON.parse(text); } catch (_e) { results.push({ id: v.id, error: `cdx parse ${text.slice(0, 60)}` }); continue; }
      const stamps = rows.slice(1).map((x) => x[0]).filter(Boolean);
      const pick: string[] = [];
      const step = Math.max(1, Math.floor(stamps.length / maxPer));
      for (let i = 0; i < stamps.length && pick.length < maxPer; i += step) pick.push(stamps[i]);
      let got = 0;
      for (const ts of pick) {
        try {
          const iso = `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}T${ts.slice(8, 10)}:${ts.slice(10, 12)}:${ts.slice(12, 14)}Z`;
          const url = `https://web.archive.org/web/${ts}id_/https://www.youtube.com/watch?v=${v.video_id}`;
          const wr = await fetch(url, { headers: { 'User-Agent': UA } });
          if (!wr.ok) { await sleep(700); continue; }
          const html = await wr.text();
          const views = parseWaybackViews(html);
          if (views && views > 0) {
            await restUpsert('mv_snapshots?on_conflict=video_id,captured_at,source', { video_id: v.video_id, captured_at: iso, views, source: 'wayback' }, 'resolution=ignore-duplicates,return=minimal');
            inserted += 1; got += 1;
          }
          await sleep(500);
        } catch (_e) { await sleep(600); }
      }
      results.push({ id: v.id, snapshots_found: stamps.length, sampled: pick.length, inserted: got });
    } catch (err) {
      results.push({ id: v.id, error: String(err instanceof Error ? err.message : err).slice(0, 140) });
    }
    await sleep(800);
  }
  return { ok: true, mode: 'wayback', trigger, inserted, results };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: 'server_not_configured' }, 500);
  const cronSecret = req.headers.get('x-cron-secret') || '';
  if (!CRON_SECRET || cronSecret !== CRON_SECRET) return json({ error: 'unauthorized' }, 401);
  let payload: any = {};
  try { payload = await req.json(); } catch (_e) { payload = {}; }
  const mode = String(payload.mode || 'daily');
  const trigger = 'cron';
  try {
    if (mode === 'daily') return json(await runDaily(trigger));
    if (mode === 'kworb') return json(await runKworb(trigger));
    if (mode === 'wayback') return json(await runWayback(trigger, { videoId: payload.videoId, maxPerVideo: payload.maxPerVideo, from: payload.from }));
    if (mode === 'all') {
      const daily = await runDaily(trigger);
      const kworb = await runKworb(trigger);
      return json({ ok: true, mode: 'all', daily, kworb });
    }
    return json({ error: 'unknown_mode' }, 400);
  } catch (err) {
    return json({ ok: false, error: String(err instanceof Error ? err.message : err).slice(0, 300) }, 500);
  }
});
