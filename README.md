# JISOO 作品档案 · JISOO Archive

> 一个为金智秀（JISOO / 김지수）制作的粉丝向个人作品集网站：把她的音乐、影视、获奖、画报与每一次新动态，安静地收进同一本档案里。

纯静态**多页面**站点（HTML + CSS + 原生 JavaScript），**没有框架、没有自建后端**。九个栏目各自一个独立页面（`index.html`、`music.html`、`gallery.html`…），点击导航时用前端软导航（fetch + History API）切换页面——地址栏、前进后退都像普通多页面一样工作，但**悬浮播放器里的音乐（和它的频谱）不会被打断**。唯一的外部服务是留言墙使用的无服务器云数据库（Supabase，可选配置；未配置时自动降级为本地演示）。

![首屏](docs/screenshots/01-hero.jpg)

## 预览截图

| 关于智秀 | 获奖与荣誉 |
| --- | --- |
| ![关于](docs/screenshots/02-about.jpg) | ![荣誉](docs/screenshots/03-awards.jpg) |

| 画报（2787 张） | 专辑详情 + 悬浮播放器 |
| --- | --- |
| ![画报](docs/screenshots/04-gallery.jpg) | ![播放器](docs/screenshots/07-player.jpg) |

| 时尚与代言 | 移动端首屏 |
| --- | --- |
| ![时尚与代言](docs/screenshots/10-fashion.jpg) | ![移动端](docs/screenshots/08-mobile-hero.jpg) |

| 移动端画报 | 移动端时尚 |
| --- | --- |
| ![移动端画报](docs/screenshots/09-mobile-gallery.jpg) | ![移动端时尚](docs/screenshots/11-mobile-fashion.jpg) |

| 沉浸式瀑布流（画报） | 播放器 Web Audio 频谱 |
| --- | --- |
| ![沉浸式瀑布流](docs/screenshots/12-gallery-immersive.jpg) | ![频谱](docs/screenshots/13-player-spectrum.jpg) |

| 年表悬停详情悬浮框 | 云端共享留言墙 |
| --- | --- |
| ![年表悬浮框](docs/screenshots/14-timeline-popover.jpg) | ![云端留言墙](docs/screenshots/15-guestbook-cloud.jpg) |

| 彩蛋 · FLOWER 花瓣雨 | 彩蛋 · HAPPY JISOO DAY |
| --- | --- |
| ![FLOWER 彩蛋](docs/screenshots/16-easter-egg-flower.jpg) | ![生日彩蛋](docs/screenshots/17-easter-egg-birthday.jpg) |

年表节点随滚动依次点亮：

![年表点亮](docs/screenshots/18-timeline-scroll-lit.jpg)

## 功能特性

