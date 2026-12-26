-- ============================================================================
-- JISOO ARCHIVE V1.3 · 留言墙审核（先审后发 · 机器审核 + 人工审核）
-- 幂等：可重复执行；不删除任何历史留言（已有留言自动标记为「已发布」保持可见）
-- 前置：docs/guestbook-supabase.sql（基础表与 RPC）、supabase/schema.sql（is_news_admin / pg_cron / pg_net / Vault）
-- 配套：Edge Function「moderate-guestbook」（需要 Secrets：NEWS_CRON_SECRET / LLM_API_KEY 等，已有）
-- ============================================================================

-- 1) 新增审核字段；历史留言保持公开
do $$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'guestbook_notes' and column_name = 'status'
  ) then
    alter table public.guestbook_notes
      add column status text not null default 'pending' check (status in ('pending', 'published', 'rejected', 'archived')),
      add column ai_verdict text check (ai_verdict in ('approve', 'reject', 'review')),
      add column ai_reason text,
      add column ai_model text,
      add column reviewed_at timestamptz,
      add column reviewed_by text,
      add column review_note text;

    update public.guestbook_notes
       set status = 'published', reviewed_at = created_at, reviewed_by = 'legacy';
  end if;
end $$;

create index if not exists guestbook_notes_status_idx on public.guestbook_notes (status, created_at desc);

-- 2) 公开读取只允许「已发布」；待审核 / 已拒绝 / 已归档仅后台可见
drop policy if exists "guestbook public read" on public.guestbook_notes;
create policy "guestbook public read" on public.guestbook_notes
  for select to anon, authenticated using (status = 'published');

grant select on public.guestbook_notes to anon, authenticated;

-- 3) 发表留言：写入 pending（先审后发）
create or replace function public.guestbook_add(p_name text, p_body text, p_stamp text, p_token text)
returns public.guestbook_notes
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_body text := btrim(coalesce(p_body, ''));
  v_stamp text := left(coalesce(nullif(btrim(p_stamp), ''), '🌸'), 8);
  v_hash text;
  v_recent int;
  v_dup int;
  v_global int;
  v_note public.guestbook_notes;
begin
  if char_length(v_name) < 1 or char_length(v_name) > 16 then raise exception 'invalid_name'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 120 then raise exception 'invalid_body'; end if;
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 128 then raise exception 'invalid_token'; end if;

  v_hash := encode(digest(p_token, 'sha256'), 'hex');

  -- 防刷（全站）：每分钟最多 20 条，挡住换令牌的批量灌水
  select count(*) into v_global
    from public.guestbook_notes
   where created_at > now() - interval '1 minute';
  if v_global >= 20 then raise exception 'rate_limited'; end if;

  -- 防刷（单浏览器）：10 分钟内最多 6 条，且不允许连续重复内容
  select count(*) into v_recent
    from public.guestbook_secrets s
    join public.guestbook_notes n on n.id = s.note_id
   where s.token_hash = v_hash and n.created_at > now() - interval '10 minutes';
  if v_recent >= 6 then raise exception 'rate_limited'; end if;

  select count(*) into v_dup
    from public.guestbook_secrets s
    join public.guestbook_notes n on n.id = s.note_id
   where s.token_hash = v_hash and n.body = v_body and n.created_at > now() - interval '10 minutes';
  if v_dup > 0 then raise exception 'duplicate'; end if;

  insert into public.guestbook_notes (name, body, stamp, status)
  values (left(v_name, 16), left(v_body, 120), v_stamp, 'pending')
  returning * into v_note;

  insert into public.guestbook_secrets (note_id, token_hash) values (v_note.id, v_hash);
  return v_note;
end;
$$;

-- 4) 点赞：只能给「已发布」留言点赞
create or replace function public.guestbook_like(p_id uuid, p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_inserted int := 0;
  v_likes int;
begin
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 128 then raise exception 'invalid_token'; end if;
  if not exists (select 1 from public.guestbook_notes where id = p_id and status = 'published') then raise exception 'not_found'; end if;
  v_hash := encode(digest(p_token, 'sha256'), 'hex');

  insert into public.guestbook_likes (note_id, token_hash)
  values (p_id, v_hash)
  on conflict do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted > 0 then
    update public.guestbook_notes set likes = likes + 1 where id = p_id returning likes into v_likes;
  else
    select likes into v_likes from public.guestbook_notes where id = p_id;
  end if;
  if v_likes is null then raise exception 'not_found'; end if;
  return jsonb_build_object('likes', v_likes, 'liked', v_inserted > 0);
end;
$$;

-- 5) 本机查询自己留言的审核状态（只返回 id + status，不泄露内容）
create or replace function public.guestbook_status(p_ids uuid[])
returns table(id uuid, status text)
language sql
security definer
set search_path = public
as $$
  select n.id, n.status
    from public.guestbook_notes n
   where n.id = any(coalesce(p_ids, '{}'::uuid[]));
