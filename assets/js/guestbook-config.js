/* =========================================================
   JISOO ARCHIVE — 云端留言墙配置（公开信息，可安全提交到仓库）
   ---------------------------------------------------------
   留言墙使用 Supabase（无服务器 Postgres）做匿名共享存储，不需要访客登录，
   也不需要在 GitHub Pages 上跑任何后端。

   开启步骤（约 3 分钟，详见 README「云端留言墙」）：
     1. 打开 https://supabase.com 注册并新建一个免费项目；
     2. 左侧 SQL Editor → New query → 粘贴 docs/guestbook-supabase.sql 的全部内容 → Run；
     3. 左侧 Project Settings（齿轮）→ API Keys，复制 Publishable key（新版以 sb_publishable_ 开头）
        或 Legacy anon public key（旧版以 eyJ 开头）→ 填到下面 anonKey；
        Project URL（https://xxxx.supabase.co）在 Project Settings → Data API 或顶部 Connect 里 → 填到 url；
     4. 保存、提交、推送，GitHub Pages 自动生效。

   两种公开密钥都支持：sb_publishable_... 只通过 apikey 请求头发送；eyJ... 旧版 anon key 同时带
   apikey 与 Authorization。切勿填写 sb_secret_... / service_role 密钥（拥有全部权限，前端代码里会被拒绝）。
   它们只能做 RLS / RPC 允许的事，真正的写入校验（长度、频率、去重、删除令牌）都在数据库函数里完成。
   留空时留言墙会以「本地演示模式」运行（只在当前浏览器保存，界面会明确标注）。
   ========================================================= */
window.JISOO_GUESTBOOK = {
  provider: 'supabase',
  url: 'https://gvjfefmgdxfmfcgjarcf.supabase.co',   // 项目 URL（也兼容粘贴 .../rest/v1/ 形式）
  anonKey: 'sb_publishable_ktjV_H_JqlLRk4iW7mg4hA_SS7hZx54',   // Publishable key（可公开）
  table: 'guestbook_notes',
  rpc: {
    add: 'guestbook_add',
    like: 'guestbook_like',
    remove: 'guestbook_delete',
    status: 'guestbook_status'
  },
  limit: 120      // 一次最多读取多少条最新留言（1–200）
};
