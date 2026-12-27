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
| `YOUTUBE_API_KEY` | 否（推荐） | YouTube Data API v3 密钥；配置后 YouTube 来源优先走官方 Data API（`playlistItems.list`，每次 1 配额单位，免费额度 10,000/天），RSS 仅作降级。RSS 被 YouTube 限流（503）时仍可正常采集 |
| `GUESTBOOK_AUTO_APPROVE` | 否 | 留言机器审核自动通过开关；默认 `true`（AI 判断安全的留言自动公开）；设为 `false` 后所有留言都保持待审核，AI 只给建议、全部等人工审核 |
| `WEIBO_COOKIE` | 是（微博来源） | 已登录微博（weibo.com）的 Cookie 字符串，用于抓取微博用户时间线 `/ajax/statuses/mymblog`。未配置或过期时仅微博来源报错，不影响其它来源；更新方法见 8.8 |

`SUPABASE_URL` 与 `SUPABASE_SERVICE_ROLE_KEY` 由平台自动注入，无需配置；`service_role` 密钥只存在于函数运行时，前端只持有 publishable key。

不配置 `LLM_*` 也能跑：新条目会保留原文标题/摘要（`translation_status = 'fallback'`），后台会显示「原文未翻译 · 发布前请改写摘要」，审核时手动填中文即可。

### 第 5 步：开启定时采集（V1.2.1 起推荐每 5 分钟一次 tick）

1. **Database → Extensions** 搜索并启用 `pg_cron` 与 `pg_net`（若已启用可跳过）。
2. 把调用密钥写入 Vault（**SQL Editor**，替换成与第 4 步相同的随机串）：

```sql
select vault.create_secret('请替换为与 NEWS_CRON_SECRET 相同的随机长字符串', 'news_cron_secret');
```

3. 注册定时任务（把 `<project-ref>` 换成 `gvjfefmgdxfmfcgjarcf`）：