$$;

-- 6) 管理员 RPC（复用 news_admins 管理员身份）
create or replace function public.guestbook_admin_list(p_status text default null, p_limit int default 200, p_offset int default 0)
returns setof public.guestbook_notes
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_news_admin() then raise exception 'forbidden'; end if;
  return query
    select n.*
      from public.guestbook_notes n
     where p_status is null or n.status = p_status
     order by n.created_at desc
     limit greatest(1, least(coalesce(p_limit, 200), 500))
    offset greatest(0, coalesce(p_offset, 0));
end;
$$;

create or replace function public.guestbook_admin_update(p_id uuid, p_status text, p_note text default null)
returns public.guestbook_notes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.guestbook_notes;
  v_email text := 'admin';
begin
  if not public.is_news_admin() then raise exception 'forbidden'; end if;
  if p_status is null or p_status not in ('pending', 'published', 'rejected', 'archived') then raise exception 'invalid_status'; end if;
  if not exists (select 1 from public.guestbook_notes where id = p_id) then raise exception 'not_found'; end if;
  begin
    v_email := coalesce(nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'email', ''), 'admin');
  exception when others then
    v_email := 'admin';
  end;
  update public.guestbook_notes
     set status = p_status,
         reviewed_at = now(),
         reviewed_by = 'admin:' || v_email,
         review_note = coalesce(nullif(btrim(coalesce(p_note, '')), ''), review_note)
   where id = p_id
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.guestbook_admin_meta()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_news_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'counts', (select jsonb_build_object(
      'pending', count(*) filter (where status = 'pending'),
      'published', count(*) filter (where status = 'published'),
      'rejected', count(*) filter (where status = 'rejected'),
      'archived', count(*) filter (where status = 'archived'),
      'total', count(*)) from public.guestbook_notes),
    'ai', (select jsonb_build_object(
      'auto_published', count(*) filter (where reviewed_by like 'ai:%' and status = 'published'),
      'auto_rejected', count(*) filter (where reviewed_by like 'ai:%' and status = 'rejected'),
      'flagged', count(*) filter (where status = 'pending' and ai_verdict = 'review'),
      'unchecked', count(*) filter (where status = 'pending' and ai_verdict is null),
      'model', coalesce(max(ai_model), '')) from public.guestbook_notes)
  );
end;
$$;

-- 7) 权限
revoke all on function public.guestbook_status(uuid[]) from public;
grant execute on function public.guestbook_status(uuid[]) to anon, authenticated;
revoke all on function public.guestbook_admin_list(text, int, int) from public;
grant execute on function public.guestbook_admin_list(text, int, int) to authenticated;
revoke all on function public.guestbook_admin_update(uuid, text, text) from public;
grant execute on function public.guestbook_admin_update(uuid, text, text) to authenticated;
revoke all on function public.guestbook_admin_meta() from public;
grant execute on function public.guestbook_admin_meta() to authenticated;

-- Edge Function（service_role）审核写库所需权限
grant usage on schema public to service_role;
grant select, insert, update, delete on public.guestbook_notes, public.guestbook_secrets, public.guestbook_likes to service_role;
grant execute on all functions in schema public to service_role;

-- 8) 新留言入库后立即触发机器审核（pg_net 异步调用；失败不影响留言写入，cron 兜底）
create or replace function public.guestbook_notify_moderation()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_secret text;
begin
  if NEW.status <> 'pending' then return NEW; end if;
  begin
    select decrypted_secret into v_secret
      from vault.decrypted_secrets
     where name = 'news_cron_secret'
     limit 1;
    if v_secret is not null then
      perform net.http_post(
        url := 'https://gvjfefmgdxfmfcgjarcf.supabase.co/functions/v1/moderate-guestbook',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_secret),
        body := jsonb_build_object('mode', 'due', 'limit', 5),
        timeout_milliseconds := 8000
      );
    end if;
  exception when others then
    null;
  end;
  return NEW;
end;
$$;

drop trigger if exists guestbook_moderation_notify on public.guestbook_notes;
create trigger guestbook_moderation_notify
  after insert on public.guestbook_notes
  for each row execute function public.guestbook_notify_moderation();

-- 9) 兜底定时任务：每 2 分钟处理仍待审核且未出结果的留言
do $$
begin
  if exists (select 1 from cron.job where jobname = 'jisoo-guestbook-moderate') then
    perform cron.unschedule('jisoo-guestbook-moderate');
  end if;
end $$;

select cron.schedule('jisoo-guestbook-moderate', '*/2 * * * *', $$
  select net.http_post(
    url := 'https://gvjfefmgdxfmfcgjarcf.supabase.co/functions/v1/moderate-guestbook',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'news_cron_secret')
    ),
    body := '{"mode":"due","limit":10}'::jsonb,
    timeout_milliseconds := 50000
  );
$$);

notify pgrst, 'reload schema';
