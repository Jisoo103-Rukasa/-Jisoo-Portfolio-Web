-- ============================================================================
-- JISOO ARCHIVE V1.2 · 智能动态采集与更新系统 — 数据库结构（Supabase / PostgreSQL）
-- 用法：Supabase 控制台 → SQL Editor → New query → 粘贴全部 → Run（可重复执行）
-- 说明：
--   · 所有时间统一使用 timestamptz（UTC 存储），前端按北京时间 / 韩国时间展示；
--   · 普通访客（anon）只能读取 publish_status = 'published' 的动态与来源链接；
--   · 管理员 = auth.users 中被加入 public.news_admins 的账号，所有写操作都通过
--     SECURITY DEFINER 函数校验 is_news_admin()，不依赖前端隐藏按钮；
--   · 采集程序（Edge Function）使用 service_role 密钥写入，不经过 RLS。
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- 1) 信息源
-- ---------------------------------------------------------------------------
create table if not exists public.news_sources (
  id text primary key,
  name text not null,
  platform text not null,                    -- youtube / website / wikipedia / news_rss / x / instagram / naver / brand
  account text,
  source_type text not null default 'media' check (source_type in ('official', 'media', 'reference', 'social', 'brand')),
  adapter text not null,                     -- youtube_rss / blissoo_site / wikipedia_revision / google_news_rss / x_api / instagram_graph / naver_search
  config jsonb not null default '{}'::jsonb,
  enabled boolean not null default false,
  auto_publish boolean not null default false,
  interval_minutes integer not null default 30 check (interval_minutes between 5 and 10080),
  disabled_reason text,
  last_checked_at timestamptz,
  last_success_at timestamptz,
  last_failure_at timestamptz,
  failure_count integer not null default 0,
  last_content_at timestamptz,
  last_cursor text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2) 动态主表
-- ---------------------------------------------------------------------------
create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  source_id text references public.news_sources(id) on delete set null,
  source_platform text not null,
  source_account text,
  external_id text not null,
  original_title text not null,
  title_zh text,
  original_text text,
  summary_zh text,
  source_url text not null,
  cover_url text,
  category text not null default '公开行程'
    check (category in ('官方公告', '社交媒体', '音乐', '影视', '时尚', '舞台', '综艺', '荣誉', '公开行程')),
  tags text[] not null default '{}',
  published_at timestamptz not null,
  event_at timestamptz,
  fetched_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_at timestamptz,                    -- 最近一次人工审核 / 编辑的时间（news_admin_update 写入）
  language text not null default 'en' check (language in ('zh', 'en', 'ko', 'ja', 'other')),
  verification_status text not null default 'unverified'
    check (verification_status in ('official', 'verified', 'reported', 'unverified')),
  publish_status text not null default 'pending'
    check (publish_status in ('pending', 'published', 'rejected', 'archived')),
  is_featured boolean not null default false,
  dedupe_key text not null default '',
  translation_status text not null default 'fallback' check (translation_status in ('ai', 'fallback', 'manual')),
  ai_model text,
  created_at timestamptz not null default now()
);

-- 同一来源同一外部 ID 只入库一次；同一原文链接只入库一次
create unique index if not exists news_source_external_uid on public.news (source_id, external_id);
create unique index if not exists news_source_url_uid on public.news (source_url);
create index if not exists news_publish_idx on public.news (publish_status, published_at desc);
create index if not exists news_dedupe_idx on public.news (dedupe_key);
create index if not exists news_category_idx on public.news (category);

-- ---------------------------------------------------------------------------
-- 3) 多来源引用（同一事件被多个平台报道时合并到一条主记录）
-- ---------------------------------------------------------------------------
create table if not exists public.news_references (
  id bigserial primary key,
  news_id uuid not null references public.news(id) on delete cascade,
  source_platform text not null,
  source_account text,
  source_url text not null,
  original_title text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (news_id, source_url)
);
create index if not exists news_ref_news_idx on public.news_references (news_id);