```sql
select cron.schedule('jisoo-news-collect', '*/5 * * * *', $$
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

每 5 分钟唤醒一次，函数内部按 `news_sources.interval_minutes` 判断哪些来源到期（JISOO YouTube 15 分钟、BLACKPINK YouTube / BLISSOO 30 分钟、Google News 45 分钟、Wikipedia 1440 分钟），不会每次都全量抓取。

> **为什么从 15 分钟改成 5 分钟 tick**：tick 间隔等于来源间隔时，只要上次检查落在 tick 之后几秒，下一次 tick 就会因「差几秒未到期」被跳过，15 分钟来源实际变成约 30 分钟一次。已有任务用下面的语句改期（V1.2.1 迁移脚本已包含）：
> ```sql
> select cron.alter_job((select jobid from cron.job where jobname = 'jisoo-news-collect'), '*/5 * * * *');
> ```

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
| Supabase Free | 免费 | 500 MB 数据库、每月 50 万次 Edge Function 调用、5 GB 出网；每 5 分钟一次 cron 约 26 万次/月，仍在 50 万次额度内（每次 tick 仅 1 次函数调用，且未到期来源直接跳过）。**注意**：Free 项目连续 7 天无活动会被暂停，cron 本身会产生活动，可避免暂停 |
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

---

## 八、V1.2.1 变更（2026-12-26）

### 8.1 需要执行的部署步骤

1. **数据库迁移**：SQL Editor 执行 [`migrations/20261226_v1.2.1.sql`](migrations/20261226_v1.2.1.sql)（幂等、不删数据）：
   - `news.reviewed_at`（人工审核时间）、`news_sources.failure_count` / `last_failure_at`（失败统计）
   - `news_public_meta()` 精简为只返回 `last_published_at` / `published_count`（不再向访客暴露来源状态、检查时间、错误信息）
   - 新增 `news_admin_meta()`（仅管理员：检查 / 发布 / 审核时间、各来源失败统计、cron 任务）
   - `news_admin_update()` 写入 `reviewed_at`
   - 定时任务 tick 从 `*/15` 改为 `*/5`（让 15 / 30 / 45 分钟的来源间隔真正生效）
2. **重新部署 Edge Function**：`supabase functions deploy collect-news --project-ref gvjfefmgdxfmfcgjarcf`（或在控制台粘贴 `functions/collect-news/index.ts`）。新版本包含：
   - `httpText` 指数退避重试（429 / 408 / 5xx / 网络错误；约 600ms → 1500ms → 3600ms，支持 `Retry-After`，上限 8 秒）
   - YouTube 频道 RSS 失败时自动改用同一频道的「上传列表」官方 RSS（`channel_id=UC…` → `playlist_id=UU…`），两路都带重试
   - 来源成功时清零 `failure_count`、刷新 `last_success_at`；失败时 `failure_count+1`、记录 `last_failure_at`，日志写入「连续失败 N 次」
   - 新列尚未迁移时自动退回旧字段更新，不会把来源误标为失败
   - 失败日志只把「连续失败 N 次」写进 `message`（`fetch_logs` 没有 `failure_count` 列，避免日志行插入失败）
   - 配置 `YOUTUBE_API_KEY` 后 YouTube 来源优先走官方 Data API v3，失败退回 RSS
   - 已于 2026-12-26 12:39–12:44 在项目 `gvjfefmgdxfmfcgjarcf` 执行迁移并部署（当前函数版本 v7，cron 已为 `*/5`）
3. **前端**：无需配置，随仓库更新生效。

### 8.2 时间字段口径（前端与后台统一）

| 字段 | 含义 | 用在哪里 |
| --- | --- | --- |
| `published_at` | 原文发布时间（来源平台给出的时间） | 卡片「发布时间（北京 / 韩国）」；动态页「最近更新」= 已发布内容里最大的 `published_at` |
| `fetched_at` | 采集入库时间 | 仅管理后台卡片 |
| `reviewed_at` | 最近一次人工审核 / 编辑时间 | 仅管理后台卡片与「运行状态」 |
| `updated_at` | 数据库行最近修改时间 | 仅管理后台卡片 |
| `last_checked_at` / `last_success_at` / `last_failure_at` / `failure_count` | 来源检查 / 最近成功 / 最近失败 / 连续失败次数 | 仅管理后台「运行状态」「来源状态」 |

> V1.2.0 的「最近内容更新时间」用的是 `greatest(max(published_at), max(updated_at))`，审核动作会让它变成审核时间（例如 11:50），与首条新闻发布时间（05:56）不一致；V1.2.1 起改为只取 `published_at`，审核时间单独在后台显示。

### 8.3 前端实时更新（`assets/js/app.js` → `NW` 模块）

- 首次加载：`db → 静态快照 → data.js` 三级回退；刷新失败时**保留现有内容**，不降级覆盖。
- 自动检查：页面可见时每 **4 分钟** 一次轻量检查（只调用 `news_public_meta` 比较 `last_published_at` / `published_count`，有变化才重新拉列表）；切回标签页（`visibilitychange`，距上次检查 ≥45 秒）与网络恢复（`online`）也会检查；定时器单例，不重复创建。
- 手动刷新：动态页状态栏右侧「刷新」按钮；有新内容时显示「✿ 刚刚更新：新增 N 条动态」轻量提示（12 秒自动收起，可点「知道了」）。
- 不整页刷新：只重绘动态区，保留分类 / 来源 / 时间 / 关键词筛选与滚动位置；按 id 去重，不重复添加。
- 分享：每张卡片右下角「分享」；触屏设备调用系统分享面板，桌面复制 `news.html#nw-<id>` 链接（打开后自动定位并高亮该卡片）。

### 8.4 后台（`admin-news.html`）

- 登录页只保留：Logo、动态管理中心、仅限授权管理员访问、邮箱、密码、登录、返回网站（所有部署 / SQL / 表结构说明已移出公开页面）。
- 新增「运行状态」页：采集通道（Supabase Cron → Edge Function）、最近检查 / 最近定时采集 / 最近内容发布 / 最近人工审核、自动发布开关状态、各状态数量、启用来源数、每个来源的最近检查 / 最近成功 / 连续失败 / 最近内容 / 错误、最近 10 条采集日志。
- 待审核卡片标注：发布（原文）、采集、审核、修改时间。
- `news_admin_meta` 尚未创建时自动降级为 `sources + logs + list` 拼出的视图，并提示执行迁移。

