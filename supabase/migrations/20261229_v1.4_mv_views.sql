-- =========================================================
-- V1.4 MV 播放量统计（2026-12-29）
--   · mv_views：每支 MV 一行（id = MV 的 id，如 click / addicted / flower …），views 为累计播放次数
--   · mv_view_hit(p_id)：匿名访客可调用，原子 +1 并返回最新值（前端每个会话每支 MV 只调用一次）
--   · 仅允许公开读取；写入只通过 RPC（service definer），不能直接改表
-- =========================================================
create table if not exists public.mv_views (
  id text primary key,
  views bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.mv_views enable row level security;

revoke all on public.mv_views from public, anon, authenticated;
grant select on public.mv_views to anon, authenticated;

drop policy if exists "mv views public read" on public.mv_views;
create policy "mv views public read" on public.mv_views
  for select to anon, authenticated using (true);

create or replace function public.mv_view_hit(p_id text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare v bigint;
begin
  if p_id is null or length(p_id) > 48 or p_id !~ '^[a-z0-9][a-z0-9-]*$' then
    raise exception 'bad mv id';
  end if;
  insert into public.mv_views (id, views, updated_at) values (p_id, 1, now())
  on conflict (id) do update set views = public.mv_views.views + 1, updated_at = now()
  returning views into v;
  return v;
end;
$$;

revoke all on function public.mv_view_hit(text) from public;
grant execute on function public.mv_view_hit(text) to anon, authenticated;