-- ---------------------------------------------------------------------------
-- 4) 采集日志
-- ---------------------------------------------------------------------------
create table if not exists public.fetch_logs (
  id bigserial primary key,
  run_id uuid not null default gen_random_uuid(),
  trigger text not null default 'cron' check (trigger in ('cron', 'manual', 'github_actions', 'local')),
  source_id text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  duration_ms integer,
  status text not null default 'success' check (status in ('success', 'partial', 'error', 'skipped')),
  http_status integer,
  items_found integer not null default 0,
  items_new integer not null default 0,
  items_merged integer not null default 0,
  message text,
  created_at timestamptz not null default now()
);
create index if not exists fetch_logs_source_idx on public.fetch_logs (source_id, started_at desc);
create index if not exists fetch_logs_created_idx on public.fetch_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- 5) 审核记录
-- ---------------------------------------------------------------------------
create table if not exists public.news_reviews (
  id bigserial primary key,
  news_id uuid not null references public.news(id) on delete cascade,
  reviewer uuid,
  reviewer_email text,
  action text not null check (action in ('approve', 'reject', 'archive', 'restore', 'feature', 'unfeature', 'edit', 'merge')),
  note text,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create index if not exists news_reviews_news_idx on public.news_reviews (news_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 6) 定时任务记录
-- ---------------------------------------------------------------------------
create table if not exists public.schedule_events (
  id bigserial primary key,
  job text not null,
  source_id text,
  scheduled_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  status text not null default 'ok' check (status in ('ok', 'skipped', 'error')),
  message text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 7) 管理员名单（只能通过 SQL Editor / service_role 维护，前端不可写）
-- ---------------------------------------------------------------------------
create table if not exists public.news_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 8) 辅助函数
-- ---------------------------------------------------------------------------
create or replace function public.is_news_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.news_admins a where a.user_id = auth.uid());
$$;

create or replace function public.news_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists news_touch_updated_at on public.news;
create trigger news_touch_updated_at before update on public.news
  for each row execute function public.news_touch_updated_at();

drop trigger if exists news_sources_touch_updated_at on public.news_sources;
create trigger news_sources_touch_updated_at before update on public.news_sources
  for each row execute function public.news_touch_updated_at();

-- ---------------------------------------------------------------------------
-- 9) 行级安全（RLS）
-- ---------------------------------------------------------------------------
alter table public.news enable row level security;
alter table public.news_references enable row level security;
alter table public.news_sources enable row level security;
alter table public.fetch_logs enable row level security;
alter table public.news_reviews enable row level security;
alter table public.schedule_events enable row level security;
alter table public.news_admins enable row level security;

revoke all on public.news, public.news_references, public.news_sources, public.fetch_logs,
  public.news_reviews, public.schedule_events, public.news_admins from anon, authenticated;

grant select on public.news, public.news_references to anon, authenticated;

-- 采集程序（Edge Function）使用 service_role 密钥写入：service_role 绕过 RLS，但仍需要表 / 序列 / 函数权限
grant usage on schema public to service_role;
grant select, insert, update, delete on public.news, public.news_sources, public.news_references,
  public.fetch_logs, public.news_reviews, public.schedule_events, public.news_admins to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- 访客：只读已发布内容
drop policy if exists "news public read published" on public.news;
create policy "news public read published" on public.news
  for select to anon, authenticated using (publish_status = 'published');

drop policy if exists "news refs public read published" on public.news_references;
create policy "news refs public read published" on public.news_references
  for select to anon, authenticated using (
    exists (select 1 from public.news n where n.id = news_id and n.publish_status = 'published')
  );

-- 管理员：可读全部（含待审核、日志、来源、审核记录）
drop policy if exists "news admin read all" on public.news;
create policy "news admin read all" on public.news
  for select to authenticated using (public.is_news_admin());

drop policy if exists "news refs admin read all" on public.news_references;
create policy "news refs admin read all" on public.news_references
  for select to authenticated using (public.is_news_admin());

drop policy if exists "news sources admin read" on public.news_sources;
create policy "news sources admin read" on public.news_sources
  for select to authenticated using (public.is_news_admin());

drop policy if exists "fetch logs admin read" on public.fetch_logs;
create policy "fetch logs admin read" on public.fetch_logs
  for select to authenticated using (public.is_news_admin());

drop policy if exists "news reviews admin read" on public.news_reviews;
create policy "news reviews admin read" on public.news_reviews
  for select to authenticated using (public.is_news_admin());

drop policy if exists "schedule events admin read" on public.schedule_events;
create policy "schedule events admin read" on public.schedule_events
  for select to authenticated using (public.is_news_admin());

drop policy if exists "news admins read self" on public.news_admins;
create policy "news admins read self" on public.news_admins
  for select to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 10) 前台公开元信息（V1.2.1 起只暴露普通访客需要的最小信息）
