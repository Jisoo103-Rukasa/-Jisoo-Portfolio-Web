/* =========================================================
   JISOO ARCHIVE V1.2 — 智能动态系统前端配置（全部为公开信息）
   ---------------------------------------------------------
   · 复用现有 Supabase 项目（与留言墙同一项目）；这里只放 anon/publishable key，
     真正的写入权限由数据库 RLS 与 Edge Function（service role，仅存于服务端）控制。
   · 未建表 / 未部署函数 / 网络异常时，前端会自动回退到
     assets/data/news-live.json（由 GitHub Actions 定时采集生成）→ data.js 历史资料。
   ========================================================= */
window.JISOO_NEWS = {
  version: '1.2.1',
  supabase: {
    url: 'https://gvjfefmgdxfmfcgjarcf.supabase.co',
    anonKey: 'sb_publishable_ktjV_H_JqlLRk4iW7mg4hA_SS7hZx54'
  },
  tables: {
    news: 'news',
    references: 'news_references',
    sources: 'news_sources',
    logs: 'fetch_logs',
    admins: 'news_admins',
    reviews: 'news_reviews'
  },
  rpc: {
    meta: 'news_public_meta',
    adminList: 'news_admin_list',
    adminUpdate: 'news_admin_update',
    adminLogs: 'news_admin_logs',
    adminSources: 'news_admin_sources',
    adminMeta: 'news_admin_meta',
    gbAdminList: 'guestbook_admin_list',
    gbAdminUpdate: 'guestbook_admin_update',
    gbAdminMeta: 'guestbook_admin_meta'
  },
  functionUrl: 'https://gvjfefmgdxfmfcgjarcf.supabase.co/functions/v1/collect-news',
  gbFunctionUrl: 'https://gvjfefmgdxfmfcgjarcf.supabase.co/functions/v1/moderate-guestbook',
  staticFeed: 'assets/data/news-live.json',
  pageSize: 12,
  // 第一版默认关闭自动对外发布：即使 Edge Function 配置了 AUTO_PUBLISH_OFFICIAL=true，
  // 这里也只是前端展示提示，不参与发布决策；审核通过后才会出现在页面。
  autoPublishOfficial: false
};
