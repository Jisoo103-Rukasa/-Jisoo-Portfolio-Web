# V1.2 智能动态采集与更新系统 · 部署与维护

本站的动态系统有两条可以**同时存在**的通道，前端会按 `云端数据库 → 静态快照 → data.js 历史资料` 的顺序自动选择，任何一层不可用都不会让页面空白：

| 通道 | 需要什么 | 谁在采集 | 审核方式 | 适合 |
| --- | --- | --- | --- | --- |
| **A. 静态快照（已默认可用）** | 只需 GitHub 仓库 | GitHub Actions（`tools/collect-news.mjs`，每 30 分钟） | 本地命令行 `--approve / --reject` 审核后提交 | 零成本、零配置，先把流程跑起来 |
| **B. 云端数据库（完整版）** | Supabase 项目 + Edge Function + pg_cron | Supabase Edge Function（`collect-news`，每 15 分钟按来源到期检查） | 网页后台 `admin-news.html`（邮箱登录、编辑、通过、拒绝、置顶、日志、手动触发） | 想随时在手机上审核、发布后立即生效 |

> 第一版**默认关闭自动发布**：`news-sources.json` 的 `autoPublishOfficial: false`、Edge Function 的 `AUTO_PUBLISH_OFFICIAL` 不设置。所有新采集条目入库状态为 `pending`（待审核），只有 `publish_status = 'published'` 才会出现在 `news.html`、首页最新 6 条与全站搜索里。

```
公开信息源 ──► 采集适配器 ──► 去重 / 合并多来源 ──► 翻译摘要（可选 LLM，失败回退原文）
                                                          │
                              ┌───────────────────────────┴───────────────────────────┐
                              ▼                                                       ▼
              Edge Function → public.news（pending）                     GitHub Actions → assets/data/news-live.json
                              │                                                       │
                      admin-news.html 审核通过                               tools/collect-news.mjs --approve
                              ▼                                                       ▼
                   Supabase RLS：仅 published 可读  ──────►  前端三级回退  ◄──────  仅 published 会显示
                                                          DB → 快照 → data.js
```

---

## 一、通道 A：静态快照（无需任何密钥）

仓库已包含：

- `news-sources.json`：信息源清单（启用 6 个 / 禁用 3 个及原因）
- `tools/collect-news.mjs`：零依赖 Node 22 采集器（YouTube RSS、BLISSOO 官网、Wikipedia、Google News RSS）
- `.github/workflows/collect-news.yml`：每 30 分钟运行一次，快照有变化才提交回 `main`
- `assets/data/news-live.json`：当前快照（已发布条目 + 待审核条目 + 来源状态 + 采集日志）

开启步骤：

1. 把改动推送到 `main`（需要站主确认）。
2. 仓库 **Settings → Actions → General → Workflow permissions** 选择 **Read and write permissions** 并保存（否则机器人无法提交快照）。
3. 打开 **Actions → Collect JISOO news (V1.2) → Run workflow**，勾选 `force` 可立即强制抓取一次。
4. 审核（两种方式任选）：
   - 命令行：`node tools/collect-news.mjs --list` 查看待审核，`--approve <id> --title "…" --summary "…" --category 音乐` 通过并提交；`--reject <id>` 拒绝。
   - 或者直接编辑 `assets/data/news-live.json` 中对应条目的 `publish_status` / `title_zh` / `summary_zh` / `category`（不推荐手改，容易破坏 JSON 格式）。
5. 提交并推送 `assets/data/news-live.json`，GitHub Pages 生效（HTML 缓存约 10 分钟）。

> 本地运行时可以走代理：`NEWS_PROXY=http://127.0.0.1:9527 node tools/collect-news.mjs --force`（Windows / 受限网络下有用；GitHub Actions 不需要）。

---

## 二、通道 B：云端数据库 + Edge Function + 定时任务

复用现有留言墙的 Supabase 项目即可（`gvjfefmgdxfmfcgjarcf`）。下面 6 步都在 Supabase 控制台或本机 CLI 完成，**不需要改前端配置**（`assets/js/news-config.js` 已填好项目 URL、publishable key、表名、RPC 名与函数地址）。

### 第 1 步：建表与函数

Supabase 控制台 → **SQL Editor → New query** → 粘贴 [`supabase/schema.sql`](schema.sql) 的全部内容 → **Run**（幂等，可重复执行）。