### 8.5 未启用来源的申请指南（保持禁用，配置前不会产生任何调用或费用）

| 来源 | 官方 API | 申请地址 | 账号要求 | 所需权限 | 费用 | 环境变量（Secrets） | 配置位置 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| X · @officialBLISSOO | X API v2（`GET /2/users/:id/tweets`） | <https://developer.x.com> | X 账号 + 开发者账号（Project / App） | App-only Bearer Token，读取公开帖子 | Free 套餐基本只能写、读取额度极低；读取需 **Basic 付费套餐（约 $200/月，以官方为准）** | `X_BEARER_TOKEN` | `news_sources.config`（`x_blissoo`）填 `userId`；Secrets 写 Token；把 `enabled` 改 `true`；同步 `news-sources.json`；补 `x_api` 适配器（当前仅占位） |
| Instagram · @sooyaaa__ | Instagram API（Graph API · Business Discovery） | <https://developers.facebook.com> | Instagram **专业账号**（Business / Creator）+ 关联的 Facebook 主页 + Meta 开发者应用 | `instagram_basic`、`pages_show_list`、`pages_read_engagement`（或 Instagram Login 版 `instagram_business_basic`）；对外查询他人账号需通过应用审核 | 免费 | `IG_ACCESS_TOKEN`、`IG_BUSINESS_ACCOUNT_ID` | `news_sources.config`（`ig_sooyaaa`）填 `igUserId`；Secrets 写令牌；`enabled=true`；补 `instagram_graph` 适配器（当前仅占位） |
| Naver News Search · 지수 | Naver 开放平台 搜索 API（`/v1/search/news.json`） | <https://developers.naver.com> | Naver 账号（实名验证） | 应用注册时勾选「검색（搜索）」，获取 Client ID / Client Secret | 免费（每日 25,000 次） | `NAVER_CLIENT_ID`、`NAVER_CLIENT_SECRET` | `news_sources.config`（`naver_news`，已含 `{"query":"지수"}`）；Secrets 写 ID/Secret；`enabled=true`；补 `naver_search` 适配器（当前仅占位） |

**申请完成后的配置与测试方法**

1. 在 Supabase → Edge Functions → Secrets 写入上表的环境变量；本地调试可写进 `tools/collect-news.mjs` 读取的进程环境变量（不要提交到仓库）。
2. 在 `supabase/functions/collect-news/index.ts` 的 `ADAPTERS` 中实现对应适配器（返回统一的 `RawItem[]`），本地用 `node --experimental-strip-types` 或 `deno check` 通过后重新部署。
3. 在 SQL Editor 把对应来源 `enabled` 改为 `true`、补全 `config`，并在 `news-sources.json` 同步（静态快照通道）。
4. 后台 →「运行状态」→ 点「立即采集（到期来源）」，或直接 curl 测试：

```bash
# Naver（免费，申请后即可测）
curl -s "https://openapi.naver.com/v1/search/news.json?query=%EC%A7%80%EC%88%98&sort=date&display=5" \
  -H "X-Naver-Client-Id: $NAVER_CLIENT_ID" -H "X-Naver-Client-Secret: $NAVER_CLIENT_SECRET"

# X（需要 Bearer Token；先查 user id，再读时间线）
curl -s "https://api.x.com/2/users/by/username/officialBLISSOO" -H "Authorization: Bearer $X_BEARER_TOKEN"
curl -s "https://api.x.com/2/users/<id>/tweets?max_results=5&exclude=retweets" -H "Authorization: Bearer $X_BEARER_TOKEN"

# Instagram Graph API（Business Discovery）
curl -s "https://graph.facebook.com/v21.0/<你的IG专业账号ID>?fields=business_discovery.username(sooyaaa__){media{caption,permalink,timestamp,media_type}}&access_token=$IG_ACCESS_TOKEN"
```

> 未配置授权前，这三个来源保持 `enabled=false`；`collect-news` 遇到占位适配器会返回明确错误「adapter x_api 未启用」，不会伪造已接入状态，也不会产生任何付费调用。

### 8.6 YouTube RSS 503 的处理与 YouTube Data API 评估

