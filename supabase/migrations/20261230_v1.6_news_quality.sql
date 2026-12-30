-- ============================================================================
-- JISOO ARCHIVE V1.6 · 动态质量专项（2026-12-30）
-- 状态：仅准备脚本与迁移方案，未在本地 / 生产数据库执行（需人工确认后按流程执行）
-- 内容：
--   1) news_sources 新增 tier（A/B/C/D，默认 D），按现有来源回填；官方来源打开 auto_publish
--   2) news 新增 source_tier / publisher / is_repost / event_key / pending_reason
--   3) news_references 新增 source_tier（保留所有来源链接，含被合并 / 被升级的旧主记录）
--   4) 索引：news(event_key)、news(source_tier, published_at desc)
--   5) news_admin_meta() 的来源列表增加 tier 字段（其余字段与 V1.3.1 一致）
--   6) 历史数据回填 source_tier；不改动 / 不删除任何已发布或历史归档内容
-- 幂等，可重复执行；执行后请在 Supabase 重新部署 collect-news 函数（含 news-core.mjs）
-- ============================================================================

-- 1) 来源分级 ----------------------------------------------------------------
alter table public.news_sources add column if not exists tier text;

update public.news_sources set tier = case id
  when 'yt_jisoo' then 'A'
  when 'yt_blackpink' then 'B'
  when 'blissoo_site' then 'A'
  when 'wikipedia_en' then 'C'
  when 'google_news_en' then 'D'
  when 'google_news_ko' then 'D'
  when 'wb_echo' then 'D'
  when 'wb_official' then 'A'
  when 'wb_stardust' then 'D'
  when 'x_blissoo' then 'A'
  when 'ig_sooyaaa' then 'A'
  when 'naver_news' then 'D'
  else coalesce(tier, case source_type
    when 'official' then 'A'
    when 'brand' then 'B'
    when 'media' then 'C'
    when 'reference' then 'C'
    else 'D' end)
end;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'news_sources_tier_check' and conrelid = 'public.news_sources'::regclass
  ) then
    alter table public.news_sources
      add constraint news_sources_tier_check check (tier is null or tier in ('A', 'B', 'C', 'D'));
  end if;
end $$;

-- 官方来源允许在「中文标题 + 非转帖 + 规则通过」时自动发布（A 级官方 / B 级合作方官方）
update public.news_sources set auto_publish = true where id in ('yt_jisoo', 'yt_blackpink', 'blissoo_site', 'wb_official');
update public.news_sources set auto_publish = false where id in ('wikipedia_en', 'google_news_en', 'google_news_ko', 'wb_echo', 'wb_stardust', 'naver_news');

-- 2) 动态主表新增列 ----------------------------------------------------------
alter table public.news add column if not exists source_tier text;
alter table public.news add column if not exists publisher text;          -- 真实发布媒体 / 账号名（Google News 取 RSS <source>）
alter table public.news add column if not exists is_repost boolean not null default false;
alter table public.news add column if not exists event_key text;          -- 结构化事件签名：person|type|primaryEntity|date
alter table public.news add column if not exists pending_reason text;     -- 待审核 / 转人工的具体原因（仅后台可见）

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'news_source_tier_check' and conrelid = 'public.news'::regclass
  ) then
    alter table public.news
      add constraint news_source_tier_check check (source_tier is null or source_tier in ('A', 'B', 'C', 'D'));
  end if;
end $$;

update public.news n
   set source_tier = coalesce(s.tier, case s.source_type
     when 'official' then 'A' when 'brand' then 'B' when 'media' then 'C' when 'reference' then 'C' else 'D' end)
  from public.news_sources s
 where s.id = n.source_id and n.source_tier is null;
update public.news set source_tier = 'D' where source_tier is null;

-- 3) 多来源引用 --------------------------------------------------------------
alter table public.news_references add column if not exists source_tier text;

-- 4) 索引 --------------------------------------------------------------------
create index if not exists news_event_key_idx on public.news (event_key);
create index if not exists news_tier_pub_idx on public.news (source_tier, published_at desc);

-- 5) 管理端来源列表增加 tier -------------------------------------------------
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
        'tier', tier,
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

notify pgrst, 'reload schema';

-- ============================================================================
-- 迁移方案（人工执行步骤，未自动执行）：
--   1. 备份：pg_dump -t public.news -t public.news_references -t public.news_sources > backup_pre_v16.sql
--   2. Supabase → SQL Editor 执行本文件（幂等，可重复执行）
--   3. 部署 Edge Function collect-news（含同目录 news-core.mjs）：supabase functions deploy collect-news
--   4. 触发一次 mode=moderate / force 小范围验证：D 级来源保持 pending，官方中文内容可自动发布
--   5. 回滚：列均为新增可空列，旧版函数忽略它们；如需回退，删除新增列与索引即可（不删任何行）
--      alter table public.news drop column if exists source_tier, publisher, is_repost, event_key, pending_reason;
--      alter table public.news_references drop column if exists source_tier;
--      alter table public.news_sources drop column if exists tier;
--      drop index if exists news_event_key_idx; drop index if exists news_tier_pub_idx;
--      （回滚前请先恢复旧版 news_admin_meta() 函数定义，见 supabase/schema.sql 历史版本 / git）
-- ============================================================================