--     · last_published_at = 已发布内容里最新一条的「原文发布时间」published_at（不是审核时间、不是采集时间）
--     · published_count   = 已发布动态总数
--     来源状态、检查时间、错误信息等全部移到管理端 news_admin_meta()
-- ---------------------------------------------------------------------------
create or replace function public.news_public_meta()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'last_published_at', (select max(published_at) from public.news where publish_status = 'published'),
    'published_count', (select count(*) from public.news where publish_status = 'published')
  );
$$;

grant execute on function public.news_public_meta() to anon, authenticated;

-- 管理端运行状态总览（仅管理员）：最近检查 / 最近发布 / 最近审核 / 各来源状态 / 定时任务 / 最近日志
create or replace function public.news_admin_meta()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_cron jsonb := '[]'::jsonb;
begin
  if not public.is_news_admin() then raise exception 'forbidden'; end if;
  begin
    select coalesce(jsonb_agg(jsonb_build_object('jobid', jobid, 'jobname', jobname, 'schedule', schedule, 'active', active) order by jobid), '[]'::jsonb)
      into v_cron from cron.job where jobname like 'jisoo-news%';
  exception when others then v_cron := '[]'::jsonb;
  end;
  return jsonb_build_object(
    'generated_at', now(),
    'last_checked_at', (select max(coalesce(finished_at, started_at)) from public.fetch_logs where status in ('success', 'partial')),
    'last_scheduled_check_at', (select max(coalesce(finished_at, started_at)) from public.fetch_logs where trigger = 'cron' and status in ('success', 'partial')),
    'last_published_at', (select max(published_at) from public.news where publish_status = 'published'),
    'last_reviewed_at', (select max(reviewed_at) from public.news where publish_status = 'published' and reviewed_at is not null),
    'last_fetched_at', (select max(fetched_at) from public.news),
    'last_updated_at', (select max(updated_at) from public.news),
    'counts', jsonb_build_object(
      'published', (select count(*) from public.news where publish_status = 'published'),
      'pending', (select count(*) from public.news where publish_status = 'pending'),
      'rejected', (select count(*) from public.news where publish_status = 'rejected'),
      'archived', (select count(*) from public.news where publish_status = 'archived')
    ),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'platform', platform, 'account', account, 'source_type', source_type,
        'enabled', enabled, 'auto_publish', auto_publish, 'interval_minutes', interval_minutes,
        'disabled_reason', disabled_reason, 'last_checked_at', last_checked_at, 'last_success_at', last_success_at,
        'last_failure_at', last_failure_at, 'failure_count', failure_count,
        'last_content_at', last_content_at, 'last_error', last_error
      ) order by id) from public.news_sources
    ), '[]'::jsonb),
    'ai', jsonb_build_object(
      'translated', (select count(*) from public.news where translation_status = 'ai'),
      'manual', (select count(*) from public.news where translation_status = 'manual'),
      'fallback_pending', (select count(*) from public.news where publish_status = 'pending' and translation_status = 'fallback'),
      'model', (select max(ai_model) from public.news where translation_status = 'ai')
    ),
    'cron', v_cron
  );
end;
$$;

revoke all on function public.news_admin_meta() from public;
grant execute on function public.news_admin_meta() to authenticated;

-- ---------------------------------------------------------------------------
-- 11) 管理端 RPC（全部校验 is_news_admin）
-- ---------------------------------------------------------------------------
create or replace function public.news_admin_list(
  p_status text default null,
  p_limit integer default 100,
  p_offset integer default 0
)
returns setof public.news
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_news_admin() then raise exception 'forbidden'; end if;
  return query
    select * from public.news n
     where (p_status is null or n.publish_status = p_status)
     order by n.is_featured desc, n.published_at desc
     limit least(greatest(p_limit, 1), 300) offset greatest(p_offset, 0);
end;
$$;

create or replace function public.news_admin_sources()
returns setof public.news_sources
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_news_admin() then raise exception 'forbidden'; end if;
  return query select * from public.news_sources order by enabled desc, id;
end;
$$;

create or replace function public.news_admin_logs(p_limit integer default 60)
returns setof public.fetch_logs
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_news_admin() then raise exception 'forbidden'; end if;
  return query select * from public.fetch_logs order by created_at desc limit least(greatest(p_limit, 1), 300);
end;
$$;