- **已实施（代码已编写，需重新部署函数后生效）**：指数退避重试 + 频道 RSS 失败自动切到同一频道的上传列表 RSS（`UU…`）+ 失败次数 / 最近成功时间统计。两个 RSS 都是 YouTube 官方公开 feed，不绕过任何限制。
- **官方 Data API 适配器（代码已编写并部署，等待密钥）**：`playlistItems.list`（`part=snippet,contentDetails&playlistId=UU…`，每次 1 配额单位，返回标题 / 描述 / 实际发布时间 / 封面），免费配额 10,000 单位/天，按 15 分钟采集一次、两个频道每天约 192 单位，远低于额度。配置步骤：Google Cloud 控制台新建项目 → 启用 **YouTube Data API v3** → 「凭据」创建 **API 密钥**（建议限制只能调用 YouTube Data API v3）→ Supabase Edge Functions Secrets 写入 `YOUTUBE_API_KEY`。配置后函数自动优先使用 Data API，失败再退回 RSS，无需改代码或重新部署。测试：`curl "https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=UURE-097LGtx_Zo7LrHvkycA&maxResults=3&key=$YOUTUBE_API_KEY"`。
- **实测（2026-12-26 12:40–12:41）**：YouTube RSS 对两个频道（频道 RSS 与上传列表 RSS）均返回 503，本机走代理同样 503，判断为 YouTube 侧限流；`yt_jisoo` 连续失败 2 次已记入 `failure_count` / `last_failure_at`，最近成功时间保持 12:15。配置 `YOUTUBE_API_KEY` 即可绕开 RSS 限流（仍是官方接口）。
- 503 属于 YouTube RSS 的偶发限流：12:15 的定时任务中 `yt_jisoo` 成功、`yt_blackpink` 503；12:20 前后 `yt_blackpink` 仍未成功，下一次到期会自动重试并累计失败次数。

### 8.7 AI 翻译与「AI 补译」（V1.2.1 起）

- 采集时：`collect-news` 对**新入库**条目调用 LLM（OpenAI 兼容 `/chat/completions`，`response_format: json_object`），成功写入 `title_zh` / `summary_zh` / `category` / `tags`，并记 `translation_status = 'ai'`、`ai_model`；未配置或调用失败则回退原文（`fallback`），条目仍进「待审核」。
- 每个来源每次运行最多调用 8 次 LLM，避免超出 Edge Function 时限。
- **AI 补译**：后台「待审核」上方按钮「AI 补译待审核（最多 10 条）」，或直接调用函数：
  ```bash
  curl -X POST "https://gvjfefmgdxfmfcgjarcf.supabase.co/functions/v1/collect-news" \
    -H "Content-Type: application/json" -H "x-cron-secret: $NEWS_CRON_SECRET" \
    -d '{"mode":"translate","limit":10}'
  ```
  只处理 `publish_status = 'pending' AND translation_status = 'fallback'` 的条目，只改写中文标题 / 摘要 / 分类 / 标签并标记为 `ai`，**不改变发布状态、不写 `reviewed_at`**；未配置 `LLM_API_KEY` 时返回 400 `{"error":"llm_not_configured"}`。
- **Gemini 配置**（Google AI Studio 密钥）：`LLM_API_KEY=<密钥>`、`LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`、`LLM_MODEL=gemini-3.1-flash-lite`（2026-12 实测：`gemini-2.5-flash` / `gemini-2.0-flash` 已对新用户下线，返回 404；`gemini-3.1-flash-lite`、`gemini-3-flash-preview`、`gemini-flash-lite-latest` 可用，均支持 `response_format: json_object`）。
  - 注意：Google Cloud 的 API 密钥若设置了「API 限制」，必须在允许列表里加入 **Generative Language API**（或改为不限制），否则会返回 `403 API_KEY_SERVICE_BLOCKED` / `PERMISSION_DENIED`；用 <https://aistudio.google.com/apikey> 直接创建的 Gemini 密钥默认即可用。YouTube 用的密钥可以继续只限制 YouTube Data API v3，两个用途分开更安全。
- **DeepSeek / OpenAI**：`LLM_API_KEY=<key>`，DeepSeek 另设 `LLM_BASE_URL=https://api.deepseek.com/v1`、`LLM_MODEL=deepseek-chat`；OpenAI 无需设 Base URL，模型如 `gpt-4o-mini`。