会创建：`news_sources`、`news`、`news_references`、`fetch_logs`、`news_reviews`、`schedule_events`、`news_admins` 七张表，`is_news_admin()`、`news_public_meta()`、`news_admin_list()`、`news_admin_sources()`、`news_admin_logs()`、`news_admin_update()` 函数，全部 RLS 策略，以及 9 个初始信息源。

### 第 2 步：创建管理员账号

1. **Authentication → Users → Add user → Create new user**：填邮箱 + 密码，勾选 **Auto Confirm User**（或之后在用户菜单里 Confirm）。
2. **SQL Editor** 执行（把邮箱换成你的）：

```sql
insert into public.news_admins (user_id, email)
select id, email from auth.users where email = 'you@example.com'
on conflict (user_id) do nothing;
```

> 只有 `news_admins` 里的账号才能审核。普通账号即使登录成功，也会看到「当前账号没有审核权限」——这是数据库函数 `is_news_admin()` 的判断，不是前端隐藏。

### 第 3 步：部署 Edge Function `collect-news`

**方式一：CLI（推荐）**

```bash
npm i -g supabase
supabase login
supabase functions deploy collect-news --project-ref gvjfefmgdxfmfcgjarcf
```

仓库里的 `supabase/config.toml` 已为 `collect-news` 设置 `verify_jwt = false`（函数自己校验 `x-cron-secret` 或管理员 JWT），CLI 部署时会自动应用。

**方式二：控制台粘贴**

**Edge Functions → Deploy a new function → Via Editor**，名称必须是 `collect-news`，把 [`functions/collect-news/index.ts`](functions/collect-news/index.ts) 全部粘贴进去 → Deploy；然后在函数设置里关闭 **Enforce JWT Verification**。

### 第 4 步：配置函数 Secrets

**Edge Functions → Manage secrets**（或 **Project Settings → Edge Functions → Secrets**）：

| 名称 | 必填 | 说明 |
| --- | --- | --- |
| `NEWS_CRON_SECRET` | 是 | 随机长字符串（如 `openssl rand -hex 32`），定时任务与手动 curl 用；**不要**写进前端或提交到仓库 |
| `AUTO_PUBLISH_OFFICIAL` | 否 | **第一版保持不设置 / `false`**。只有把它设为 `true` **并且**把对应来源的 `auto_publish` 改为 `true`，该来源的新内容才会跳过审核直接发布；第一版两处都是关闭的 |
| `LLM_API_KEY` | 否 | OpenAI 兼容接口密钥；用于把外文标题与摘要翻译成中文 |
| `LLM_BASE_URL` | 否 | 默认 `https://api.openai.com/v1`，可换 DeepSeek / 通义 / 硅基流动等兼容端点 |
| `LLM_MODEL` | 否 | 默认 `gpt-4o-mini` |

`SUPABASE_URL` 与 `SUPABASE_SERVICE_ROLE_KEY` 由平台自动注入，无需配置；`service_role` 密钥只存在于函数运行时，前端只持有 publishable key。

不配置 `LLM_*` 也能跑：新条目会保留原文标题/摘要（`translation_status = 'fallback'`），后台会显示「原文未翻译 · 发布前请改写摘要」，审核时手动填中文即可。

### 第 5 步：开启每 15 分钟的定时采集

1. **Database → Extensions** 搜索并启用 `pg_cron` 与 `pg_net`（若已启用可跳过）。
2. 把调用密钥写入 Vault（**SQL Editor**，替换成与第 4 步相同的随机串）：

```sql
select vault.create_secret('请替换为与 NEWS_CRON_SECRET 相同的随机长字符串', 'news_cron_secret');
```

3. 注册定时任务（把 `<project-ref>` 换成 `gvjfefmgdxfmfcgjarcf`）：

```sql
select cron.schedule('jisoo-news-collect', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://gvjfefmgdxfmfcgjarcf.supabase.co/functions/v1/collect-news',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'news_cron_secret')
    ),
    body := '{"mode":"due"}'::jsonb,
    timeout_milliseconds := 50000
  );
$$);
```

每 15 分钟唤醒一次，函数内部按 `news_sources.interval_minutes` 判断哪些来源到期（JISOO YouTube 15 分钟、BLACKPINK YouTube / BLISSOO 30 分钟、Google News 45 分钟、Wikipedia 1440 分钟），不会每次都全量抓取。

查看 / 修改 / 删除定时任务：

```sql
select jobid, jobname, schedule, active from cron.job;
select * from cron.job_run_details order by start_time desc limit 10;
select cron.unschedule('jisoo-news-collect');
```