create or replace function public.news_admin_update(
  p_id uuid,
  p_title_zh text default null,
  p_summary_zh text default null,
  p_category text default null,
  p_tags text[] default null,
  p_publish_status text default null,
  p_is_featured boolean default null,
  p_note text default null
)
returns public.news
language plpgsql
security definer
set search_path = public
as $$
declare
  v_before public.news;
  v_after public.news;
  v_action text := 'edit';
  v_email text;
begin
  if not public.is_news_admin() then raise exception 'forbidden'; end if;
  select * into v_before from public.news where id = p_id for update;
  if not found then raise exception 'not_found'; end if;

  if p_publish_status is not null and p_publish_status not in ('pending', 'published', 'rejected', 'archived') then
    raise exception 'invalid_status';
  end if;
  if p_category is not null and p_category not in ('官方公告', '社交媒体', '音乐', '影视', '时尚', '舞台', '综艺', '荣誉', '公开行程') then
    raise exception 'invalid_category';
  end if;

  update public.news set
    title_zh = coalesce(nullif(btrim(p_title_zh), ''), title_zh),
    summary_zh = coalesce(nullif(btrim(p_summary_zh), ''), summary_zh),
    category = coalesce(p_category, category),
    tags = coalesce(p_tags, tags),
    publish_status = coalesce(p_publish_status, publish_status),
    is_featured = coalesce(p_is_featured, is_featured),
    reviewed_at = now(),
    translation_status = case when p_title_zh is not null or p_summary_zh is not null then 'manual' else translation_status end
  where id = p_id
  returning * into v_after;

  if p_publish_status is not null and p_publish_status <> v_before.publish_status then
    v_action := case p_publish_status
      when 'published' then 'approve'
      when 'rejected' then 'reject'
      when 'archived' then 'archive'
      when 'pending' then 'restore'
      else 'edit' end;
  elsif p_is_featured is not null and p_is_featured <> v_before.is_featured then
    v_action := case when p_is_featured then 'feature' else 'unfeature' end;
  end if;

  select email into v_email from public.news_admins where user_id = auth.uid();
  insert into public.news_reviews (news_id, reviewer, reviewer_email, action, note, before, after)
  values (p_id, auth.uid(), v_email, v_action, p_note, to_jsonb(v_before), to_jsonb(v_after));
  return v_after;
end;
$$;