- **当前状态（2026-12-26 13:35）**：已配置 `LLM_API_KEY`（Gemini，模型 `gemini-3.1-flash-lite`）与 `YOUTUBE_API_KEY`；28 条待审核历史条目已全部补译为 AI 译文（`translation_status=ai`，人工发布 3 条仍为 manual），`待补译 0`；后台「运行状态」实时显示 AI 译文数量与模型。

### 8.8 微博来源（@金智秀_KimJisooEcho）

- 适配器 `weibo_ajax`：抓取 `https://weibo.com/ajax/statuses/mymblog?uid=3977696020&page=1&feature=0`（用户主页时间线），只收集 `maxAgeDays`（默认 2 天）内的帖子，默认包含转帖（`config.includeRetweets=false` 可关闭）；分类固定为「社交媒体」，核验级别 `unverified`（待核实，粉丝账号整理内容），仍需人工审核后发布。
- 微博图片有防盗链（跨站直连会被 403 / ORB 拦截），所以微博条目不带封面图，前端显示纸色标签条（分类 + 来源），点「查看原文」可到微博看原图。
- **依赖 Secret：`WEIBO_COOKIE`**（weibo.com 登录后的 Cookie 字符串）。未配置或 Cookie 失效时，该来源会报明确错误（`weibo http 403（Cookie 可能已失效…）`），其它来源不受影响。
- 更新 Cookie 方法（约 1 分钟）：在已登录微博的 Chrome 打开 `weibo.com` → F12 → Network → 刷新页面 → 点任意 `weibo.com` 请求 → 复制 Request Headers 里的 `Cookie` 整行（至少包含 `SUB`、`SUBP`）→ 粘贴到 Supabase → Edge Functions → Secrets → `WEIBO_COOKIE` → 保存。Cookie 通常可维持数周；若后台「来源状态」出现微博报错，重新复制一次即可。
- 静态回退通道（`tools/collect-news.mjs` / GitHub Actions）同样支持：在仓库 Settings → Secrets and variables → Actions 添加 `WEIBO_COOKIE`；未添加时 GitHub Actions 日志里该来源显示 `未配置 WEIBO_COOKIE`，不影响其它来源。
- 部署步骤：SQL Editor 执行 `migrations/20261226_v1.2.2_weibo.sql`（新增来源行）→ `supabase functions deploy collect-news --project-ref gvjfefmgdxfmfcgjarcf` → 写入 Secret `WEIBO_COOKIE` → 后台点「强制检查全部启用来源」即可看到微博条目进入待审核。

### 8.9 留言墙审核（V1.3 先审后发）

- **数据库迁移**：`migrations/20261227_v1.3_guestbook_moderation.sql`（幂等、不删除历史留言）：`guestbook_notes` 新增 `status`（pending / published / rejected / archived）、`ai_verdict / ai_reason / ai_model / reviewed_at / reviewed_by / review_note`；RLS 改为匿名只读 `status='published'`；`guestbook_add` 写入 `pending`、`guestbook_like` 仅允许已发布；新增 `guestbook_status`（本机查询自己留言的审核状态）与管理员 RPC `guestbook_admin_list / guestbook_admin_update / guestbook_admin_meta`；新增插入触发器 `guestbook_moderation_notify`（pg_net 立即调用审核函数）与 `pg_cron` 兜底任务 `jisoo-guestbook-moderate`（每 2 分钟）；历史留言自动标记为已发布。
- **Edge Function**：`supabase functions deploy moderate-guestbook --project-ref gvjfefmgdxfmfcgjarcf`（`verify_jwt=false`，函数内校验 `x-cron-secret` 或管理员 JWT）。复用现有 Secrets：`NEWS_CRON_SECRET`、`LLM_API_KEY`、`LLM_BASE_URL`、`LLM_MODEL`；可选 `GUESTBOOK_AUTO_APPROVE=false` 关闭自动通过（默认 `true`：AI 判定 approve 的留言自动公开，reject 自动拒绝，review 留给人工）。
- **流程**：访客提交 → `guestbook_add` 写入 pending → 前端把留言保存在本机 `localStorage`（`jisoo_gb_pending_v1`），卡片显示「待审核 · 仅自己可见」，其他访客查不到（RLS 拦截）→ 触发器立即调用 `moderate-guestbook`（关键词黑名单 + Gemini 判断）→ 通过则 `status='published'`（所有访客可见），拒绝则 `status='rejected'`（仅留言者本机显示「未通过审核」），拿不准保持 pending → 后台 `admin-news.html` →「留言审核」标签页人工通过 / 拒绝 / 归档 / 退回，可写审核备注，也可点「AI 重新审核待审核留言」。
- **本机自动刷新**：留言页加载 / 点刷新时会调用 `guestbook_status` 同步本机待审核留言状态；审核通过后自动转为公开卡片并提示，最多自动检查 6 次（每次 15 秒）。
- **测试**：`curl -X POST "https://gvjfefmgdxfmfcgjarcf.supabase.co/functions/v1/moderate-guestbook" -H "Content-Type: application/json" -H "x-cron-secret: $NEWS_CRON_SECRET" -d '{"mode":"due","limit":10}'`（`mode=force` 可重跑所有 pending）。