### 第 6 步：验证全流程

1. 打开 `https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web/admin-news.html`（本地预览：`http://127.0.0.1:8787/admin-news.html`），用第 2 步的邮箱密码登录。
2. 「待审核」列表应出现新采集的条目；点「立即采集（到期来源）」或「强制检查全部启用来源」可手动触发 Edge Function（用管理员 JWT 鉴权，不需要 `x-cron-secret`）。
3. 打开任意一条，核对原文链接，修改中文标题 / 摘要 / 分类，点「通过并发布」。
4. 回到 `news.html` 刷新：数据源徽标变成绿色的「云端数据库 · 实时」，刚通过的条目出现在列表顶部；首页最新 6 条与全站搜索同步出现。
5. 后台「采集日志」可看到每次运行的结果（来源、发现 / 新增 / 合并、耗时、错误）；「来源状态」可看到各来源启用情况、间隔、最近检查时间与错误。
6. 命令行验证函数鉴权：

```bash
curl -X POST "https://gvjfefmgdxfmfcgjarcf.supabase.co/functions/v1/collect-news" \
  -H "Content-Type: application/json" -H "x-cron-secret: 你的NEWS_CRON_SECRET" \
  -d '{"mode":"due"}'
# 没有密钥时返回 {"error":"unauthorized"}（401）
```

---

## 三、审核流程（日常怎么用）

1. **采集**：Edge Function / GitHub Actions 定时把新内容写入 `pending`，不会直接对外。
2. **审核**（`admin-news.html` → 待审核）：
   - 看原文标题、原文摘要与原文链接，判断是否与 JISOO 相关、是否重复；
   - 改写中文标题与摘要（保留事实，不臆测；未确认的写「据报道 / 待官方确认」）；
   - 选择分类：`官方公告 / 社交媒体 / 音乐 / 影视 / 时尚 / 舞台 / 综艺 / 荣誉 / 公开行程`；
   - 可填审核备注（写入 `news_reviews` 审核日志）；
   - 「通过并发布」/「拒绝」/「归档」/「退回待审核」/「置顶」。
3. **发布**：`published` 立即出现在 `news.html`、首页最新 6 条、全站搜索（云端模式实时生效；静态快照模式需提交后生效）。
4. **置顶**：`is_featured = true` 的条目排在最前，并在卡片上显示「置顶」。
5. **纠错**：已发布的条目可以再次编辑并「保存修改」，或「归档」下架；每次操作都会写入 `news_reviews`（操作人、动作、前后快照）。
6. **多来源合并**：同一事件被多个来源报道时，采集器按标题相似度 / 链接合并为一条主记录，其余来源写入 `news_references`，前台卡片底部显示为「其他来源」。

状态机：`pending → published / rejected`，`published → archived`，`rejected / archived → pending`（退回待审核）。

---

## 四、信息源清单与未启用原因

| id | 名称 | 类型 | 状态 | 采集间隔 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `yt_jisoo` | JISOO 官方 YouTube | official | ✅ 启用 | 15 分钟 | 频道 RSS，免密钥 |
| `yt_blackpink` | BLACKPINK 官方 YouTube | official | ✅ 启用 | 30 分钟 | 仅保留标题含 JISOO / 지수 的视频 |
| `blissoo_site` | BLISSOO 官方网站 | official | ✅ 启用 | 30 分钟 | 抓取官网新闻列表页 |
| `wikipedia_en` | Wikipedia · Jisoo (EN) | reference | ✅ 启用 | 1440 分钟 | 仅作参考资料，不自动发布 |
| `google_news_en` | Google News · JISOO (EN) | media | ✅ 启用 | 45 分钟 | RSS 检索，标题过滤 JISOO |
| `google_news_ko` | Google News · 지수 (KO) | media | ✅ 启用 | 45 分钟 | RSS 检索，标题过滤 지수 / JISOO / 블랙핑크 |
| `x_blissoo` | X · @officialBLISSOO | official | ⛔ 未启用 | — | 需要 X API v2 Bearer Token（付费套餐，Basic 约 $200/月，以 X 官方定价为准），未配置前保持禁用 |
| `ig_sooyaaa` | Instagram · @sooyaaa__ | social | ⛔ 未启用 | — | 需要 Instagram Graph API / Business Discovery 权限与长期令牌（需将账号转为专业账号并关联 Facebook 主页、通过应用审核），未配置前保持禁用 |
| `naver_news` | Naver News Search · 지수 | media | ⛔ 未启用 | — | 需要 Naver 开放平台 Search API 的 Client ID / Secret（个人可免费申请，需实名验证），未配置前保持禁用 |