- **多页面导航**：首页 / 动态 / 荣誉 / 时尚 / 音乐 / 影视 / 画报 / 年表 / 留言各为一个独立页面，页底有「上一栏 / 下一栏」翻页条；站内切换采用软导航，音乐播放不中断。
- **滚动回弹（每一页，桌面 + 手机）**：所有页面滑到底都会「触底」——内容被橡皮筋式抬起再弹回。首页的分界在页脚顶部：回弹后需要**再次向下滚 / 再滑一次**才会进入页脚；其余 8 个页面没有页脚，分界就是页面最底部：滑到尽头再继续滚（或手机上继续上拖）时整页上提再弹回（桌面滚轮与手机触摸同理）。
- **页脚只在首页**：完整的站点页脚（品牌、栏目与官方链接目录、免责声明）只在首页出现；其余 8 个页面底部以「上一栏 / 下一栏」翻页条收尾，不再重复页脚，浏览更轻快（软导航切换页面时由 `mountPage` 自动同步显隐）。
- **移动端导航栏**：顶部导航固定，滚动浏览时静止约 2.6 秒会自动收起，一旦触摸、滚动或按键立即重新出现；菜单是从右侧滑出的紧凑抽屉（约占 82% 宽度，左侧可点遮罩关闭），不再铺满整屏。
- **开场信**：每次打开网站首页都会出现的一封「Dear xiuqi」信笺，提供「伴随音乐进入 / 安静进入 / 跳过」三种选择（不再用本地标记长期隐藏）；点「伴随音乐进入 / 安静进入」决定本次是否播放音乐，点「跳过」或按 Esc 则沿用上次记住的音乐偏好；页脚有「重读这封信」入口。
- **首屏与近期焦点（1 主 + 2 次）**：全部由 `data.js` → `events` 统一配置渲染——主焦点大卡片为《blur》发行（预售中 / 今日发行 / 已发行，带 4 位数字倒计时），右侧两张紧凑小卡片为 **JISOO 生日**（每年 1 月 3 日 KST，当日显示 HAPPY JISOO DAY，次日起自动滚到下一岁）与 **CHU-GETHER PARTY**（2027.01.03 13:03 KST，同时标注北京时间 12:03）。状态（即将开始 / 预售中 / 今日活动 / 进行中 / 已结束 / 已发行）随日期自动切换，结束后不再显示 00:00:00；仅公布日期的活动只显示日期不虚构时刻；每个事件都有官方来源；主卡片与右侧两张卡片使用同款四格数字倒计时（DAYS / HRS / MIN / SEC）。
- **关于智秀**：6 段生平（练习生时期 → BLACKPINK 出道 → 演员 → BLISSOO → 2025–2026），右侧 IG 写真拼贴随阅读吸顶。
- **音乐作品**：顶部有由数据实时计算的统计条（正规专辑 / 迷你专辑 / 单曲 / 已发行 / 预售中 / 收录曲 / OST 与翻唱）；专辑卡片 → 详情弹窗（曲目、MV / 舞台切换、发行信息与外链）；**曲目可直接播放**。
- **悬浮音乐播放器 + Web Audio 频谱**：底部迷你播放器，支持播放 / 暂停、上一首 / 下一首、音量（点小喇叭弹出音量条：桌面为横向滑块，手机为竖向滑块）、拖动进度、播放列表（按专辑分组）、系统媒体键（Media Session）；专辑详情弹窗的关闭按钮在滚动时吸顶悬停（手机上不用再滑回顶部）。播放器底部是一条**随音频节奏跳动的频谱可视化条**：`AudioContext → AnalyserNode → MediaElementSource` 实时分析当前曲目，低频居中、高频向两侧展开并带峰值回落，暂停时变成缓慢呼吸的待机波形；`#player` 位于 `<main>` 之外，所以**切页、关闭弹窗、看大图时音乐与频谱都不中断**，且只使用现有 10 首本地音频，无需额外资源。
- **背景音乐悬浮窗（全站）**：**默认静音**，只有在开场信选择「伴随音乐进入」或点击控制器播放后才出声（偏好与音量存 `localStorage`）；**每个页面左下角都有迷你控制器**——播放 / 暂停、音量滑块、关闭（关闭后收成一朵带 × 的小花，点一下即可重新开启）。控制器 **5 秒无操作会自动缩到屏幕左边缘**成一朵小花，电脑悬停 / 手机轻点即可展开；页面滚动到画报悬浮翻页条、专辑播放器等位置时会自动让位不重叠。一旦开始播放任意专辑曲目，背景音乐自动暂停；关闭专辑播放器（或单曲播完）后自动恢复；在首页手动点背景音乐播放也会让专辑暂停。浏览器拦截自动播放时，会在访客第一次点击 / 触摸 / 按键时开始；暂停、关闭状态与音量记在本机（localStorage），下次打开会尊重上次选择（首页会先在开场信里让你重新选一次）。
- **影视作品**：剧集卡片 + 详情弹窗 + 特别出演条（《全知读者视角》2025）+ 特别客串条（《千博士驱魔研究所：雪景的秘密》2023.09.27，仙女一角）；《雪滴花》为主名称，「雪降花 / Snowdrop / 설강화」为别名；《订阅男友》与「月刊男友」为同一作品的不同译名。
- **获奖与荣誉**：勋章、10 项获奖、提名记录、音乐节目一位统计、榜单与美貌认可。
- **时尚与代言**：Dior（时装 + 美妆全球大使）、Cartier、Tommy Hilfiger、Alo Yoga、Self-Portrait、Dyson、Salomon 七张品牌卡 + 2018–2026 时尚足迹。
- **画报与瞬间（沉浸式瀑布流）**：2787 张高清图集（精选 20 张 + 微博 1617 + Instagram 1150），深色满幅画布 + 贴边窄间距的瀑布流（桌面 4 列 / 小屏 3 列 / 平板 2 列 / 手机 1 列，按原图比例以「最短列优先」排布）；筛选条是吸顶的毛玻璃工具条（分类：全部 / 微博 / Instagram；年份快筛 2020–2026；手机端两行可横向滑动）；每张图解码后淡入并依次上浮入场，悬停放大并显示图源；分页（手机每页 12 张 / 平板 18 张 / 桌面 36 张；圆形箭头翻页按钮 + 屏幕底部半透明悬浮翻页条，滑到分页条附近或进入页脚时自动收起）、灯箱（方向感知滑动过渡、手机左右滑动手势、保存原图、预加载相邻图片、键盘 ← → / Esc；下一张尚未解码完成时保持当前图片、不播放翻页动画，并在底部提示「请等待图片加载」2 秒，未加载好之前每点一次就提示一次）。
- **时间线（年表）**：**精简 / 详细**两种视图可切换——精简是 2016–2027 的 65 条交错时间轴（含 BLACKPINK 团体里程碑）；详细是带图的消息档案（45 条，仅 JISOO 个人动态：音乐 / 舞台 / 影视 / 时尚 / 荣誉 / 活动分类、重磅头条、来源外链、官方账号条），选择会被记住。**精简模式每条事件悬停（或键盘聚焦 / 手机点按）都会弹出详情悬浮框**：完整日期、自动归档的标签（音乐 / 影视 / 时尚 / 舞台 / 荣誉 / 活动 / 历程）、标题与全文，并挂上「同期图文档案」——可直接点击卡片跳到详细模式并高亮该条动态；悬浮框会跟随鼠标并自动翻转 / 收缩以避开视口边缘。
- **最新动态（V1.2 智能采集与更新系统）**：新增独立页面 `news.html`（导航「动态」）——自动采集官方 YouTube、BLISSOO 官网、维基百科与 Google News 公开源，去重并合并多来源、翻译摘要（可选 LLM，失败回退原文），**第一版默认全部进入待审核，人工确认后才发布**。页面支持分类页签（全部 / 官方公告 / 社交媒体 / 音乐 / 影视 / 时尚 / 舞台 / 综艺 / 荣誉 / 公开行程）、来源 / 时间 / 关键词筛选与分页加载；每张卡片标注真实来源账号、核验级别（官方发布 / 已核实 / 媒体报道 / 本站归档）、**北京时间 + 韩国时间**、原文链接与其他来源。顶部状态条区分「数据源（云端数据库 / 静态快照 / 本地历史资料）」「最近检查时间」「最近内容更新时间」，并可展开查看每个来源的启用状态、采集间隔、最近检查时间与错误。前端三级回退 `Supabase → assets/data/news-live.json → data.js`，采集动态与旧动态按链接 / 标题去重，年表与旧动态原样保留；首页展示最新 6 条，全站搜索同步收录。审核后台 `admin-news.html` 使用 Supabase Auth 邮箱登录，可编辑标题 / 摘要 / 分类、通过、拒绝、归档、置顶、查看审核与采集日志、手动触发采集（全部写操作由数据库函数校验管理员身份）。部署与维护见 [`supabase/README.md`](supabase/README.md)。
- **云端留言墙（V1.3 先审后发）**：访客**无需登录**即可留言、点亮爱心，留言保存在无服务器云数据库（Supabase Postgres）里。**新留言先进入待审核**：提交后只有留言者本机能看到（卡片标注「待审核 · 仅自己可见」，可删除）；后台/Edge Function 的**机器审核**（关键词黑名单 + Gemini 判断）会自动通过正常留言、拒绝广告辱骂等违规内容，拿不准的留给**人工审核**（`admin-news.html` →「留言审核」），审核通过后才会对所有访客公开；被拒绝的留言只在本机标注「未通过审核」。删除权限绑定当前浏览器的匿名令牌（只上传令牌的 SHA-256 哈希），同一令牌对同一条留言只能点一次赞，服务端限流（单浏览器 10 分钟 6 条、全站每分钟 20 条、禁止重复内容）。未配置云端时自动进入**本地演示模式**，界面会用标签明确标注；配置方法见下方「云端留言墙」。
- **动效层（提升停留时长）**：首页首屏视差（照片与背景水印随滚动反向轻移，仅桌面端）· 年表 64 个节点随滚动依次「点亮」（年份泛金、光点发光）· 获奖页「一位总数 12 / 五台冠军歌曲 1」滚入视口时数字滚动 · 音乐卡片跟随鼠标 3D 倾斜 + 封面高光 · 瀑布流逐张淡入 · 页面软导航淡入淡出 · 播放器频谱。全部基于 `transform / opacity` 与 `IntersectionObserver / requestAnimationFrame`，并在 `prefers-reduced-motion` 下自动降级。
- **粉丝专属彩蛋（2 个）**：见下方「粉丝彩蛋」。
- **全站搜索**（`/` 或 `Ctrl + K` 或点右上角放大镜）：索引覆盖 9 个页面、专辑与每一首曲目、合作曲 / OST / 翻唱、剧集与电影（含 2023 年客串电影，中英韩名与常见译名）、角色名、45 条历史动态 + 采集审核通过的新动态（标题 + 正文关键词）、65 条年表事件、31 条获奖 / 提名 / 一位 / 榜单、7 个时尚品牌与 6 条时尚足迹、以及画报标题 / 分类 / 日期 / 来源（2752 张图集文案在首次搜索时按需加载，不拖慢其他页面）。匹配忽略大小写、多余空格、全角与中英文标点，支持别名与韩文（如「月刊男友」→ 订阅男友、「雪降花 / Snowdrop / 설강화」→ 雪滴花、「꽃」→ FLOWER）；结果按类别分组并显示数量，精确匹配优先、组内按相关度排序；空关键词显示热门搜索与最近搜索（本地保存、可一键清除），无结果给出推荐词；键盘 ↑↓ 选择、Enter 打开、Esc 关闭；点结果直达对应专辑弹窗、曲目高亮、OST、翻唱播放、影视详情、动态 / 年表事件定位、获奖卡片、品牌卡片或画报大图，并高亮 2.6 秒。索引全部由现有数据源生成（`data.js`、`gallery-bulk.js` 与构建脚本从母版解析出的 `search-static.js`），无需手工维护重复条目。
- **响应式**：桌面 / 平板 / 手机三档断点，移动端独立菜单；支持 `prefers-reduced-motion`（频谱改为静态单帧、瀑布流取消入场动画、视差与倾斜关闭、彩蛋只留横幅提示）。