### 8.10 动态 AI 审核（V1.3.1）

- **数据库迁移**：`migrations/20261227_v1.3.1_news_moderation.sql`（幂等）：`news` 新增 `ai_verdict`（`approve` / `reject` / `review`）、`ai_reason`、`ai_moderated_at` 三个字段与索引；历史条目保持 NULL，不影响展示。
- **采集时自动审核**（`collect-news` v14+，仅云端数据库通道）：新条目在入库前经过
  1. **关键词限制**：广告引流、辱骂、威胁、诈骗等（`NEWS_BLOCK_RULES`）命中 → `publish_status='rejected'`，不进入公开区，也不消耗 AI 调用；
  2. **人工审核关键词**：标题 / 正文 / 译文含 `blackpink`、`블랙핑크`、`블핑`、`粉墨` 或成员名 `jennie` / `lisa` / `rosé`（`HOLD_RE`）→ 保持 `pending`，`ai_verdict='review'`，理由「含 BLACKPINK / 人工审核关键词，转人工审核」；
  3. **AI 审核**：翻译与审核在同一次 LLM 调用完成（返回 `moderation.decision / reason`）——`approve` → `published`（自动公开）；`reject` → `rejected`；`review` 或 AI 不可用 → 保持 `pending`。
  - 可用 Secrets 调整：`NEWS_AI_MODERATE=false` 关闭自动发布（全部回待审核）；`NEWS_HOLD_KEYWORDS=关键词1,关键词2` 追加人工审核词；`NEWS_BLOCK_KEYWORDS=词1,词2` 追加直接拒绝词。
  - LLM 调用（翻译与审核）遇到 429 / 5xx 会按 `Retry-After` 或 2s / 4s 退避重试最多 2 次；仍失败则该条留在待审核。
- **历史待审核补跑**：后台「待审核」上方按钮「AI 审核待审核动态（最多 10 条）」，或
  ```bash
  curl -X POST "https://gvjfefmgdxfmfcgjarcf.supabase.co/functions/v1/collect-news" \
    -H "Content-Type: application/json" -H "x-cron-secret: $NEWS_CRON_SECRET" \
    -d '{"mode":"moderate","limit":10}'
  ```
  默认只处理 `publish_status='pending' AND ai_verdict IS NULL` 的条目（`"force":true` 可重跑全部待审核）；规则与 AI 判定同上，结果写入 `ai_verdict / ai_reason / ai_moderated_at` 并更新 `publish_status`。
- **后台展示**：`admin-news.html` 动态卡片新增「AI 审核通过 / AI 审核拒绝 / AI 转人工审核」徽标与「AI 审核：理由 · 时间」一行；人工通过 / 拒绝 / 归档仍按原逻辑写入 `reviewed_at` 与审核日志，AI 结论保留作参考。
- **2026-12-27 实测**：49 条历史待审核 → 26 条 AI 通过自动发布、23 条留待人工（19 条 BLACKPINK 关键词 + 4 条 AI 拿不准）；临时 RSS 来源实测采集入库：无关内容被 AI 拒绝、正常 JISOO 资讯自动发布、BLACKPINK 条目留待人工，测后测试数据已清理。
