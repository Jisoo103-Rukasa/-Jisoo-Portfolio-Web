# JISOO 作品档案 · JISOO Archive

> 一个为金智秀（JISOO / 김지수）制作的粉丝向个人作品集网站：把她的音乐、影视、获奖、画报与每一次新动态，安静地收进同一本档案里。

纯静态站点（HTML + CSS + 原生 JavaScript），**没有构建步骤、没有框架、没有后端**，双击 `index.html` 或起一个静态服务器即可运行。

![首屏](docs/screenshots/01-hero.jpg)

## 预览截图

| 关于智秀 | 获奖与荣誉 |
| --- | --- |
| ![关于](docs/screenshots/02-about.jpg) | ![荣誉](docs/screenshots/03-awards.jpg) |

| 画报（2721 张） | 专辑详情 + 悬浮播放器 |
| --- | --- |
| ![画报](docs/screenshots/04-gallery.jpg) | ![播放器](docs/screenshots/07-player.jpg) |

| 移动端首屏 | 移动端画报 |
| --- | --- |
| ![移动端](docs/screenshots/08-mobile-hero.jpg) | ![移动端画报](docs/screenshots/09-mobile-gallery.jpg) |

## 功能特性

- **开场信**：首次进入时的一封「Dear xiuqi」信笺，可跳过；每个会话只出现一次（`sessionStorage`）。
- **首屏与近期焦点**：倒计时（逐位滚动动效）+ SBS 歌谣大战 + CHU-GETHER PARTY 三张卡片，支持「添加到日历」（生成 `.ics`）。
- **关于智秀**：6 段生平（练习生时期 → BLACKPINK 出道 → 演员 → BLISSOO → 2025–2026），右侧 IG 写真拼贴随阅读吸顶。
- **音乐作品**：专辑卡片 → 详情弹窗（曲目、MV / 舞台切换、发行信息与外链）；**曲目可直接播放**。
- **悬浮音乐播放器**：底部迷你播放器，支持播放 / 暂停、上一首 / 下一首、拖动进度、播放列表（按专辑分组）、系统媒体键（Media Session）；**关闭弹窗、看大图、继续浏览其他内容时播放不中断**。
- **影视作品**：剧集卡片 + 详情弹窗 + 特别出演条。
- **获奖与荣誉**：勋章、10 项获奖、提名记录、音乐节目一位统计、榜单与美貌认可。
- **画报与瞬间**：2721 张高清图集（精选 20 张 + 微博 1566 + Instagram 1155），JS 计算的瀑布流（1 / 2 / 3 列自适应）、分类筛选（全部 / 微博 / Instagram）、分页加载、灯箱（方向感知滑动过渡、预加载相邻图片、键盘 ← → / Esc）。
- **最新动态**：重磅头条 + 分类筛选（全部 / 音乐 / 舞台 / 影视 / 荣誉 / 活动）+ 来源外链 + 官方账号导航条。
- **时间线**、**留言簿**（`localStorage` 本地存储，可点赞）、**站内搜索**（`/` 或 `Ctrl + K` 唤起）。
- **响应式**：桌面 / 平板 / 手机三档断点，移动端独立菜单；支持 `prefers-reduced-motion`。

## 技术栈与目录结构

```
.
├── index.html                 # 页面结构（所有区块 + 弹窗 / 灯箱 / 搜索 / 播放器）
├── LICENSE                    # MIT（代码）+ 素材版权说明
├── README.md
├── .gitignore
├── docs/
│   └── screenshots/           # README 配图
└── assets/
    ├── css/style.css          # 全部样式（含设计变量、响应式与动效）
    ├── fonts/                 # 本地 woff2 字体（Cormorant Garamond / Noto Serif SC / Manrope）
    ├── js/
    │   ├── data.js            # 全站内容数据：音乐、影视、动态、时间线、精选画报、获奖等
    │   ├── gallery-bulk.js    # 图集数据（2701 条，由脚本批量生成）
    │   └── app.js             # 全部交互：渲染、筛选、灯箱、搜索、倒计时、播放器…
    ├── img/                   # 图片（WebP）：精选画报 p01–p23、wb/ 微博图集、ig/ IG 图集、封面等
    └── audio/                 # 本地音频（mp3 / m4a）
```

### 设计语言

- 配色：暖纸 `#f7f2ea` / 墨 `#1b1414` / 酒红 `#6b1f2b` / 玫瑰金 `#b9935a`
- 字体：Cormorant Garamond（标题西文）+ Noto Serif SC（中文正文）+ Manrope（界面小字）
- 细节：reveal 入场动画、滚动进度条、花瓣 / 星屑装饰、深色章节的径向渐变。

## 本地运行

任选其一（推荐第二种，支持音频拖动进度）：

```bash
# 1. 最简单的静态服务器
python -m http.server 8787 --bind 127.0.0.1

# 2. 支持 HTTP Range 的 Node 静态服务器（音频可随意拖动）
node serve.js          # 端口 8787，根目录指向项目文件夹
```

然后打开 <http://127.0.0.1:8787/index.html>。

> 如果直接用 `file://` 打开 `index.html` 也能浏览，但部分浏览器对本地音频 / 字体加载有限制，建议用本地服务器。

## 部署

本站是纯静态站点，可直接部署到 **GitHub Pages**、Vercel、Netlify、Cloudflare Pages 等任意静态托管：

1. 在仓库 **Settings → Pages** 中选择 `main` 分支根目录；
2. 等待一分钟后访问 `https://<你的用户名>.github.io/<仓库名>/`。

> 注意：仓库内的音频与图片较大（约 220MB），首次加载图片较多时请耐心等待；如使用其他托管平台，无需任何构建命令，直接指定根目录即可。

## 如何更新内容

所有文案与条目都在 `assets/js/data.js`，改完保存刷新即可，无需编译：

| 想改什么 | 改哪里 |
| --- | --- |
| 近期焦点倒计时时间 | `data.js` → `dates`（`blurRelease` / `sbsStart` / `chugether`） |
| 音乐专辑 / 曲目 / 外链 / 音频 | `data.js` → `music[].tracks[]`（`audio` 字段填 `assets/audio/xxx.mp3`） |
| 影视作品 | `data.js` → `dramas` |
| 最新动态 | `data.js` → `news`、`newsFeatured` |
| 时间线 | `data.js` → `timeline` |
| 精选画报（20 张） | `data.js` → `gallery`（`credit` 决定归入「微博」还是「Instagram」） |
| 图集（2701 张） | `assets/js/gallery-bulk.js`（批量数据，通常由脚本生成） |
| 获奖与荣誉 | `index.html` → `#awards` 区块（静态 HTML） |
| 官方账号链接 | `data.js` → `links` |
| 留言簿初始留言 | `data.js` → `seedNotes` |

画报的「微博 / Instagram」分类由每张图的 `credit` 自动判断：包含「微博 / ilovemyself」归入**微博**，其余归入 **Instagram**。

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
