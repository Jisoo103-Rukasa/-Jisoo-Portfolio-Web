// 生成 MV 播放量追踪的静态快照：assets/data/mv-track.json
// 数据来自 Supabase 的 mv_videos / mv_daily / mv_monthly / mv_snapshots 四张表（只读 anon key，公开信息）。
// 前端优先读这份同源快照（快），读不到再回退 Supabase 直连。
// 用法：node tools/fetch-mv-track.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG = path.join(ROOT, 'assets', 'js', 'news-config.js');
const OUT = path.join(ROOT, 'assets', 'data', 'mv-track.json');

const cfgText = fs.readFileSync(CONFIG, 'utf8');
const url = (cfgText.match(/url:\s*'([^']+)'/) || [])[1];
const key = (cfgText.match(/anonKey:\s*'([^']+)'/) || [])[1];
if (!url || !key) throw new Error('news-config.js 中找不到 supabase url / anonKey');

const QUERIES = {
  videos: 'mv_videos?select=*&enabled=eq.true&order=sort',
  daily: 'mv_daily?select=video_id,date,delta,total,kind,source&order=date.asc',
  monthly: 'mv_monthly?select=video_id,month,views,kind,source&order=month.asc',
  snapshots: 'mv_snapshots?select=video_id,captured_at,views,source&order=captured_at.asc'
};

async function get(q) {
  const r = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/${q}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' }
  });
  if (!r.ok) throw new Error(`http ${r.status} for ${q}`);
  return r.json();
}

const entries = await Promise.all(Object.entries(QUERIES).map(async ([k, q]) => [k, await get(q)]));
const data = { updated_at: new Date().toISOString().slice(0, 19) + 'Z' };
for (const [k, v] of entries) data[k] = v;
if (!Array.isArray(data.videos) || !data.videos.length) throw new Error('mv_videos 为空，放弃写入');

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(data), 'utf8');
const size = fs.statSync(OUT).size;
console.log(`generated assets/data/mv-track.json ${(size / 1024).toFixed(1)}KB`, `videos=${data.videos.length} daily=${data.daily.length} monthly=${data.monthly.length} snapshots=${data.snapshots.length}`);