## 粉丝彩蛋

站内藏了两个纯视觉的小彩蛋（不发声、不联网、不改数据），触发后会落下花瓣或纸屑，并弹出一条顶部横幅：

| 彩蛋 | 桌面端 | 手机端（首页） | 效果 |
| --- | --- | --- | --- |
| 🌹 **FLOWER · 秘密花园** | 在任意页面（非输入框内）用键盘依次敲 `flower` | 在首页快速连点标题 **JISOO** 5 下 | 玫瑰花瓣雨 + 「FLOWER」横幅 + 提示「彩蛋 1/2」 |
| 🎂 **HAPPY JISOO DAY** | 在任意页面（非输入框内）用键盘依次敲 `0103`（她的生日 1 月 3 日） | 在首页快速连点左上角圆形印章 **BORN 1995 · 01·03** 5 下 | 粉黑金纸屑 + 「HAPPY JISOO DAY」横幅 + 提示「彩蛋 2/2」 |

- 触发后粒子动画约 6–9 秒后自动淡出结束；顶部横幅 **4.8 秒自动收起**，也可以**点击 / 轻点任意地方或按 Esc 立即关闭**。
- 连点标题或印章不会选中文字（`user-select: none` + 屏蔽 `mousedown` 默认行为）；在输入框里打字不会误触发。
- 电脑端（精确指针设备）鼠标指针换成了一朵**小粉花**（`assets/img/cursor-flower.png`，悬停在可点击元素上会变成带星光的绽放款 `cursor-flower-bloom.png`）；手机端保持系统原生行为。
- 代码位置：`assets/js/app.js` 的 `runEgg / hideEggRibbon / startFx / handleEggKey / handleEggTap`，样式在 `style.css` 的「Motion layer」与「Desktop cursor」区块。

