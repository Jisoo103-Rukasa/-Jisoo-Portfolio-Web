-- ============================================================
-- JISOO ARCHIVE V1.3.1 · 动态 AI 审核（collect-news）
-- ------------------------------------------------------------
-- 说明：
--   1) news 表新增 ai_verdict / ai_reason / ai_moderated_at 三个字段，
--      记录每条动态的机器审核结论（approve / reject / review）与理由；
--   2) 不影响历史数据：已有条目这三个字段为 NULL，后台列表仍可正常显示；
--   3) 幂等，可重复执行。
-- 审核流程（Edge Function collect-news）：
--   · 关键词限制命中（广告 / 辱骂 / 威胁 / 诈骗）→ publish_status='rejected'
--   · 含 BLACKPINK 相关关键词（或自定义人工审核词）→ 保持 pending，等人工审核
--   · AI 判定 approve → 直接发布（publish_status='published'）
--   · AI 判定 reject  → publish_status='rejected'
--   · AI 判定 review / AI 不可用 → 保持 pending，等人工审核
--   · 环境变量 NEWS_AI_MODERATE=false 可整体关闭自动发布（全部回到待审核）
-- ============================================================

alter table public.news add column if not exists ai_verdict text;
alter table public.news add column if not exists ai_reason text;
alter table public.news add column if not exists ai_moderated_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'news_ai_verdict_check'
       and conrelid = 'public.news'::regclass
  ) then
    alter table public.news
      add constraint news_ai_verdict_check
      check (ai_verdict is null or ai_verdict in ('approve', 'reject', 'review'));
  end if;
end $$;

create index if not exists news_ai_moderation_idx
  on public.news (publish_status, ai_verdict);
