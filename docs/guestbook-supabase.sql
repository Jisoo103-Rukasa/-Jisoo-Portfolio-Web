-- 注意：V1.3 起留言墙启用「先审后发」，执行完本脚本后请再执行
-- supabase/migrations/20261227_v1.3_guestbook_moderation.sql（新增审核字段 / 机器审核触发器 / 管理员 RPC）。
--
-- ============================================================
-- JISOO ARCHIVE · 匿名留言墙（Supabase / PostgreSQL）
-- 用法：Supabase 控制台 → SQL Editor → New query → 粘贴全部 → Run
-- 脚本可重复执行（幂等）。
--
-- 设计要点：
--   · 访客无需登录：前端只带 anon public key 访问 PostgREST；
--   · 主表只开放 SELECT，所有写入都走 SECURITY DEFINER 函数；
--   · 删除凭据只保存匿名令牌的 SHA-256（存在独立表，前端读不到）；
--   · 同一令牌对同一条留言只能点一次赞；10 分钟内最多发 6 条、不可重复。
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

-- 1) 留言主表：只有公开可读的列，不含任何凭据
create table if not exists public.guestbook_notes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 16),
  body text not null check (char_length(btrim(body)) between 1 and 120),
  stamp text not null default '🌸' check (char_length(stamp) between 1 and 8),
  likes integer not null default 0 check (likes >= 0),
  created_at timestamptz not null default now()
);
create index if not exists guestbook_notes_created_at_idx on public.guestbook_notes (created_at desc);

-- 2) 删除凭据：只保存匿名令牌的 SHA-256
create table if not exists public.guestbook_secrets (
  note_id uuid primary key references public.guestbook_notes(id) on delete cascade,
  token_hash text not null
);
create index if not exists guestbook_secrets_token_idx on public.guestbook_secrets (token_hash);

-- 3) 点赞去重：同一匿名令牌对同一条留言只能点一次
create table if not exists public.guestbook_likes (
  note_id uuid not null references public.guestbook_notes(id) on delete cascade,
  token_hash text not null,
  created_at timestamptz not null default now(),
  primary key (note_id, token_hash)
);

-- 4) 行级安全：主表只允许匿名 SELECT；写操作全部走下面的 RPC
alter table public.guestbook_notes enable row level security;
alter table public.guestbook_secrets enable row level security;
alter table public.guestbook_likes enable row level security;

revoke all on public.guestbook_notes from anon, authenticated;
revoke all on public.guestbook_secrets from anon, authenticated;
revoke all on public.guestbook_likes from anon, authenticated;
grant select on public.guestbook_notes to anon, authenticated;

drop policy if exists "guestbook public read" on public.guestbook_notes;
create policy "guestbook public read" on public.guestbook_notes
  for select to anon, authenticated using (true);

-- 5) 发表留言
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

  insert into public.guestbook_notes (name, body, stamp)
  values (left(v_name, 16), left(v_body, 120), v_stamp)
  returning * into v_note;

  insert into public.guestbook_secrets (note_id, token_hash) values (v_note.id, v_hash);
  return v_note;
end;
$$;

-- 6) 点赞（幂等：同一令牌只会计一次）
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
  if not exists (select 1 from public.guestbook_notes where id = p_id) then raise exception 'not_found'; end if;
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

-- 7) 删除自己的留言（凭本机匿名令牌）
create or replace function public.guestbook_delete(p_id uuid, p_token text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_deleted int := 0;
begin
  if p_token is null or char_length(p_token) < 16 then return false; end if;
  v_hash := encode(digest(p_token, 'sha256'), 'hex');
  delete from public.guestbook_notes n
   using public.guestbook_secrets s
   where n.id = s.note_id and n.id = p_id and s.token_hash = v_hash;
  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

-- 8) 权限：只把三个 RPC 开放给匿名访客
revoke all on function public.guestbook_add(text, text, text, text) from public;
revoke all on function public.guestbook_like(uuid, text) from public;
revoke all on function public.guestbook_delete(uuid, text) from public;
grant execute on function public.guestbook_add(text, text, text, text) to anon, authenticated;
grant execute on function public.guestbook_like(uuid, text) to anon, authenticated;
grant execute on function public.guestbook_delete(uuid, text) to anon, authenticated;

-- 9) PostgREST 读取 schema 所需权限（默认已有，这里显式确认）
grant usage on schema public to anon, authenticated;

-- 10) 让 PostgREST 立刻刷新 schema 缓存，新函数马上可用
notify pgrst, 'reload schema';