## 技术栈与目录结构

```
.
├── index.html                 # 首页（首屏 + 近期焦点 + 跑马灯 + 关于智秀 + 最新 6 条动态）
├── news.html                  # 最新动态（V1.2 智能采集：筛选、来源状态、北京时间 / 韩国时间）
├── admin-news.html            # 动态审核后台（Supabase Auth 登录，不加入导航与搜索）
├── music.html / acting.html   # 音乐 / 影视
├── awards.html / fashion.html # 获奖与荣誉 / 时尚与代言
├── gallery.html / timeline.html # 画报（2787 张）/ 年表（精简 + 详细动态）
├── letters.html               # 留言簿
├── src/
│   └── index.html             # 页面母版（所有区块 + 导航 + 页脚 + 弹窗/灯箱/搜索/播放器）
├── tools/
│   ├── build-pages.js         # 由母版拆分生成 9 个页面（node tools/build-pages.js）
│   └── collect-news.mjs       # V1.2 零密钥采集器（--force / --list / --approve / --reject / --archive / --feature）
├── news-sources.json          # V1.2 信息源清单（启用 6 个 / 禁用 3 个及原因）
├── supabase/
│   ├── schema.sql             # V1.2 建表 + RLS + 公开/管理 RPC + 初始来源 + 定时任务示例
│   ├── config.toml            # collect-news 函数的 verify_jwt = false 声明
│   ├── README.md              # V1.2 部署、审核、费用与排错手册
│   └── functions/collect-news/index.ts # Edge Function（适配器 / 去重合并 / 翻译 / 入库 / 鉴权）
├── .github/workflows/collect-news.yml  # 每 30 分钟采集并提交静态快照
├── serve.js                   # 本地预览服务器（支持 Range）
├── LICENSE                    # MIT（代码）+ 素材版权说明
├── README.md
├── .gitignore
├── docs/
│   ├── screenshots/           # README 配图
│   └── guestbook-supabase.sql # 云端留言墙建表 + RLS + RPC 脚本（Supabase SQL Editor 里执行）
└── assets/
    ├── css/style.css          # 全部样式（含设计变量、响应式、动效与 V1.2 动态页样式）
    ├── data/news-live.json    # V1.2 静态动态快照（GitHub Actions 生成，含已发布 / 待审核 / 来源状态 / 日志）
    ├── fonts/                 # 本地 woff2 字体（Cormorant Garamond / Noto Serif SC / Manrope）
    ├── js/
    │   ├── data.js            # 全站内容数据：音乐、影视、动态、时间线、精选画报、获奖等
    │   ├── gallery-bulk.js    # 图集数据（2752 条，由脚本批量生成）
    │   ├── search-static.js   # 搜索用静态数据（获奖 / 时尚，由 build-pages.js 自动生成）
    │   ├── guestbook-config.js# 云端留言墙配置（Supabase URL + anon public key；留空 = 本地演示）
    │   ├── news-config.js     # V1.2 动态系统前端配置（项目 URL、publishable key、表 / RPC 名、快照路径）
    │   ├── admin-news.js      # V1.2 审核后台逻辑（Auth 登录、RPC、手动采集）
    │   └── app.js             # 全部交互：渲染、筛选、灯箱、搜索、倒计时、播放器、频谱、年表悬浮框、留言墙、动态读取…
    ├── img/                   # 图片（WebP）：精选画报 p01–p23、wb/ 微博图集、ig/ IG 图集、封面等
    └── audio/                 # 本地音频（mp3 / m4a）
```

