-- ============================================================================
-- V1.2.2 · 新增微博信息源 @金智秀_KimJisooEcho（幂等，可重复执行）
-- 说明：
--   · 适配器 weibo_ajax 依赖 Edge Function Secret「WEIBO_COOKIE」（微博登录 Cookie 字符串）
--   · 未配置 / Cookie 失效时该来源只记录错误，不影响其它来源；默认仍需人工审核后发布
--   · 执行后请在 Supabase → Edge Functions → Secrets 写入 WEIBO_COOKIE，并重新部署 collect-news
-- ============================================================================

insert into public.news_sources (id, name, platform, account, source_type, adapter, config, enabled, auto_publish, interval_minutes, disabled_reason)
values (
  'wb_echo', '微博 · @金智秀_KimJisooEcho', 'weibo', '@金智秀_KimJisooEcho', 'social', 'weibo_ajax',
  '{"uid":"3977696020","maxPages":1,"maxAgeDays":2,"includeRetweets":true}',
  true, false, 30, null
)
on conflict (id) do update set
  name = excluded.name,
  platform = excluded.platform,
  account = excluded.account,
  source_type = excluded.source_type,
  adapter = excluded.adapter,
  config = excluded.config,
  enabled = excluded.enabled,
  auto_publish = excluded.auto_publish,
  interval_minutes = excluded.interval_minutes,
  disabled_reason = excluded.disabled_reason;

notify pgrst, 'reload schema';
