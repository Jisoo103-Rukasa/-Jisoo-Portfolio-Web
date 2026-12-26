-- ============================================================================
-- JISOO ARCHIVE V1.2.1 · 增量迁移（可重复执行；不删除任何数据）
-- 用法：Supabase 控制台 → SQL Editor → 粘贴全部 → Run
-- 内容：
--   1) news.reviewed_at（人工审核时间）、news_sources.failure_count / last_failure_at（失败统计）
--   2) news_public_meta() 精简为只返回 last_published_at / published_count
--   3) 新增 news_admin_meta()（仅管理员：检查/发布/审核时间、来源状态、cron 任务）
--   4) news_admin_update() 写入 reviewed_at = now()
--   5) 定时任务 tick 由每 15 分钟改为每 5 分钟（让 15/30/45 分钟的来源间隔真正生效）
--   6) 回填历史 reviewed_at（取 news_reviews 最近一次审核时间）
-- ============================================================================

-- 1) 新增列 -----------------------------------------------------------------
alter table public.news add column if not exists reviewed_at timestamptz;
alter table public.news_sources add column if not exists last_failure_at timestamptz;
alter table public.news_sources add column if not exists failure_count integer not null default 0;

-- 2) 前台公开元信息（最小化）--------------------------------------------------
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

-- 3) 管理端运行状态总览 -------------------------------------------------------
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

-- 4) 审核写入 reviewed_at -----------------------------------------------------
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

revoke all on function public.news_admin_update(uuid, text, text, text, text[], text, boolean, text) from public;
grant execute on function public.news_admin_update(uuid, text, text, text, text[], text, boolean, text) to authenticated;

-- 5) 定时任务 tick：*/15 → */5 -------------------------------------------------
do $$
declare v_job bigint;
begin
  select jobid into v_job from cron.job where jobname = 'jisoo-news-collect';
  if v_job is not null then
    perform cron.alter_job(v_job, '*/5 * * * *');
  end if;
end $$;

-- 6) 回填 reviewed_at ---------------------------------------------------------
update public.news n
   set reviewed_at = r.last_at
  from (select news_id, max(created_at) as last_at from public.news_reviews group by news_id) r
 where r.news_id = n.id and n.reviewed_at is null;

-- 7) 让 PostgREST 立即识别新函数 / 新列 ----------------------------------------
notify pgrst, 'reload schema';