### 设计语言

- 配色：暖纸 `#f7f2ea` / 墨 `#1b1414` / 酒红 `#6b1f2b` / 玫瑰金 `#b9935a`
- 字体：Cormorant Garamond（标题西文）+ Noto Serif SC（中文正文）+ Manrope（界面小字）
- 细节：reveal 入场动画、滚动进度条、花瓣 / 星屑装饰、深色章节的径向渐变。
- 性能：中文字体按站内用字做了子集化（4 个字重共约 0.8MB，原 6MB），图片全部 WebP 懒加载；页面附带 Open Graph / Twitter 分享卡片与 `Person` 结构化数据。

## 本地运行

任选其一（推荐第二种，支持音频拖动进度）：

```bash
# 1. 最简单的静态服务器
python -m http.server 8787 --bind 127.0.0.1

# 2. 支持 HTTP Range 的 Node 静态服务器（音频可随意拖动）
node serve.js          # 端口 8787，根目录指向项目文件夹
```

然后打开 <http://127.0.0.1:8787/index.html>。

> 建议通过本地服务器或在线地址访问：软导航依赖 `fetch`，用 `file://` 直接双击打开时栏目切换会退化为整页跳转（页面仍可正常浏览，只是切换页面时音乐会停）。

## 部署

本站是纯静态站点，可直接部署到 **GitHub Pages**、Vercel、Netlify、Cloudflare Pages 等任意静态托管：

1. 在仓库 **Settings → Pages** 中选择 `main` 分支根目录；
2. 等待一分钟后访问 `https://<你的用户名>.github.io/<仓库名>/`。

> 注意：仓库内的音频与图片较大（约 220MB），首次加载图片较多时请耐心等待；如使用其他托管平台，无需任何构建命令，直接指定根目录即可。

站内所有资源都使用**相对路径**（`assets/...`、`gallery.html` 等），软导航用 `fetch` 取同目录页面，因此放在 GitHub Pages 的项目子路径（`https://<用户名>.github.io/<仓库名>/`）下也能正常工作，无需改任何配置。

## 云端留言墙（Supabase，约 3 分钟）

留言墙默认是**本地演示模式**（只存在当前浏览器，页面会标注「本地演示 · 未连接云端」）。要开启所有访客共享的云端留言墙：

1. 打开 <https://supabase.com>，用 GitHub 或邮箱注册并 **New project**（免费套餐即可，Region 选离访客近的，例如 Singapore / Tokyo）；
2. 进入项目 → 左侧 **SQL Editor** → **New query**，把 [`docs/guestbook-supabase.sql`](docs/guestbook-supabase.sql) 的全部内容粘贴进去 → **Run**（脚本幂等，可重复执行）；
3. 左侧 **Project Settings → API Keys**（新版控制台没有单独的 API 页面），复制公开密钥：
   - **Publishable key**（新版，`sb_publishable_` 开头）——或切到 **Legacy anon, service_role API keys** 标签复制 **anon** 公钥（旧版，`eyJ` 开头）；两者任选其一 → 填到 `assets/js/guestbook-config.js` 的 `anonKey`
   - **Project URL**（形如 `https://abcdefghijklmn.supabase.co`，在 **Project Settings → Data API** 或顶部 **Connect** 弹窗里）→ 填到 `url`
   - ⚠️ 不要填 `sb_secret_...` / `service_role` 密钥：它拥有全部权限，不能出现在前端，代码里也会主动拒绝并保持本地演示模式。
4. 再执行 [`supabase/migrations/20261227_v1.3_guestbook_moderation.sql`](supabase/migrations/20261227_v1.3_guestbook_moderation.sql)（新增审核字段、机器审核触发器与管理员 RPC）；
5. 部署机器审核函数：`supabase functions deploy moderate-guestbook --project-ref gvjfefmgdxfmfcgjarcf`（复用现有 `NEWS_CRON_SECRET` / `LLM_API_KEY` 等 Secrets；可选 `GUESTBOOK_AUTO_APPROVE=false` 关闭自动通过，让所有留言都等人工审核）；
6. 保存后提交、推送，GitHub Pages 自动生效；打开留言页，右上角标签变成绿色的「云端共享 · 审核后公开」即接入成功。

安全说明：

