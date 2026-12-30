-- ============================================================================
-- JISOO ARCHIVE V2.0 · 已发布旧数据去重合并（2026-12-30）
-- 状态：仅准备脚本与方案，未在本地 / 生产数据库执行（需人工确认后按流程执行）
--
-- 原则（按用户要求）：
--   · 先备份：执行前创建 news / news_references / news_sources 备份表
--   · 重复记录使用「合并 + 关联 + 归档」处理，不删除任何历史数据
--   · 被合并的重复行：publish_status 改为 archived，merged_into 指向主记录，merged_at 记录时间
--   · 被合并行的原文链接写入主记录的 news_references（保留全部来源）
--   · 只处理同时满足：publish_status = 'published'、event_key 非空、同一 event_key 的多行
--   · 前置：先执行 20261230_v1.6_news_quality.sql（新增 source_tier / publisher / is_repost / event_key / pending_reason）
--   · 幂等：重复执行时 archived 行不再参与分组
--
-- 人工执行步骤：
--   1. 备份：pg_dump -t public.news -t public.news_references -t public.news_sources > backup_pre_v2_news.sql
--   2. Supabase → SQL Editor 执行 20261230_v1.6_news_quality.sql
--   3. 部署 Edge Function collect-news（含 news-core.mjs）
--   4. 先执行本文件「0) 备份表」与「1) 只读预览」确认将被合并的分组
--   5. 执行「2) 合并」与「3) 校验」
--   6. 回滚：把备份表恢复（见文末注释），不删除任何行
-- ============================================================================

-- 0) 备份表（保留执行时的快照，不覆盖已存在的备份） --------------------------
create table if not exists public.news_backup_20261230 as select * from public.news;
create table if not exists public.news_references_backup_20261230 as select * from public.news_references;

-- 新增关联列（可空，旧代码忽略）
alter table public.news add column if not exists merged_into text;
alter table public.news add column if not exists merged_at timestamptz;

-- 1) 只读预览：将被合并的重复分组（同一 event_key 下多条已发布） -----------------
-- select event_key, count(*) as rows, array_agg(id order by published_at) as ids
--   from public.news
--  where publish_status = 'published' and event_key is not null
--  group by event_key having count(*) > 1;

-- 2) 合并：主记录选择顺序 = 置顶优先 → 来源等级高 → 官方/已核实 → 更早发布（首发） ---
do $$
declare
  g record;
  v_primary text;
  r record;
begin
  for g in
    select event_key
      from public.news
     where publish_status = 'published' and event_key is not null
     group by event_key
    having count(*) > 1
  loop
    select n.id into v_primary
      from public.news n
     where n.publish_status = 'published' and n.event_key = g.event_key
     order by (n.is_featured is true) desc,
              case coalesce(n.source_tier, 'D') when 'A' then 0 when 'B' then 1 when 'C' then 2 else 3 end,
              case when n.verification_status in ('official', 'verified') then 0 else 1 end,
              n.published_at asc
     limit 1;

    for r in
      select * from public.news
       where publish_status = 'published' and event_key = g.event_key and id <> v_primary
    loop
      -- 2a) 被合并行的原文链接保留为主记录的参考来源（不重复插入；主记录自身链接除外）
      insert into public.news_references (news_id, source_platform, source_account, source_url, original_title, published_at)
      select v_primary, r.source_platform, r.source_account, r.source_url, r.original_title, r.published_at
       where r.source_url is not null and r.source_url <> ''
         and not exists (select 1 from public.news p where p.id = v_primary and p.source_url = r.source_url)
      on conflict (news_id, source_url) do nothing;

      -- 2b) 归档（不删除）：保留原行、原链接与审核字段
      update public.news
         set publish_status = 'archived',
             merged_into = v_primary,
             merged_at = now(),
             updated_at = now()
       where id = r.id;
    end loop;
  end loop;
end $$;

-- 3) 校验 ---------------------------------------------------------------------
-- select count(*) filter (where publish_status = 'published') as published,
--        count(*) filter (where publish_status = 'archived' and merged_into is not null) as merged_archived,
--        count(*) as total from public.news;

-- 回滚（不删除任何行；仅在需要时执行）：
--   update public.news n set publish_status = b.publish_status, merged_into = null, merged_at = null, updated_at = b.updated_at
--     from public.news_backup_20261230 b where b.id = n.id;
--   delete from public.news_references r using public.news_references_backup_20261230 b
--    where r.news_id = b.news_id and r.source_url = b.source_url
--      and not exists (select 1 from public.news_references_backup_20261230 x where x.news_id = r.news_id and x.source_url = r.source_url);
