-- =========================================================
-- V1.4 动态源调整（2026-12-28）
--   · 新增官方微博 @sooyaaa_智秀（source_type=official，含转帖，近 10 天）
--   · 新增 @KimJisoo金智秀_StarDust（source_type=social，不含转帖）
--   · 收紧 @金智秀_KimJisooEcho：不抓转帖（官方微博已直接采集）、间隔 45 分钟
-- 微博噪音过滤（应援/大屏/代购/饭拍等）与跨来源去重（YouTube 链接、标题相似度）在
-- supabase/functions/collect-news/index.ts 中实现，需与函数一起部署。
-- =========================================================
insert into public.news_sources (id, name, platform, account, source_type, adapter, config, enabled, auto_publish, interval_minutes, disabled_reason) values
  ('wb_official', '微博 · @sooyaaa_智秀（官方）', 'weibo', '@sooyaaa_智秀', 'official', 'weibo_ajax', '{"uid":"7458000931","maxPages":1,"maxAgeDays":10,"includeRetweets":true}', true, false, 60, null),
  ('wb_stardust', '微博 · @KimJisoo金智秀_StarDust', 'weibo', '@KimJisoo金智秀_StarDust', 'social', 'weibo_ajax', '{"uid":"5192675496","maxPages":1,"maxAgeDays":2,"includeRetweets":false}', true, false, 45, null)
on conflict (id) do update set
  name = excluded.name, platform = excluded.platform, account = excluded.account,
  source_type = excluded.source_type, adapter = excluded.adapter,
  config = excluded.config, enabled = excluded.enabled, auto_publish = excluded.auto_publish,
  interval_minutes = excluded.interval_minutes, disabled_reason = excluded.disabled_reason;

update public.news_sources
   set config = '{"uid":"3977696020","maxPages":1,"maxAgeDays":2,"includeRetweets":false}'::jsonb,
       interval_minutes = 45
 where id = 'wb_echo';