- Publishable key / anon key 是 Supabase 专门给浏览器用的公开密钥，可以放进公开仓库；它本身没有任何权限，能做什么完全由数据库的 RLS 与函数决定。新版 `sb_publishable_` 密钥不是 JWT，只通过 `apikey` 请求头发送（旧版 `eyJ` 密钥同时带 `apikey` 与 `Authorization`），前端已自动区分。
- 留言主表 `guestbook_notes` 对匿名访客只开放 `SELECT` 且 RLS 限制为 `status = 'published'`（待审核 / 已拒绝 / 已归档仅管理员与留言者本机可见），**所有写入都走 `SECURITY DEFINER` 函数**：`guestbook_add`（写入 `pending`；校验昵称 1–16 字、内容 1–120 字，单浏览器 10 分钟最多 6 条、全站每分钟最多 20 条、禁止重复内容）、`guestbook_like`（仅已发布留言可点赞，同一令牌只计一次）、`guestbook_delete`（只允许删除用同一匿名令牌发表的留言）、`guestbook_status`（只返回 id + 审核状态，供本机清理待审核卡片）。
- 机器审核：`moderate-guestbook` Edge Function（插入触发器立即调用 + `pg_cron` 每 2 分钟兜底）——规则黑名单直接拒绝广告 / 辱骂 / 隐私；其余交给 Gemini 判断 `approve / reject / review`，安全留言自动公开（可用 `GUESTBOOK_AUTO_APPROVE=false` 关闭），拿不准的留在「留言审核」等待人工处理；后台「留言审核」可查看全部留言、按状态筛选、通过 / 拒绝 / 归档 / 退回、填写审核备注、点「AI 重新审核」。
- 删除凭据只以 SHA-256 哈希存在 `guestbook_secrets` 表，该表不向匿名访客开放任何权限；点赞去重表 `guestbook_likes` 同理。
- 首次运行脚本后如果接口暂时返回 404，等几秒或重新执行一次脚本末尾的 `notify pgrst, 'reload schema';` 即可。

## 最新动态（V1.2 智能采集与更新系统）

完整部署、审核、费用与排错手册见 [`supabase/README.md`](supabase/README.md)，这里只列与日常使用最相关的部分。

**两种运行方式（可同时存在，前端自动选择）**

| 方式 | 需要 | 采集 | 审核 | 前台数据源徽标 |
| --- | --- | --- | --- | --- |
| 静态快照（默认已可用） | 只需仓库 Actions 写权限 | GitHub Actions 每 30 分钟运行 `tools/collect-news.mjs` | 命令行 `--approve / --reject` 后提交快照 | 静态快照 · 自动采集 |
| 云端数据库（完整版） | Supabase 建表 + 部署 `collect-news` + pg_cron | Edge Function 每 15 分钟按来源到期检查 | `admin-news.html` 网页后台 | 云端数据库 · 实时 |
| 兜底 | 无 | — | — | 本地历史资料（`data.js` 45 条） |

**已启用来源（7 个）**：JISOO 官方 YouTube（15 分钟）、BLACKPINK 官方 YouTube（30 分钟，仅 JISOO 相关）、BLISSOO 官网（30 分钟）、Wikipedia（每日）、Google News 英文 / 韩文检索（45 分钟）、微博大粉 @金智秀_KimJisooEcho（30 分钟，需配置 Edge Function Secret `WEIBO_COOKIE`，Cookie 失效时仅该来源报错）。**未启用（3 个）**：X（需 X API v2 付费 Bearer Token）、Instagram（需 Graph API / Business Discovery 权限与长期令牌）、Naver News（需开放平台 Search API 密钥，可免费申请）；后台「来源状态」会如实标注启用 / 未启用原因。

**AI 审核 + 人工复核（V1.3.1 起）**：云端采集入库时自动审核——① 关键词限制命中（广告引流 / 辱骂 / 威胁 / 诈骗）直接拒绝（`rejected`，不公开）；② 含 **BLACKPINK** 相关关键词（团体名、成员名，可用 `NEWS_HOLD_KEYWORDS` 追加）或 AI 拿不准 / AI 不可用 → 保持 `pending` 留在后台等人工审核；③ 其余条目由 AI 判断（与 JISOO 相关、内容正常 → `approve` 自动发布 `published`；明确无关 / 广告软文 → `reject`）。后台「待审核」卡片显示 AI 判定与理由，可人工通过 / 拒绝 / 归档；上方「AI 审核待审核动态（最多 10 条）」按钮可对历史待审核条目补跑审核。环境变量 `NEWS_AI_MODERATE=false` 可整体关闭自动发布（全部回到待审核）。静态快照（`tools/collect-news.mjs`）仍默认全部待审核、命令行审核。

**常用命令**

```bash
node tools/collect-news.mjs --force            # 立即强制采集全部启用来源，更新静态快照
node tools/collect-news.mjs --list             # 查看静态快照里的待审核条目
node tools/collect-news.mjs --approve <id> --title "中文标题" --summary "中文摘要" --category 音乐
node tools/collect-news.mjs --reject <id>
node tools/collect-news.mjs --archive <id>     # 归档已发布条目；--feature / --unfeature 置顶
# 受限网络可走本地代理：NEWS_PROXY=http://127.0.0.1:9527 node tools/collect-news.mjs --force
```

