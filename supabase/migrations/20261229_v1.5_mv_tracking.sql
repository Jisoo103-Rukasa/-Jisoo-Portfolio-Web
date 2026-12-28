-- =========================================================
-- V1.5 MV 播放量追踪（2026-12-29）
--   · mv_videos    ：追踪清单（7 支 MV 的 YouTube video_id、发布日、当前总播放量）
--   · mv_snapshots ：真实观测点（YouTube Data API 每日采样 / Wayback 历史快照）
--   · mv_daily     ：每日新增（kind: real = 实测；estimated = 估算；缺失日期不写行）
--   · mv_monthly   ：每月新增（kind: real 由逐日累加；estimated = Kworb 月估）
--   所有表仅公开 SELECT（anon），写入只由 service role 的 Edge Function 完成
-- =========================================================
create table if not exists public.mv_videos (
  id text primary key,
  video_id text not null unique,
  title text not null,
  published_at date,
  sort int not null default 100,
  enabled boolean not null default true,
  views_total bigint,
  views_updated_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.mv_snapshots (
  id bigserial primary key,
  video_id text not null,
  captured_at timestamptz not null,
  views bigint not null,
  source text not null default 'youtube_api',
  created_at timestamptz not null default now(),
  unique (video_id, captured_at, source)
);
create index if not exists mv_snapshots_vid_idx on public.mv_snapshots (video_id, captured_at);

create table if not exists public.mv_daily (
  video_id text not null,
  date date not null,
  delta bigint not null,
  total bigint,
  kind text not null default 'real' check (kind in ('real', 'estimated')),
  source text not null default 'youtube_api',
  updated_at timestamptz not null default now(),
  primary key (video_id, date)
);

create table if not exists public.mv_monthly (
  video_id text not null,
  month date not null,
  views bigint not null,
  kind text not null default 'estimated' check (kind in ('real', 'estimated')),
  source text not null default 'kworb',
  updated_at timestamptz not null default now(),
  primary key (video_id, month)
);

alter table public.mv_videos enable row level security;
alter table public.mv_snapshots enable row level security;
alter table public.mv_daily enable row level security;
alter table public.mv_monthly enable row level security;

revoke all on public.mv_videos, public.mv_snapshots, public.mv_daily, public.mv_monthly from public, anon, authenticated;
grant select on public.mv_videos, public.mv_snapshots, public.mv_daily, public.mv_monthly to anon, authenticated;
grant all on public.mv_videos, public.mv_snapshots, public.mv_daily, public.mv_monthly to service_role;
grant usage, select on sequence public.mv_snapshots_id_seq to service_role;

drop policy if exists "mv videos public read" on public.mv_videos;
create policy "mv videos public read" on public.mv_videos for select to anon, authenticated using (true);
drop policy if exists "mv snapshots public read" on public.mv_snapshots;
create policy "mv snapshots public read" on public.mv_snapshots for select to anon, authenticated using (true);
drop policy if exists "mv daily public read" on public.mv_daily;
create policy "mv daily public read" on public.mv_daily for select to anon, authenticated using (true);
drop policy if exists "mv monthly public read" on public.mv_monthly;
create policy "mv monthly public read" on public.mv_monthly for select to anon, authenticated using (true);

-- 初始追踪清单
insert into public.mv_videos (id, video_id, title, published_at, sort) values
  ('flower', 'YudHcBIxlYw', 'FLOWER (꽃)', '2023-03-31', 1),
  ('earthquake', '2V6lvCUPT8I', 'earthquake', '2025-02-14', 2),
  ('eyes-closed', 'EN1tMeXQii0', 'EYES CLOSED (with ZAYN)', '2025-10-10', 3),
  ('your-love', '6y70hwfVeVU', 'Your Love (Special Video)', '2025-08-12', 4),
  ('click', 'sf02ugzPFE4', 'CLICK', '2026-09-04', 5),
  ('addicted', 'Pksr9T8m_aA', 'ADDICTED', '2026-10-30', 6),
  ('sun-showers', 'REUpBcmDbTE', 'SUN SHOWERS', '2026-11-20', 7)
on conflict (id) do update set
  video_id = excluded.video_id, title = excluded.title,
  published_at = excluded.published_at, sort = excluded.sort;