启用一个已禁用的来源需要两步：在 Supabase `news_sources` 把 `enabled` 改为 `true`（并同步 `news-sources.json`），以及在 Edge Function 里补上对应适配器（`x_api` / `instagram_graph` / `naver_search` 目前只有占位，调用会明确返回「未启用」而不是静默失败）和密钥。X / Instagram 的登录墙无法也不应绕过；在拿到官方 API 权限前，页面「社交媒体」分类为空是如实反映，不会伪造内容。

---

## 五、费用

| 项目 | 费用 | 说明 |
| --- | --- | --- |
| GitHub Pages | 免费 | 公开仓库静态托管 |
| GitHub Actions | 免费 | 公开仓库标准 runner 不计分钟数；每 30 分钟一次，每次约 10–30 秒 |
| Supabase Free | 免费 | 500 MB 数据库、每月 50 万次 Edge Function 调用、5 GB 出网；每 15 分钟一次 cron 约 8.6 万次/月，远低于额度。**注意**：Free 项目连续 7 天无活动会被暂停，cron 本身会产生活动，可避免暂停 |
| Supabase Pro（可选） | 约 $25/月 | 需要更高配额、每日备份或项目不被暂停时再考虑 |
| LLM 翻译（可选） | 按量，通常每月 < $1 | 以 `gpt-4o-mini` 为例：每天新增约 20–60 条、每条几百 token；不配置则回退原文，费用为 0 |
| X API | 付费 | Basic 约 $200/月（以官方为准），个人站建议保持禁用 |
| Naver Search API | 免费 | 需申请 Client ID / Secret |
| Instagram Graph API | 免费 | 需专业账号、关联主页并通过审核 |

---

## 六、排错

| 现象 | 原因与处理 |
| --- | --- |
| `news.html` 徽标显示「静态快照」 | 云端表未建、函数未部署或网络不可达，前端自动回退。先执行 `schema.sql`，再看浏览器 Network 里 `rpc/news_public_meta` 的返回 |
| 徽标显示「本地历史资料」 | 快照也读取失败（如直接 `file://` 打开页面），用本地静态服务器或线上访问即可 |
| 后台登录后提示「当前账号没有审核权限」 | 该账号未加入 `news_admins`，执行第 2 步的 SQL |
| 后台提示「数据库函数还不存在」 | `schema.sql` 未执行或未执行完；执行后在 SQL Editor 运行 `notify pgrst, 'reload schema';` |
| 手动采集提示「Edge Function 尚未部署」 | 执行第 3 步；确认函数名是 `collect-news` |
| 定时任务没有日志 | 未启用 `pg_cron` / `pg_net`；Vault 里的 `news_cron_secret` 与 `NEWS_CRON_SECRET` 不一致；查看 `cron.job_run_details` 与 `net._http_response` |
| 审核通过后页面没变化 | 云端模式：确认条目 `publish_status = 'published'`，强制刷新页面（HTML 缓存约 10 分钟）；静态模式：需要提交 `news-live.json` |
| 某来源一直报错 | 后台「来源状态」或「采集日志」会显示具体错误；YouTube RSS / Google News RSS 偶尔限流，下个周期会重试 |
| 摘要显示英文原文 | 未配置 LLM 或翻译失败（回退原文），审核时在后台改写中文摘要即可 |

---

## 七、安全说明

- 前端 `assets/js/news-config.js` 只包含项目 URL 与 **publishable key**（公开密钥），没有任何写权限；`service_role` 只存在于 Edge Function 运行时环境变量。
- 访客（anon）对 `news` 只能 `SELECT` 且 RLS 限定 `publish_status = 'published'`；`news_references` 同理；`news_sources / fetch_logs / news_reviews / schedule_events / news_admins` 不对访客开放任何权限。
- 所有写操作走 `SECURITY DEFINER` 函数，函数开头强制 `is_news_admin()`；Edge Function 只接受 `x-cron-secret` 或管理员 JWT。
- `admin-news.html` 带 `noindex,nofollow`，不加入站点导航与搜索索引；会话令牌只存在该页面来源的 `localStorage`，退出登录即清除。
- 密钥轮换：修改 Edge Function Secrets 的 `NEWS_CRON_SECRET` 后，同步 `select vault.update_secret((select id from vault.secrets where name = 'news_cron_secret'), '新随机串');`。