**V1.2.1（稳定性与体验）**
- 动态页自动更新：页面可见时每 4 分钟轻量检查一次（只比对 `news_public_meta`），切回标签页 / 网络恢复也会检查；新增「刷新」按钮与「刚刚更新：新增 N 条动态」提示；只重绘动态区，保留筛选与滚动位置，不重复添加，刷新失败保留现有内容。
- 普通访客页面只保留：最近更新时间（= 已发布内容里最新一条的 `published_at`）、动态总数、分类 / 来源 / 时间筛选、关键词搜索、标题、摘要、发布时间（北京 / 韩国）、真实来源、原文链接、分享按钮；来源状态、检查时间、采集间隔、报错与未启用原因全部移到管理后台「运行状态」页。
- 管理后台登录页只保留 Logo、「动态管理中心」、「仅限授权管理员访问」、邮箱、密码、登录、返回网站；新增「运行状态」页（采集通道、最近检查 / 发布 / 审核时间、来源失败统计、最近 10 条日志）。
- 细节：无封面卡片改为 72px 纸色标签条；没有内容的分类页签自动隐藏；年表「详细」视图改用统一动态模型（新采集动态同步进入年表，旧动态仍可搜索定位）；倒计时 D-N、「还有 N 天」与倒计时数字统一为同一口径（精确剩余时间向下取整）；节日标签跨 KST 零点自动切换；新增卡片分享（`news.html#nw-<id>` 深链定位）。
- 部署：需执行 [`supabase/migrations/20261226_v1.2.1.sql`](supabase/migrations/20261226_v1.2.1.sql) 并重新部署 `collect-news` 函数（详见 [`supabase/README.md`](supabase/README.md) 第八节）。

> 云端通道已在 Supabase 项目 `gvjfefmgdxfmfcgjarcf` 完成部署：7 张表 + RLS + RPC、`collect-news` 函数（v4）、`NEWS_CRON_SECRET`、Vault 密钥与每 15 分钟 `pg_cron` 任务（`jisoo-news-collect`）以及管理员账号（已加入 `news_admins`，邮箱不在此公开）。本地预览打开 `news.html` 已显示「云端数据库 · 实时」；GitHub Pages 线上仍是旧版，合并并推送 `main` 后自动切换，无需再改代码。`assets/data/news-live.json` 继续保留为云端不可用时的静态回退。

## 首页「近期焦点」事件配置

所有倒计时与活动卡片都来自 `assets/js/data.js` 的 `events` 数组，新增 / 修改 / 下架只改这里，页面与状态自动跟随：

| 字段 | 说明 |
| --- | --- |
| `id` | 唯一标识（同时用于日历文件名 `jisoo-<id>.ics`） |
| `main` | `true` 为首页主焦点大卡片（只保留一个），其余为右侧小卡片 |
| `kind` | `album` 专辑 / `birthday` 生日 / `event` 活动 |
| `date` | `2027-04-02`（仅日期，按 KST 当日 00:00 起算）或 `2027-01-03T13:03:00+09:00`（带时刻） |
| `precision` | `date` 只显示日期、不虚构时刻；`datetime` 同时显示 KST 与北京时间（UTC+8） |
| `endOfDay` | `true`：以 KST 当日 23:59 作为结束（用于未公布结束时间的活动） |
| `presaleFrom` | 可选，预售开始时间（之前显示 `upcoming`，之后显示 `before` 状态） |
| `status` | `{ upcoming, before, today, live, after }` 各阶段显示的状态文案 |
| `links` / `listen` / `source` | 官方链接、发行后收听链接、来源标注（官方 / 媒体 / 粉丝整理） |

- 生日事件无需写年份：按 `month` / `day` 每年自动计算下一个 1 月 3 日（KST），当天显示「今日活动 / HAPPY JISOO DAY」，次日起自动滚到下一岁。
- 下架一个活动：从 `events` 中删除对应对象即可；更换主焦点：把 `main: true` 移到另一个事件上。
- 首屏节日标签在 `data.js` → `seasonTags`（按 KST 月-日区间生效，过期自动回落到 `defaultSeasonTag`）。
- 首屏「最新动态」取 V1.2 动态系统的最新 6 条（已发布的新采集动态 + `data.js` 历史动态，按链接 / 标题去重，置顶优先、其余按发布时间倒序）；`data.js` 的旧动态与年表保持原样，不再重复收录；音乐页统计条、获奖页「一位总数 / 五台冠军歌曲」均由现有数据实时计算，无需手改数字。

## 资料口径与可信度

