/* =========================================================
   JISOO ARCHIVE — 云端留言墙配置（公开信息，可安全提交到仓库）
   ---------------------------------------------------------
   留言墙使用 Supabase（无服务器 Postgres）做匿名共享存储，不需要访客登录，
   也不需要在 GitHub Pages 上跑任何后端。

   开启步骤（约 3 分钟，详见 README「云端留言墙」）：
     1. 打开 https://supabase.com 注册并新建一个免费项目；
     2. 左侧 SQL Editor → New query → 粘贴 docs/guestbook-supabase.sql 的全部内容 → Run；
     3. 左侧 Project Settings → API：
          · Project URL  → 填到下面 url
          · anon public key → 填到下面 anonKey
     4. 保存、提交、推送，GitHub Pages 自动生效。

   anon key 是 Supabase 设计为可公开的客户端密钥：它只能做 RLS / RPC 允许的事，
   真正的写入校验（长度、频率、去重、删除令牌）都在数据库函数里完成。
   留空时留言墙会以「本地演示模式」运行（只在当前浏览器保存，界面会明确标注）。
   ========================================================= */
window.JISOO_GUESTBOOK = {
  provider: 'supabase',
  url: '',        // 例：'https://abcdefghijklmn.supabase.co'
  anonKey: '',    // 例：'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  table: 'guestbook_notes',
  rpc: {
    add: 'guestbook_add',
    like: 'guestbook_like',
    remove: 'guestbook_delete'
  },
  limit: 120      // 一次最多读取多少条最新留言（1–200）
};