revoke all on function public.news_admin_list(text, integer, integer) from public;
revoke all on function public.news_admin_sources() from public;
revoke all on function public.news_admin_logs(integer) from public;
revoke all on function public.news_admin_update(uuid, text, text, text, text[], text, boolean, text) from public;
grant execute on function public.news_admin_list(text, integer, integer) to authenticated;
grant execute on function public.news_admin_sources() to authenticated;
grant execute on function public.news_admin_logs(integer) to authenticated;
grant execute on function public.news_admin_update(uuid, text, text, text, text[], text, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 12) 初始信息源（与仓库根目录 news-sources.json 保持一致；可重复执行）
-- ---------------------------------------------------------------------------
insert into public.news_sources (id, name, platform, account, source_type, adapter, config, enabled, auto_publish, interval_minutes, disabled_reason) values
  ('yt_jisoo', 'JISOO 官方 YouTube', 'youtube', '@sooyaaa__', 'official', 'youtube_rss', '{"channelId":"UCRE-097LGtx_Zo7LrHvkycA","handle":"@sooyaaa__"}', true, false, 15, null),
  ('yt_blackpink', 'BLACKPINK 官方 YouTube', 'youtube', '@BLACKPINK', 'official', 'youtube_rss', '{"channelId":"UCOmHUn--16B90oW2L6FRR3A","handle":"@BLACKPINK","filter":"JISOO|지수|Jisoo"}', true, false, 30, null),
  ('blissoo_site', 'BLISSOO 官方网站', 'website', 'blissoo.com', 'official', 'blissoo_site', '{"url":"https://blissoo.com/","lang":"ko"}', true, false, 30, null),
  ('wikipedia_en', 'Wikipedia · Jisoo (EN)', 'wikipedia', 'en.wikipedia.org/wiki/Jisoo', 'reference', 'wikipedia_revision', '{"lang":"en","title":"Jisoo"}', true, false, 1440, null),
  ('google_news_en', 'Google News · JISOO (EN)', 'news_rss', 'news.google.com', 'media', 'google_news_rss', '{"query":"JISOO OR \"Kim Jisoo\" when:2d","hl":"en-US","gl":"US","ceid":"US:en","filter":"JISOO|Jisoo|Kim Jisoo|BLACKPINK"}', true, false, 45, null),
  ('google_news_ko', 'Google News · 지수 (KO)', 'news_rss', 'news.google.com', 'media', 'google_news_rss', '{"query":"\"블랙핑크 지수\" OR \"JISOO\" when:2d","hl":"ko","gl":"KR","ceid":"KR:ko","filter":"^(?!.*(?:\\[[^\\]]*포토[^\\]]*\\]|\\[사진\\]|\\[움짤\\]|포토엔)).*(?:JISOO|블랙핑크|BLACKPINK|BLISSOO)"}', true, false, 45, null),
  ('wb_echo', '微博 · @金智秀_KimJisooEcho', 'weibo', '@金智秀_KimJisooEcho', 'social', 'weibo_ajax', '{"uid":"3977696020","maxPages":1,"maxAgeDays":2,"includeRetweets":false}', true, false, 45, null),
  ('wb_official', '微博 · @sooyaaa_智秀（官方）', 'weibo', '@sooyaaa_智秀', 'official', 'weibo_ajax', '{"uid":"7458000931","maxPages":1,"maxAgeDays":10,"includeRetweets":true}', true, false, 60, null),
  ('wb_stardust', '微博 · @KimJisoo金智秀_StarDust', 'weibo', '@KimJisoo金智秀_StarDust', 'social', 'weibo_ajax', '{"uid":"5192675496","maxPages":1,"maxAgeDays":2,"includeRetweets":false}', true, false, 45, null),
  ('x_blissoo', 'X · @officialBLISSOO', 'x', '@officialBLISSOO', 'official', 'x_api', '{}', false, false, 15, '需要 X API v2 Bearer Token，未配置密钥前保持禁用'),
  ('ig_sooyaaa', 'Instagram · @sooyaaa__', 'instagram', '@sooyaaa__', 'social', 'instagram_graph', '{}', false, false, 30, '需要 Instagram Graph API / Business Discovery 权限与长期令牌，未配置前保持禁用'),
  ('naver_news', 'Naver News Search · 지수', 'naver', 'search.naver.com', 'media', 'naver_search', '{"query":"지수"}', false, false, 30, '需要 Naver 开放平台 Search API Client ID / Secret，未配置前保持禁用')
on conflict (id) do update set
  name = excluded.name, platform = excluded.platform, account = excluded.account,
  source_type = excluded.source_type, adapter = excluded.adapter,
  config = excluded.config,
  disabled_reason = excluded.disabled_reason;

-- ---------------------------------------------------------------------------
-- 13) 定时任务（需在 Dashboard → Database → Extensions 启用 pg_cron、pg_net）
--     先把 Edge Function 的调用密钥存进 Vault：
--       select vault.create_secret('请替换为随机长字符串', 'news_cron_secret');
--     再把下面 <project-ref> 换成你的项目 ref 后执行：
-- ---------------------------------------------------------------------------
-- select cron.schedule('jisoo-news-collect', '*/5 * * * *', $$
--   select net.http_post(
--     url := 'https://<project-ref>.supabase.co/functions/v1/collect-news',
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'news_cron_secret')
--     ),
--     body := '{"mode":"due"}'::jsonb,
--     timeout_milliseconds := 50000
--   );
-- $$);
-- 说明（V1.2.1）：每 5 分钟唤醒一次，函数内部按 news_sources.interval_minutes 判断每个来源是否到期
-- （官方 YouTube 15 分钟、官网 / 媒体 30–45 分钟、Wikipedia 1440 分钟），遵守各平台配额。
-- 若任务已经创建，可改用：select cron.alter_job((select jobid from cron.job where jobname = 'jisoo-news-collect'), '*/5 * * * *');
-- （tick 越密，15/30/45 分钟的配置越贴近实际；tick=15 分钟时 15 分钟来源实际会变成约 30 分钟一次。）

-- ---------------------------------------------------------------------------
-- 14) 设置管理员（先在 Authentication → Users 创建/邀请你的邮箱账号，然后执行）：
-- ---------------------------------------------------------------------------
-- insert into public.news_admins (user_id, email)
-- select id, email from auth.users where email = 'you@example.com'
-- on conflict (user_id) do nothing;