- **官方确认**：专辑 / 单曲发行日期、活动时间地点、品牌大使身份（来源：BLISSOO 官方、jisoo.io、Apple Music 等发行平台、品牌官网）——首页事件卡片均标注官方来源。
- **媒体报道 / 公开资料**：影视上映日期、奖项与提名（维基百科、IMDb、AsianWiki、上映资料）；获奖与榜单页脚已注明「整理自维基百科及公开报道，仅作粉丝记录」。
- **粉丝整理**：图集来源（官方 Instagram / 微博 @ilovemyself_forJISOO）、部分年份与作品译名；《千博士驱魔研究所：雪景的秘密》客串（2023.09.27，「仙女」一角）依据 IMDb / AsianWiki 演员表整理，建议以片尾字幕复核。
- **自动统计**：音乐页的专辑 / 单曲 / 收录曲 / 已发行数量、获奖页「一位总数 / 五台冠军歌曲」均由数据实时计算；「已发行」按 `music[].status` 是否含「已发行」统计，OST 与翻唱单独计数。
- **待确认清单**：①《千博士驱魔研究所》客串角色的中文称谓（仙女 / 传统仙女 / Taoist Fairy）以片方或片尾字幕为准；②「CHU-GETHER PARTY」结束时间官方未公布，暂按当日 23:59（KST）结束；③《Hugs & Kisses》仍为 90 秒片段；④2027 年之后的行程与曲目以官方公告为准。

## 如何更新内容

所有文案与条目都在 `assets/js/data.js`（以及 V1.2 的 `assets/data/news-live.json` 动态快照），改完保存刷新即可，无需编译：

| 想改什么 | 改哪里 |
| --- | --- |
| 近期焦点倒计时时间 | `data.js` → `dates`（`blurRelease` / `sbsStart` / `chugether`） |
| 音乐专辑 / 曲目 / 外链 / 音频 | `data.js` → `music[].tracks[]`（`audio` 字段填 `assets/audio/xxx.mp3`） |
| 影视作品 | `data.js` → `dramas` |
| 年表 · 精简 | `data.js` → `timeline` |
| 年表 · 详细（动态） | `data.js` → `news`、`newsFeatured` |
| 精选画报（20 张） | `data.js` → `gallery`（`credit` 决定归入「微博」还是「Instagram」） |
| 图集（2752 张） | `assets/js/gallery-bulk.js`（批量数据，通常由脚本生成） |
| 获奖与荣誉 | `index.html` → `#awards` 区块（静态 HTML） |
| 时尚与代言 | `index.html` → `#fashion` 区块（静态 HTML） |
| 背景音乐（全站） | `assets/audio/bgm-flower-instrumental.mp3`（默认音量 30%，可在首页控制器里调） |
| 官方账号链接 | `data.js` → `links` |
| 留言墙初始留言（仅本地演示模式） | `data.js` → `seedNotes` |
| 云端留言墙地址 / 公开密钥 | `assets/js/guestbook-config.js` → `url` / `anonKey` |
| 动态采集：来源、启用 / 禁用、采集间隔 | `news-sources.json`（静态通道）与 `supabase/schema.sql` 的 `news_sources`（云端通道） |
| 动态采集：审核、置顶、拒绝、归档 | 云端通道：`admin-news.html` 后台；静态通道：`tools/collect-news.mjs --approve / --reject / --archive / --feature` |
| 动态系统：项目 URL / publishable key / 表名 / 函数地址 / 每页条数 | `assets/js/news-config.js` |
| 年表事件与「同期图文档案」的对应 | `assets/js/app.js` → `TIMELINE_RELATED`（键为 `年.月.日`，值为 `data.js` 里 `news` 的 `id`） |

画报的「微博 / Instagram」分类由每张图的 `credit` 自动判断：包含「微博 / ilovemyself」归入**微博**，其余归入 **Instagram**。

> 导航、页脚、通用文案等页面骨架在 `src/index.html`（母版）里修改，改完运行 `node tools/build-pages.js` 会重新生成 9 个页面（脚本会自动给非首页的 `<footer class="site-footer">` 加上 `hidden`，页脚只在首页显示）；只改 `data.js` 里的内容则不需要重新生成。

## 素材来源与版权声明

- **图片**：画报图集与「关于」拼贴来自 JISOO 官方 Instagram [@sooyaaa__](https://www.instagram.com/sooyaaa__/) 与微博 [@ilovemyself_forJISOO](https://weibo.com/u/7370253005) 的公开图片；图集保留原始画幅、未做裁切，网页端仅等比压缩至长边 1100px。首屏主图为 Marie Claire 写真的放大修复版。
- **音乐**：本地音频文件来自站主个人收藏，仅供试听；版权归 JISOO、BLISSOO 及各发行方所有。其中 *Hugs & Kisses* 为 90 秒片段，其余为完整版。
- **文字**：生平、获奖与榜单资料整理自[维基百科「Jisoo」条目](https://zh.wikipedia.org/wiki/Jisoo)及公开报道。
- **其他**：专辑 / OST 封面、剧照、MV 封面等来自官方发行物料与公开平台（Bilibili 等）。

## 免责声明

本站为**粉丝自制的非官方作品档案**，与 JISOO、BLISSOO、YG Entertainment、BLACKPINK 及任何相关方均无隶属或合作关系。站内图片、音频、视频封面、专辑封面及商标版权归原权利人所有，仅用于非商业的粉丝交流与作品展示；如有侵权，请联系删除。行程、发行与售票信息请以官方发布为准。

## License

- 源代码： [MIT License](LICENSE)
- 素材（`assets/` 下的图片、音频、字体等）：版权归原权利人所有，不适用 MIT 许可。
