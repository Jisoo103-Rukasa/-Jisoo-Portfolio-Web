# 更新日志 · CHANGELOG

**JISOO ARCHIVE · 金智秀作品档案**（https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web/）
非官方粉丝站 · 酒红与奶油白复古杂志风 · 纯静态多页站点

> 本次版本 20261231z109（已发布），基于已发布的 20261231z108。
> 在线地址：https://jisooforever.click/ （腾讯云香港 · HTTPS）· https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web/ （GitHub Pages）

---

## 发布记录：2026-12-31 22:22–22:26（北京时间）· z109 画报新增 28 张微博图集（已部署且验证通过）

- **版本**：`20261231z109`（`app.js`、`gallery-bulk.js` 为 `?v=20261231z109`；`style.css` 保持 `?v=20261231z108`，`little-world.js` / `magazine-archive.js` 保持 `?v=20261231z108`）。
- **commit SHA**：`751cfc82f92f4b47b7a32e38f4571192790e3fea`（44 文件：28 张新 WebP 图 + `assets/js/gallery-bulk.js`、`assets/js/app.js`、`src/index.html`、`tools/build-pages.js`、10 个生成页、`README.md`、`CHANGELOG.md`），父提交 `6537080`（已含最新自动采集）；推送 `6537080..751cfc8`，未强推。
- **新增图片**：微博 @sooyaaa_智秀 2026-12-31 19:30 帖 18 张（标题「2026年谢谢有你们 2027年也要继续一起走下…」）；微博 @ilovemyself_forJISOO 2026-12-31 22:09 帖 10 张（标题「分享图片」）。共 28 张，转为 WebP（最长边 1400、质量 0.78），新条目置顶，画报总数 2787 → 2815（全部 2815 / 微博 1660 / Instagram 1155）。
- **GitHub Pages**：`pages build and deployment` 运行 `52980993516`（head `751cfc8`）**success**（2026-12-31T14:25:05Z，https://github.com/Jisoo103-Rukasa/-Jisoo-Portfolio-Web/actions/runs/52980993516 ）；线上 `gallery.html` 引用 `app.js?v=20261231z109`、`gallery-bulk.js?v=20261231z109`、`style.css?v=20261231z108`。
- **香港主站**：沿用既有安全发布流程（严格主机校验，不读取 / 输出凭据）；发布前已备份被替换的 12 个 z108 文件及对应 `.gz`（共 24 项）并校验；上传 40 个公开文件（12 个替换文件 + 28 张新图）的发布包 3,420,160B（SHA-256 `c69e6d34…`），40 个文件 SHA-256 与本地一致，12 个 `.gz` 解压 SHA-256 均匹配；未覆盖 `assets/data/news-live.json`（部署前后 `e0af9445…` 一致）。
- **双站验收**：香港主站与 GitHub Pages 线上画报 10 / 10 项通过：z109 版本引用正确；bulk 2795 条（总计 2815），顶部 10 条 @ilovemyself_forJISOO 22:09 + 18 条 @sooyaaa_智秀 19:30 标题 / 来源 / 时间正确；首屏 DOM 含全部 28 张新图，计数「全部 2815 / 微博 1660 / Instagram 1155」，无横向溢出；28 张新图在线上全部解码加载；无脚本报错；`gallery.html`、`app.js`、`gallery-bulk.js` 的 gzip 解压 SHA-256 与本地一致。
- **回滚方式**：GitHub 保留后续自动采集提交后 `git revert 751cfc8`（不强推）并等待 Pages 重新构建；主站用发布前备份恢复被替换的 12 个文件及对应 `.gz` 后刷新压缩缓存，并移除本次新增的 28 张图（`assets/img/wb/` 下对应 WebP），核对版本回到 z108 与 `news-live.json` 哈希。回滚仅影响本次画报新增与页面版本引用，不触碰新闻数据、图片库其他文件或生日限定逻辑。

## 2026-12-31 · 20261231z109 · 画报新增 28 张微博图集（@sooyaaa_智秀 19:30 / @ilovemyself_forJISOO 22:09）

- **版本**：`20261231z109`（`app.js`、`gallery-bulk.js` 使用 `?v=20261231z109`；`style.css`、`little-world.js`、`magazine-archive.js` 保持 `?v=20261231z108`）。画报总数 2787 → 2815（微博 1617 → 1645，Instagram 1150 不变；另含 20 张精选）。
- **新增内容**：① 微博 @sooyaaa_智秀 2026-12-31 19:30 帖 18 张（标题「2026年谢谢有你们 2027年也要继续一起走下…」）；② 微博 @ilovemyself_forJISOO 2026-12-31 22:09 帖 10 张（标题「分享图片」）。图片按站内既有规格转为 WebP（最长边 1400、质量 0.78）存入 `assets/img/wb/`，新条目按时间倒序置顶，来源分别标注「微博 @sooyaaa_智秀 · 原图」「微博 @ilovemyself_forJISOO · 原图」。
- **同步更新**：`assets/js/gallery-bulk.js` 追加 28 条（id `wb1618`–`wb1645`，原有 2767 条顺序与内容未改）；画报 / 搜索 / 页面描述中的总数文案更新为 2815；`src/index.html` 与十页同步 `app.js?v=20261231z109`，`gallery.html` 引用 `gallery-bulk.js?v=20261231z109`；`node tools/build-pages.js` 重建 10 页；未改动 CSS、导航、倒计时、新闻、杂志、品牌、小游戏、欢迎信或生日限定逻辑。

---

## 发布记录：2026-12-31 21:06–21:12（北京时间）· z108 首页页脚回弹、滚动锁 / 浮分页、指定 CTA 与移动抽屉（已部署且验证通过）

- **版本**：`20261231z108`（`style.css`、`app.js`、`little-world.js`、`magazine-archive.js` 均为 `?v=20261231z108`；十页同步引用并重建）。
- **commit SHA**：`07509010eb9b3aa92b6f9f3962758e2dbb9f2c89`（17 文件白名单：`src/index.html`、`assets/css/style.css`、`assets/js/app.js`、`assets/js/little-world.js`、`assets/js/magazine-archive.js`、`tools/build-pages.js`、`index.html`、`acting.html`、`awards.html`、`fashion.html`、`gallery.html`、`letters.html`、`magazine.html`、`music.html`、`news.html`、`timeline.html`、`CHANGELOG.md`），父提交 `29418b6`（已含最新自动采集）；推送 `29418b6..0750901`，未强推。发布后自动采集提交 `4affc7c`、`67e69b7` 仅更新 `assets/data/news-live.json`、`feed.xml`、分享页与 `assets/js/share-pages.js`，z108 仍为其祖先且未被覆盖。
- **GitHub Pages**：最终 `pages build and deployment` 运行 `52970199862`（head `67e69b7`，包含 z108）**success**（2026-12-31T13:10:31Z，https://github.com/Jisoo103-Rukasa/-Jisoo-Portfolio-Web/actions/runs/52970199862 ）；此前 `0750901` / `4affc7c` 触发的运行被更新的自动采集提交按并发策略取代（cancelled，非失败）。
- **香港主站**：沿用既有安全发布流程（严格主机校验，不读取 / 输出凭据），仅上传 14 个公开文件（10 页 + `style.css`、`app.js`、`little-world.js`、`magazine-archive.js`）。发布前已备份被替换的 z107 页面、脚本、样式及对应 `.gz` 文件（共 28 项）并校验；上传包 1,146,880B（SHA-256 `e54a817d…`），解包后 14 个文件 SHA-256 与本地一致；刷新预压缩文件后 14 个 `.gz` 解压 SHA-256 均与对应文件一致；未重传图片、未覆盖 `assets/data/news-live.json`。
- **新闻数据保留**：部署时双站 `news-live.json` 为 `f5ade59b…` 未被覆盖；随后自动采集更新为 `3b3f4372a62df8895d82be3a21ce25d3c2f9868a8233bda4245f280d7407aba9`，主站定时同步与 GitHub Pages、`origin/main` 一致（35 条 / version 2.0 不变）。
- **双站验收**：`https://jisooforever.click/` 与 GitHub Pages 的首页 / 画报 / 杂志实际引用 z108；`index.html`、`style.css`、`app.js`、`little-world.js`、`magazine-archive.js` 的 gzip 解压 SHA-256 与本地发布文件一致；线上 UI 冒烟 60 / 60（双站 1440 桌面与 390 手机：欢迎信、三倒计时 12 组数字、首页动态、About 折叠、桌面滚轮与手机触摸页脚回弹、手机抽屉 249.6px / 右对齐 24px / 小点右置 / X 44×44 右距 15px、画报档案 + 灯箱嵌套与关闭释放双锁、浮分页首屏隐藏与网格区显示、杂志 110 期及本期详情 62×44 / 原微博 50.5×24.55 透明热区、品牌 7 个 520 影像与弹窗、新闻来源 49.67×24.8 与留言墙 PJAX、筛选面板后退、杂志详情 + 灯箱后退、小游戏花路跳跳启动 / 退出）；无脚本报错。
- **回滚方式**：GitHub 保留后续自动采集提交后 `git revert 0750901`（不强推）并等待 Pages 重新构建；主站用发布前备份恢复被替换的 14 个文件及对应 `.gz` 文件后刷新压缩缓存，随后核对 `style.css?v=20261231z107`、`app.js?v=20261231z106`、`little-world.js?v=20261231z102`、`magazine-archive.js?v=20261231z106` 与 `news-live.json` 哈希。回滚范围仅这 14 个文件及对应 `.gz`，不影响新闻数据、图片库或其他工作树。
- **未测限制**：真机 iOS Safari / Android Chrome 未实测（动态地址栏、触摸滚动锁、抽屉 safe-area 需实机复核）；Chromium 非可取消 `touchmove` 下首页回弹的安全降级限制不变；公开数据中 `.fb-gate-links a`、`.nw-refs a`、`.nw-link` 无页面实例（CSS 规则已探测验证）。

## 2026-12-31 · 20261231z108 · 功能说明（已发布）

- **版本**：`20261231z108`（`style.css`、`app.js`、`little-world.js`、`magazine-archive.js` 均使用 `?v=20261231z108`，十页同步引用并重新构建）。已于 2026-12-31 21:06–21:12（北京时间）发布并验证通过，详见上方发布记录。
- **首页页脚边界回弹**：以 `.site-footer` 顶部进入视口底部为界。首次缓慢向下越界时，黑色页脚露出约 40px，同时由独立固定装饰层播放 16px / 320ms 的奶油色唇边回弹；不移动 `main` 或页脚、不改变内容点击区域、不增加页面高度，也不改动全局 `overscroll-behavior`。桌面滚轮 / 触控板连续事件按一次手势处理（间隔约 150ms），首次越界轻停约 200ms 后放行；手机在 `touchstart` 快照放行状态，边界起手慢滑只拦截一次并保持在约 40px，停顿硬上限约 200ms（180–240ms 内），到期后同一手势立即原生放行并取消未完成回位或重复校正；第二独立手势立即进入页脚；平滑回位途中新手势立即取消校正、不会第二次被拉回；快速滑动的原生惯性仅在越界不超过约 100px 时做一次温和校正，越界更远自然放行。反向、取消、多指、弹窗内滚动、键盘 / 锚点 / 程序滚动与「减少动态效果」均直接放行并清理。非首页末端严格保持 z107 原有拉伸回弹（连续两次独立手势各自拉伸并归位）。
- **画报 / 小宇宙滚动锁**：小宇宙档案开 / 关与软导航清理统一通过共享 `syncBodyLock` 重算 `is-locked`；灯箱关闭后母档案仍开则保持锁定，关闭母档案才释放；Esc 每次只关闭顶层一次（灯箱 → 母档案），X / 遮罩 / 直接关闭 / 软导航返回均恢复原页面滚动位置与焦点（软导航返回不跳页）；灯箱连续翻页保持。
- **画报浮动分页**：仅当真实 `#galleryGrid` 进入浏览阈值（`grid.top <= headerHeight - 140px`）且未接近 / 越过底部分页时显示；首屏、向上离开网格 / 小宇宙区、单页、灯箱 / 档案 / 搜索 / 菜单等覆盖时隐藏，隐藏或收起时使用 `inert`、`tabindex="-1"` 且不可见，不能 Tab 到；底部分页、计数、筛选、页码与更页后重算保留；仅可见时避让 BGM 与播放器，不遮住音乐控制。
- **跨页软导航弹窗清理**：仅在导航确认成功、替换 `<main>` 前静默关闭旧页特有的小宇宙档案、新闻详情 / 筛选面板、杂志详情 / 筛选面板与共享灯箱，清理模块 open 状态、`nw-locked` / `is-locked` 并按当前真实仍开的弹窗重算；导航失败不提前关闭，保留历史导航、返回、欢迎信、音乐与小游戏。
- **指定纯文字 CTA 与来源链接**：仅具名白名单去除装饰胶囊细框 / 半透明底 / 下划线与 11 个无独立意义尾 SVG（小宇宙 2 个书册图标、首页最新动态 2 个新闻图标、七品牌 7 个相册图标）；影视「查看作品」、首页 hero 两枚次按钮（主按钮「认识智秀」保持实心）、杂志「本期详情 / 原微博 / 访谈原文 / 来源」与来源链接白名单去装饰底 / 框，保留真实链接、整卡点击范围、按钮语义、hover / active / 键盘 focus、44px 热区与原文主按钮；其中来源白名单与杂志「本期详情」恢复旧版有效点击内边距（`2px 8px 3px`，等效 z107 的 `2px 8px` 加 1px 透明下边框），热区尺寸与 z107 一致（390 / 1440 实测：本期详情 62×44 / 62×24.55，原微博 50.5×24.55，新闻说明来源 49.67×24.8，留言墙与行内来源高度 ≥24px），视觉仍透明无框无下划线；`.fb-gate-links a` 保持原有内边距，原本无内边距的不强加。未全局清除 `.btn--ghost` / `.ui-ico` / `.chip`，其他真实图标与主要操作保持。
- **移动右侧抽屉**：宽度改为 `min(252px, 64vw)`（320 / 360 / 390 / 430 / 480 约 205 / 230 / 250 / 252 / 252px）；九项文字右对齐、距视口右 24px，当前页酒红小圆点位于文字右侧 8px、不随激活位移；整行 46px 热区；右上 X 44×44、右距 15px，320 宽屏与 logo 不重叠；短屏面板独立滚动，背景锁 / 遮罩关闭 / Esc / 焦点恢复与 safe-area 保持；未改顶部电脑导航与六处子导航。
- **验证**：Chrome 桌面 1440 与模拟手机 320 / 360 / 390 / 430 / 480 视口：滚动锁 / 浮分页 / 跨页路线 300 项、单页画报 6 项、CTA 与抽屉 299 项、来源白名单探测 15 项、热区 z107 CSS A/B 对照 44 项（390 / 1440，透明无框、hover 与键盘 focus 可见、无重叠）、首页回弹 174 项、z107 编号 137 项、关于智秀 63 项、欢迎信与小游戏 2 项全部通过；真机 iOS Safari / Android 未实测。
- **已知平台限制**：Chromium 在原生滚动已开始后会把后续 `touchmove` 标记为不可取消。此时从上方连续慢拖无法强行停在 40px，会自然滚入页脚并播放装饰回弹，若越界不超过约 100px 再温和归位；在边界起手或首个越界事件仍可取消时，按上述有限拦截执行（最长约 200ms）。真机 Safari 动态地址栏与 Android 触控行为仍需实机复核。公开数据中暂无 `.fb-gate-links a`、`.nw-refs a`、`.nw-link` 的页面实例，其样式已通过白名单规则探测验证。
- **回滚**：恢复 `src/index.html`、`assets/css/style.css`、`assets/js/app.js`、`assets/js/little-world.js`、`assets/js/magazine-archive.js`、`tools/build-pages.js` 与十个生成页到 z107 基线后重新构建，并把 `style.css` / `app.js` 版本改回 `20261231z107` / `20261231z106`、页面脚本版本改回 `z102` / `z106`；或本地整体回到 z107 基线 `701b3d4`。

---

## 发布记录：2026-12-31 18:47–19:02（北京时间）· z107 全站装饰编号清理与首页「关于智秀」精简（已部署且验证通过）

- **版本**：`20261231z107`（`style.css?v=20261231z107`；`app.js` 等脚本保持 z106）。发布内容为 10 处栏目小标题纯装饰编号、移动导航九项编号清理，以及首页「关于智秀」删除六条资料与四个统计块、正文首句合并；其余五段正文、引语、三张拼贴照片、xiuqi 署名互动、默认折叠与「展开完整介绍 / 收起介绍」按钮保留，hero 资料与倒计时原文未改。
- **commit SHA**：`7d76628b1e0f6224ea7f4e214db9584868f33fe4`（13 个文件：`CHANGELOG.md`、`src/index.html`、`assets/css/style.css` 与 10 个生成页面）。
- **GitHub Pages**：代码提交 `7d76628` 的 `pages build and deployment` 运行成功（https://github.com/Jisoo103-Rukasa/-Jisoo-Portfolio-Web/actions/runs/52950714008 ，2026-12-31T10:49:06Z 完成）；随后自动采集提交 `0ed65f0`、`d0cbc50` 触发最终 Pages 构建并成功（https://github.com/Jisoo103-Rukasa/-Jisoo-Portfolio-Web/actions/runs/52952186052 ，2026-12-31T11:00:10Z 完成，已包含 z107 与发布记录）；中间一次文档构建被新采集提交按并发策略取代，非失败。未强推。
- **香港主站**：沿用既有安全发布流程更新 10 个页面与 `style.css` 并刷新预压缩文件；更新前已备份被替换的 z106 页面 / 样式及对应 gzip 文件。
- **新闻数据保留**：部署前后 `assets/data/news-live.json` 的 SHA-256 一致（`2d3ce5a4…`），未被部署覆盖、未重传图片；随后定时自动采集把快照更新为 `ad4cc861…`（35 条，version 2.0），主站定时同步与 Pages 保持一致，采集数据未丢失。
- **双站验证**：`https://jisooforever.click/` 与 GitHub Pages 均返回 `z107`；HTML 与 `style.css` 的 gzip 解压内容 SHA-256 与发布文件一致。首页「关于智秀」默认折叠，展开后六段正文与三张图正常、首句准确、无资料 / 统计残块；栏目与导航编号已清除，九项菜单左对齐与酒红小点正常；三张倒计时、杂志 110 期、品牌 7 个 520 张、动态页、灯箱与其余页面正常；双站 390 / 1440 共 102 项检查全部通过，无横向溢出、无脚本报错。
- **回滚方式**：GitHub 侧在保留后续自动采集提交的前提下 `git revert 7d76628`（不强推）并等待 Pages 重新构建；主站用发布前备份包恢复被替换的页面 / 样式及对应 gzip 文件后刷新压缩缓存。

## 2026-12-31 · 20261231z107 · 全站装饰编号清理与首页「关于智秀」精简

- 全站栏目小标题取消纯装饰编号（01–09 与动态 02 共 10 处），保留中文栏目名、英文栏目名及 NEWS、MV 文字徽标；移动端导航抽屉九项取消前置 01–09 编号与数字列占位，原文字左对齐，保留当前页酒红小点、选中字重、点击热区与关闭 / 焦点逻辑。
- 首页「关于智秀」删除六条资料（本名 / 出生 / 出道 / 职业 / 厂牌 / 时尚）与四个统计大数字（2016 / 5 / 6 / 2026）两块，不新增替代卡片或统计；完整正文首句合并为「金智秀（김지수 / KIM JI-SOO，艺名 JISOO）是韩国歌手、演员、主持人，1995年1月3日出生于韩国京畿道。」其余五段正文、引语、三张拼贴照片、xiuqi 署名互动、徽章与默认折叠的「展开完整介绍 / 收起介绍」保留；首屏 hero 的本名、职业与资料未改。
- 出生城市：原页面写「果川市」，韩国版 Marie Claire 标签页（https://www.marieclairekorea.com/tag/%EC%A7%80%EC%88%98/ ）报道军浦、果川为就学地，未取得艺人官方出生城市证据；按稳妥口径只写省级「韩国京畿道」，不声称军浦已获官方证实。
- 其他功能与文字未改：欢迎信、三张倒计时、实时动态、新闻数据、九项导航、小游戏、杂志 110 期、品牌 7 个 520 张及原筛选 / 灯箱功能保持原样。
- 已在 Chrome 桌面 1440 与模拟手机 360 / 390 宽度验证折叠与展开、编号清理、真实年份 / 计数与原有功能；无横向溢出、无脚本报错。尚未在真机 iOS Safari 上验证。

## 2026-12-31 · 20261231z106 · 导航与移动端阅读优化

- 保留原花标、九个主栏目和搜索。顶部以文字和小圆点标明当前页，滚动时使用单层磨砂背景。手机端保留右侧菜单、独立滚动和键盘关闭。
- 音乐、杂志、画报、品牌影像弹窗、年表、实时动态沿用原分类与计数，精简筛选栏和分页外观。音乐三个锚点同步高亮，年表按手机年份栏的实际高度定位。
- 首页动态保留四条，桌面入口在标题旁，手机入口在列表下方。关于智秀可原地展开完整介绍。保留原倒计时、欢迎信、音乐和小游戏。
- 七品牌侧图使用现有授权缩略图，手机 96 × 120。品牌身份、来源、93 个企划和 520 张照片保持不变。
- 外链使用原文字。翻页、保存、返回顶部和刷新采用文字控件，保留快捷键、触控、媒体图标和灯箱布局。
- 已在 Chrome 桌面 1440 和模拟手机 360、390、430 宽度验证主要交互。尚未在真实 iOS Safari 上验证。

## 2026-12-31 · 20261231z105 · 已上线

- 时尚页新增七品牌影像档案，93 个企划共 520 张，48 张复用杂志原图。其余原图和全部缩略图使用主站版本化地址。保留企划来源、分区、年份筛选和滑动灯箱。
- 首页互动角落加入小灰尘花路跳跳，可跳过花盆和水洼、从风铃下通过，支持暂停和本机最佳纪录。
- 用户已确认本批图片和游戏角色使用授权。版权归原权利人所有，本站为非官方粉丝创作。

## 发布记录：2026-12-31 12:02 · z103 手机端杂志页年份标记与筛选工具栏间距修复（已部署且验证通过）

- **版本**：`20261231z103`（`style.css?v=20261231z103`；`app.js` 仍为 `20261231z102`）。`src/index.html` 更新样式版本并 `node tools/build-pages.js` 重建 10 页（生成页保持仓库 CRLF 约定；`search-static.js` 的 `generatedAt` 随构建更新为 2026-12-31）。
- **改动**：仅 `assets/css/style.css` 末尾 V4.1 块（`#mzGrid.magazine-list { display: flow-root; }` + `@media (max-width: 960px) { #mzGrid .magazine-grid { margin-top: 18px; } }`）。不改卡片、年份标记位置、吸顶逻辑与其他页面。
- **commit SHA**：`e363b52`（z103 修复 + CHANGELOG）→ `da4f3dd`（合并 origin/main 自动采集提交 `cba75c5`、`00cf79f`，无冲突）。推送：`git push origin main` → `00cf79f..da4f3dd`。
- **香港主站**：发布前备份相关文件（110,450B：`assets/css/style.css`、`assets/js/search-static.js`、10 个页面）；上传 `jisoo-z103-web.tar`（686,080B / 13 文件）→ 解包并重建预压缩文件。校验：`style.css` 346,524B（`.gz` 65,889B）、`index.html` 39,637B、`magazine.html` 28,908B，10 页均引用 `style.css?v=20261231z103`。
- **GitHub Pages**：`da4f3dd` 构建完成（约 1 分钟后 `magazine.html` 已引用 `style.css?v=20261231z103`）。
- **线上验证**（`https://jisooforever.click` 与 `https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web` 各 **5/5**）：360 / 390 / 430 / 960 / 1440 宽度下工具栏底边到首个年份标记「2027」顶部：10 / 10 / 10 / 7 / 15px，无重叠、无横向滚动、110 本卡片正常、无脚本报错；截图 测试截图。

---

## 2026-12-31 · 线上体检 + 手机端杂志页年份标记被工具栏遮挡修复（z103）· 已发布并验证通过

> 状态：**已部署且验证通过**（2026-12-31 12:02 北京时间，主站与 GitHub Pages 均已上线 `20261231z103`，详见上方「发布记录」）。

- **线上体检（只读，未改文件）**：主站 `https://jisooforever.click/` 桌面 1440 + 手机 390/360（补测 430/768/960/1024–1920）共 11 页，滚到底触发懒加载并操作首页入场信/搜索、手机菜单、杂志排序下拉/底部筛选/灯箱、动态详情/筛选/加载更多、小宇宙弹窗、画报灯箱、时间线详细等。脚本报错 0、请求 4xx/5xx 0、破图 0、横向滚动 0、文字裁切溢出 0、链接/锚点/重复 ID 正常。
- **修复问题**：`magazine.html` 手机端（≤960px）筛选工具栏底边压住第一个年份标记「2027」顶部约 8px（360/390/430/768/960 复现；桌面 1440 贴边 1px 不可见）。根因：`#mzControls` 的 `margin-bottom`（14px）与 `#mzGrid .magazine-grid` 的 `margin-top`（12px）发生外边距合并，实际间距只有 14px，而年份标记 `top: -22px` 浮在网格上方。修复（`assets/css/style.css` 末尾 V4.1 块，z103）：`#mzGrid.magazine-list { display: flow-root; }` 阻止外边距合并 + `@media (max-width: 960px) { #mzGrid .magazine-grid { margin-top: 18px; } }`。修复后工具栏底边到年份标记顶部：手机 10px（≤600）/ 7px（768–960），桌面 15px；不改卡片、年份标记位置、吸顶逻辑与其他页面。
- **版本**：`style.css?v=20261231z103`（`src/index.html` + `node tools/build-pages.js` 重新生成 10 页；`search-static.js` 的 `generatedAt` 随构建更新为 2026-12-31）。
- **本地验证**（本地预览）：360/390/430/600/768/960/961/1024/1440 均无重叠、无横向滚动、无报错；手机筛选 2020（6 本，仅「2020」标记，间距 10px）、灯箱 1/8、软导航切走再切回正常；桌面排序「最早刊期优先」（2016 起，标记 2016–2019）正常。截图 测试截图。
- **未处理（有意保留）**：画报页底部悬浮分页胶囊 / 左下角音乐悬浮条在部分滚动位置盖住内容，属既有 `position: fixed` 悬浮控件设计，未改；线上动态页走 Supabase DB（81 条）而静态兜底 `news-live.json` 为 35 条，属数据层现象，未改。

---

## 发布记录：2026-12-31 01:09–01:13 · z101 实时动态 V2.0 + z102 画报页「智秀的小宇宙」（已部署且验证通过）

- **版本**：`20261231z102`（`app.js?v=20261231z102`、`style.css?v=20261231z102`、`little-world.js?v=20261231z102`、`little-world-data.js?v=20261231z102`；`news-core.js?v=20261230z101` 未变）。同时上线 z101（实时动态 V2.0）+ z102（小宇宙）。
- **发布内容**：① 实时动态 V2.0：相关性/事件去重/重要度/来源实名/展示层合并，首页最新动态（1 重要 + 3 最新）、news.html 新工具栏/日期分组列表/详情弹窗/手机底部筛选面板、标题与标签统一站点体系；静态快照 35 条已发布唯一事件 + 私有队列 150 条；采集器与 Edge Function 源码接入新规则（Edge Function 未部署、DB 迁移未执行）。② 画报页「智秀的小宇宙」：两入口卡（月熊封面 `DALGOM_001_2018-07-06-ig-story.jpg`；小灰尘官方透明 PNG）、同页档案弹窗（月熊 21 张 / 小灰尘 16 张独立图集、复用画报灯箱、懒加载、滚动恢复）、独立资源目录 `assets/img/little-world/`（37 原图 + 39 缩略图，原画报图库未改）。
- **commit SHA**：`d758b5a`（z101 代码/数据/页面）→ `bb58ba1`（z101 CHANGELOG）→ `d21cea6`（标题字体）→ `01d97fe`（栏目标题/标签/徽标）→ `e103fdb`（z102 小宇宙）→ `397eb8c`（z102 CHANGELOG）→ `64d9573`（月熊封面）→ `c918856`（去掉档案说明/资料来源）→ `af746d6`（Actions 缓存私有队列 + `.gitignore`）→ `7c43812`（合并 origin/main 自动采集提交，冲突保留新快照与 mv-track 更新）。推送：`git push origin main feat/gallery-little-world feat/news-v2` → `c1288de..7c43812`。
- **香港主站**：
  - 发布前备份相关文件（423,298B：10 个页面 + `app.js` / `style.css` / `news-live.json` / `mv-track.json` 及其 `.gz`）。
  - 更新站点文件并重新生成预压缩资源。
  - 01:10 的自动同步曾用旧快照覆盖动态。Pages 构建完成后重新同步并压缩，恢复为 35 条已发布动态。同期 MV 播放量更新正常。
- **GitHub Pages**：Actions `pages build and deployment` 对 `7c43812` 构建成功（17:09:25Z 开始，约 3 分钟）；`gallery.html` 29,677B、`little-world.js` 9,936B、`news-core.js` 42,897B、`style.css` 345,558B、`news-live.json` version 2.0 / 35 条、`assets/img/little-world/...` 均 200。
- **线上验证**：
  - 主站 curl：页面 / 脚本 / 样式 / 快照 / 小宇宙代表图与原图均 200；`gallery.html` 含 `data-lw-open="dalgom|shumon"`、`lwModal`、`little-world*.js?v=20261231z102`；`news.html` 含 `newsBar` / `newsDetail` / `app.js?v=20261231z102`。
  - 主站 Playwright 冒烟（本地脚本，桌面 1440 + 手机 390）**13/13**：画报页小宇宙两卡与代表图（月熊封面 DALGOM_001）、原瀑布流保留未混入、月熊弹窗（21 张 = 5+13+3、无档案说明/资料来源）、灯箱 1/21 原图加载、小灰尘弹窗（16 张 = 3+1+4+4+4、透明 PNG 3）、手机 390 两卡并排紧凑与弹窗无溢出、画报页无 404/报错；news.html 工具栏 46px / 重要动态 / 列表、DB 模式 49→35 去重、搜索「生日贺卡」1 条；首页 1 重要 + 3 最新、来源实名；首页/动态页无 404/报错。截图 测试截图。
  - GitHub Pages Playwright 冒烟（本地脚本）**7/7**：小宇宙两卡与代表图、月熊弹窗 21 张 + 灯箱 1/21、小灰尘弹窗 16 张 + 透明 PNG 3、news.html 工具栏/重要动态/列表、搜索「生日贺卡」1 条、无 404/报错。
- **遗留 / 待确认**：① 小宇宙 37 张图片再发布授权待用户确认（来源公开，网站再发布授权待核）；② 生产数据库迁移未执行（`20261230_v1.6_news_quality.sql`、`20261230_v2_news_dedup.sql`），Edge Function 未部署（需 Supabase CLI / Deno 环境）；③ GitHub Actions 定时采集将在下次运行使用新采集器（首次无缓存，会从公开快照迁移队列），若产生新提交需留意；④ `feed.xml` / `share/` 未重新生成；`admin-news.html` 版本仍为旧版（未改动）。

---

## 2026-12-31 · 画报页新增「智秀的小宇宙 / JISOO'S LITTLE WORLD」板块（z102）· 已提交未发布（分支 feat/gallery-little-world，本地预览待确认）

> 状态：**已部署且验证通过**（2026-12-31 01:09–01:13 北京时间，随 z101 + z102 一并发布；代码提交 `e103fdb` → `397eb8c` → `64d9573`（月熊封面）→ `c918856`（去掉档案说明/资料来源）→ `af746d6`（Actions 队列缓存）→ `7c43812`（合并 origin/main 自动采集提交）；`main` 已推送 `c1288de..7c43812`，香港主站与 GitHub Pages 均已上线 z102，详见下方「发布记录」）。按用户效果图（仅作方向）与要求，在 `gallery.html` 原有标题/简介下方、原图集筛选栏与瀑布流上方新增独立板块，并新增同页档案弹窗；未新增顶部导航项、未改其他页面、未改画报瀑布流/筛选/原有图片。

### 一、板块与交互
- **位置**：`gallery.html` 的 `#littleWorld`（`<section id="gallery">` 内，原 `.section-head` 之后、`.gallery-toolbar` 之前）；标题「智秀的小宇宙 / JISOO'S LITTLE WORLD」（居中，两侧细线），延续画报页深色背景 `#120c0d`、米白文字、玫瑰/酒红点缀与细边框，无大面积渐变/闪烁/复杂动画。
- **两个入口卡片**（整卡可点击，`data-lw-open="dalgom|shumon"`）：
  - 月熊 DALGOM：代表图 `solo/2022-07-15-weverse.jpg`（智秀 2022-07-15 公开 Weverse 原照，缩略图 900px WebP），文案「月熊 / DALGOM / 2015.05.15 · 马尔济斯犬 / 查看档案 ↗」。
  - 小灰尘 SHUMON：代表图 `official_character_png/SH-land-finalsh-P-001.png` 官方透明角色图（米白底展示），文案「小灰尘 / SHUMON / 智秀亲手创作的角色 / 查看档案 ↗」。
  - 电脑端两卡横向并排、图文左右排列（图片占卡片约 42%）；手机端（≤720px）两卡并排、图片在上文字在下，单卡约 260px 高，不占满首屏；悬停轻微上浮 + 图片 1.03–1.04 缩放，尊重 `prefers-reduced-motion`。
- **独立档案弹窗 `#lwModal`**（同页打开，不跳转；深色画报风格，电脑居中 / 手机底部面板）：
  - 月熊档案：中文简介、事实（英文名 DALGOM（달곰；亦称 Bandalgom / 반달곰）、生日 2015 年 5 月 15 日、品种 马尔济斯犬、与智秀从练习生时期相伴）、「与智秀的故事」、分类图集「月熊独照 5 / 与智秀的合照 13 / 公开日常 3」、档案说明、资料来源（10 条）、版权说明。
  - 小灰尘档案：中文简介、事实（英文名 SHUMON（슈몬）、中文 小灰尘、创作者 金智秀 JISOO、起源 中学时期的手绘灰尘团）、「创作背景与灵感」、分类图集「官方角色形象 3 / 与智秀的合照 1 / 官方周边 4 / 地区快闪限定 4 / 联名与合作 4」、档案说明（尘团/logo 为装饰素材、其他 IP 不归为 SHUMON）、资料来源（16 条）、版权说明。
  - 文字全部依据两个素材包内 `README.md`、`image-manifest.csv`、`WORKBUDDY_GUIDE.md`；未编造生日/创作日期/形态名/角色数量，未把其他宠物或 IP 归为月熊 / SHUMON；月熊「公开日常」中 2025-01-09 双犬拼图明确标注「月熊（白）与 Kuma（棕）同框（非单照）」。
  - 弹窗支持内部滚动、× / 遮罩 / Esc 关闭；打开记录滚动位置、关闭后恢复原页面位置；`body.lw-locked` 锁定背景滚动；软导航离开画报页时自动关闭。
- **灯箱（复用画报 `#lightbox`）**：点击任意缩略图调用 `window.JISOO_ARCHIVE_LIGHTBOX.open(flat, index)`——当前档案内左右翻页（键盘 ←/→、按钮）、手机滑动、图片序号、关闭、保存原图；月熊图集固定 21 张、小灰尘固定 16 张，**各自独立不串图**；图注含真实来源、日期/日期类型、分组与版权说明。
- **懒加载**：入口卡片只加载代表图缩略图；档案内 37 张缩略图 `loading="lazy"`，点击后才在灯箱加载高清原图（原文件字节，不拉伸、不裁剪、保持比例）。

### 二、素材与图片规则
- **来源**：月熊和小灰尘授权素材包，原包未修改。
- **正式展示图（`display_role = gallery`）共 37 张**：
  - 月熊 21 张（清单 21 张全部为 gallery）：单照 5（`solo/`：2022 Weverse 原照、2018-07-06 早期日常 3 张、2023 Dior 宠物包）、智秀合影 13（`with_jisoo/`）、公开日常 3（`broadcast_stills/DALGOM_010` 2018 SBS 节目图、`social_stills/DALGOM_046` 2021 公开自拍截图、`friends/2025-01-09-dalgom-kuma` 双犬拼图）。
  - 小灰尘 16 张：官方角色透明 PNG 3（`official_character_png/SH-land-finalsh-P-001~003`）、与智秀合照 1（`with_jisoo/2025-03-25-jisoo-ig.jpg`）、官方周边 4（`merch/`：2026 会员礼盒、AMORTAGE Baby / 靠垫 / 挂件）、地区快闪限定 4（`regional/sg-black|pink|combination|pouch`）、联名与合作 4（`music_collab/SHUMON_011|012` Sun Showers、`collab_products/hello-kitty-mirror.png`、`events/kaohsiung-announcement-more.jpg`）。
- **未进入正式图集**：小灰尘 `decoration` 7 张（品牌 logo + 官网尘团透明 PNG 6 张）、`reference` 21 张（官网手机版同款 9、favicon 2、商品说明长图 5、低清同产品视角 2、生活衍生造型参考 1、区域媒体拼图 1、Hello Kitty 手镜详情长图 1）均未复制进站点；月熊清单全部为 gallery，无参考图混入。`friends/` 双犬图已单列并注明对象，不混入月熊单照。
- **存储（独立目录，不混入原画报）**：`assets/img/little-world/dalgom/**`（21 个原图，与素材包 SHA256 逐张一致）、`assets/img/little-world/shumon/**`（16 个原图，SHA256 一致）；缩略图 `assets/img/little-world/thumbs/dalgom|shumon/*.webp`（39 张：37 张 640px + 2 张代表图 900px，等比缩放、PNG 保留透明通道）。原 `assets/img/gallery/`、`assets/img/wb/` 等画报图库未改动、未删除、未替换；全站原图库数量不变（画报页仍为 2787 张）。
- **版权**：全部素材 `rights_status = 来源公开，网站再发布授权待核`；弹窗「资料来源」与「版权说明」已标注「素材来自公开网页与官方渠道，版权归原权利人所有；仅作非商业粉丝档案展示，网站再发布授权待核，确认具备展示权限后再发布」。本次仅本地预览，未公开发布。

### 三、文件与版本
- 新增：`assets/js/little-world-data.js`（由脚本生成，30KB：2 个档案、37 张图、8 个分组、事实/故事/说明/来源）、`assets/js/little-world.js`（弹窗渲染、事件委托、灯箱调用、滚动恢复、键盘/软导航处理）、`tools/build-little-world-data.mjs`（读取素材包清单生成数据并校验文件存在；`--dalgom` / `--shumon` 可指定路径）、`assets/img/little-world/**`（37 原图 + 39 缩略图，约 8.4MB）。
- 修改：`src/index.html`（画报页 `#littleWorld` 板块 + 共用 `#lwModal` 弹窗节点；`style.css` / `app.js` 版本 → `20261231z102`）、`assets/css/style.css`（末尾 V4.0 小宇宙样式，仅 `.lw-*` / `#littleWorld` / `#lwModal`）、`assets/js/app.js`（`syncBodyLock()` 增加 `isOpen('#lwModal')`，仅 1 处）、`tools/build-pages.js`（画报页 `pageScripts` 增加 `little-world-data.js?v=20261231z102`、`little-world.js?v=20261231z102`）、重建的 10 个页面（版本号；`gallery.html` 新增板块、弹窗与脚本；其余 9 页仅版本号与共用弹窗节点）。
- 未改：顶部导航、其他页面内容与功能、画报原有标题/简介/文字/图片/分类/筛选/瀑布流/灯箱/翻页、实时动态 z101 功能（已回归）、`assets/js/search-static.js`。
- 工具（本地工具，不提交）：`import-little-world.py`（复制原图 + SHA 校验 + 生成 WebP 缩略图）、`little-world-qa.mjs`（前端回归）、`little-world-assets-report.json`（素材导入报告：各分类数量/大小/SHA）。

### 四、测试与验证（本地 本地预览，真实数据）
- 素材校验（Python）：月熊 21/21、小灰尘 16/16 原图与素材包 SHA256 逐张一致、无多余文件；`little-world-data.js` 引用 37 张原图 + 37 张缩略图 + 2 张代表图缩略图全部存在；缩略图 39 张；装饰/参考素材 28 张未复制。
- 本地验收脚本（Playwright + 系统 Chrome）：电脑 1440 **25 / 25**；手机 360 / 390 / 430 各 **26 / 26**。覆盖：板块位置（标题下方、筛选栏/瀑布流上方）、标题文案、两卡文案与代表图加载、电脑并排/手机并排紧凑（≤320px 高）、无横向溢出、未新增导航项、原画报瀑布流与筛选保留且未混入小宇宙卡片；月熊弹窗内容/分组 5·13·3=21/内部滚动/无破图；点击缩略图灯箱 1/21、→ 2/21、← 1/21、手机左滑、关闭灯箱后弹窗保留、关闭弹窗恢复滚动位置；小灰尘弹窗内容/分组 3·1·4·4·4=16/透明 PNG 米白底（`rgb(244, 237, 228)`）；小灰尘灯箱 1/16 → 2/16 不串图；遮罩关闭；原画报 Instagram 筛选（1155 张）与分页（第 1 页 → 第 2 页）正常；软导航首页→画报后板块与弹窗正常；其他 5 页无 404/无 JS 报错。
- 回归：`news-v2-qa.mjs` 桌面 41/41、手机 390 43/43（`syncBodyLock` 改动未影响动态页）；`test-news-quality.mjs` 102/102。
- 截图：测试截图（desktop / m360 / m390 / m430 的 `gallery-section`、`dalgom-modal`、`shumon-modal`、`dalgom-lightbox`）。仅模拟视口，未做真机 Safari。

### 五、追加修订（00:58 用户反馈：更换月熊封面）
- 用户指定用 `DALGOM_001_2018-07-06-ig-story.jpg` 作为月熊档案封面（原为 `solo/2022-07-15-weverse.jpg`）。
- 改动：`tools/build-little-world-data.mjs` 中月熊 `rep` 改为 `solo/DALGOM_001_2018-07-06-ig-story.jpg`（credit：JISOO 公开 IG Story（2018-07-06，TheQoo 存档）），「月熊独照」组顺序随之为 001 打头（001 → 002 → 003 → 2022 Weverse → 066，共 5 张不变）；重新生成 `assets/js/little-world-data.js`；`assets/img/little-world/thumbs/dalgom/dalgom-solo-DALGOM_001_2018-07-06-ig-story-rep.webp`（900px）新代表图缩略图，删除旧代表图缩略图 `…weverse-rep.webp`（仅生成缩略图，原图保留）；`src/index.html` 入口卡片图片/尺寸（1241×1516 比例 → width 900 height 1100）同步；`style.css` 对月熊卡片封面加 `object-position: 50% 22%`，1:1 裁切保留头部；`gallery.html` 重建。小灰尘封面与全部图集/文案/交互不变。
- 复测：`little-world-qa.mjs` 桌面 **27/27**、手机 360/390/430 各 **28/28**（新增断言：入口代表图与弹窗封面均为 DALGOM_001_2018-07-06-ig-story.jpg）；截图 测试截图、`*-dalgom-modal.png` 已更新；版本仍 `20261231z102`。

### 六、追加修订（01:03 用户反馈：去掉「档案说明」「资料来源」）
- 用户要求月熊与小灰尘档案里的「档案说明」和「资料来源」不要。`assets/js/little-world.js` 不再渲染 `.lw-notes` 与 `.lw-sources` 两个区块（数据文件中的 notes/sources 保留不动，仅不展示）；弹窗末尾只保留一行简短版权说明（`.lw-rights`：「素材来自公开网页与官方渠道，版权归原权利人所有；仅作非商业粉丝档案展示，网站再发布授权待核，确认具备展示权限后再发布。」）；`style.css` 删除不再使用的 `.lw-notes` / `.lw-sources` 规则。图片真实来源仍见缩略图图注与灯箱图注。
- 复测：`little-world-qa.mjs` 桌面 **27/27**、手机 360 / 390 / 430 各 **28/28**（断言更新：弹窗不含 `.lw-notes` / `.lw-sources` 与「档案说明 / 资料来源」文字，保留版权说明）；截图 测试截图 已更新；版本仍 `20261231z102`。

### 七、待确认 / 下一步
- 等用户本地预览确认后再推送 / 合并 / 部署；线上仍为 z100，`main` 未动。分支依赖关系：`feat/gallery-little-world`（z102）基于 `feat/news-v2`（z101）；发布时需一并发布两分支改动，或先合并 z101 再合并 z102（两分支的 CHANGELOG / 页面版本需统一）。
- 版权：37 张图片均为来源公开但再发布授权待核；用户需确认具备展示权限（或提供授权说明）后再发布上线；若某张不允许，可只保留来源链接或删除对应条目（修改 `tools/build-little-world-data.mjs` 的分组映射后重新生成，或直接从 `little-world-data.js` 移除并重新导入）。
- 入口代表图/缩略图为 WebP（原图字节保留用于灯箱）；未新增搜索索引条目（画报搜索仍只覆盖原画报）。
- 未新增顶部导航项（按要求）。

---

## 2026-12-31 · 实时动态系统 V2.0 优化（z101）· 已提交未发布（分支 feat/news-v2，本地预览待确认）

> 状态：**已部署且验证通过**（2026-12-31 01:09–01:13 北京时间，随 z102 一并发布；分支 `feat/news-v2`，提交 `d758b5a` → `bb58ba1` → `d21cea6` → `01d97fe`，已合并入 `main` `7c43812` 并推送 `c1288de..7c43812`，香港主站与 GitHub Pages 均已上线，详见下方「发布记录」）。按用户提供的两张效果图（仅作设计方向）与要求，优化实时动态的采集/审核/去重逻辑、首页「最新动态」模块与 `news.html` 电脑/手机布局；未改全站导航、三个倒计时、音乐播放器、其他栏目与图片资源，未新增顶部「动态」导航入口。

### 一、采集与审核规则（`supabase/functions/collect-news/news-core.mjs` V2.0）
- **只收录 JISOO 个人核心内容**：新增 `assessRelevance()`——未提及 JISOO、标题主体为其他成员（Jennie / Lisa / Rosé 等）、仅命中 BLACKPINK 关键词的团体通稿、饭圈应援/打投/集资/代购/营销推广、未经证实的传闻与私生活爆料 → 拒绝（保留在私有队列，不进公开动态流）；团体活动中标题明确含 JISOO 个人内容的报道保留（如扎克伯格年终合照）。官方来源（A/B）允许标题未点名但正文明确提到 JISOO。
- **Google News 不再仅凭 BLACKPINK 关键词判断相关**：`news-sources.json` 移除 Google News 的 BLACKPINK 过滤词（`relevanceMode: subject`），搜索聚合/媒体来源必须标题点名 JISOO；韩文「지수」按人名上下文识别（排除「주가지수」等非人名用法与「수지」）。
- **事件级去重增强**：`extractEntities()` 增加具体产品线/活动实体（`dior addict`、`birthday`、`zuckerberg`、`met gala`、`paris fashion week`、`npop` 等，优先于泛品牌/泛杂志）；`extractDates()` 支持微博 `YYMMDD`（如 261230）与韩文日期；`sameEvent()` 仅共享泛实体（如都只提到 Dior / VOGUE）时需标题高度相似且 24 小时内，避免不同活动误合并；修正「저커버그」被误判为杂志封面（`커버`）的问题；`detectType()` 品牌/产品线优先并修正 Dior Beauty 归类。
- **翻译 / 摘要 / 分类 / 审核分离**：`ingestItem` 与 Edge Function 均先做相关性判定，再按规则/AI 判定发布；标题仅标题时不生成摘要（`summary_zh` 为空，不编造正文/时间/数字/图片/来源）；未核实内容留在待审核区（D 级来源默认 pending，不自动发布）。
- **重要度与首页选取**：新增 `importanceScore()` / `isImportant()` / `pickHomeNews()`——优先新专辑、正式官宣、新广告、新杂志、公开活动及重要个人动态；普通消息按实际发布时间倒序；首页最多 4 条 = 1 条重要 + 3 条最新（无重要动态时最新 4 条；同事件不重复；不足按实际数量）；维基百科条目修订不计入重要动态。
- **来源实名**：新增 `SOURCE_LABELS` / `sourceLabelOf()` / `displaySourceOf()`——公开快照每条带 `source_name`；Google News 条目优先显示真实媒体名（`媒体名（Google News）`）；前端不再出现 `wb_echo`、`google_news_ko` 等内部代码。
- **展示层合并去重**：新增 `mergeDuplicates()`（与采集端同一份规则）——同一事件多来源合并为一条主记录，其余链接写入 `references`，`merged_ids` 记录被合并 ID（旧分享链接 / `#nw-<id>` 仍可定位到合并后主记录）；主记录优先级：置顶 > 来源等级 > 官方/已核实/报道 > 中文标题 > 有摘要/封面 > 更早发布。
- **信息源分级**（`news-sources.json` v2.0）：A = JISOO 官方 YouTube / BLISSOO 官网 / 官方微博 / X / Instagram；B = BLACKPINK 官方 YouTube；C = Wikipedia；D = Google News（EN/KO）、微博粉丝站（Echo / StarDust，仅作补充线索）、Naver；`autoPublishOfficial: true`，A/B 允许官方中文内容自动发布，C 需 AI 通过 + 实质正文 + 中文标题，D 始终待审核。未配置的 X / Instagram / Naver 仍保持禁用，未假装接入。
- **共用与降级**：Edge Function `index.ts` 与静态采集 `tools/collect-news.mjs` 均接入 `assessRelevance` 与 `news-core.mjs`；新增 `tools/build-news-core.mjs` 生成浏览器版 `assets/js/news-core.js`（`--check` 校验同步）；Edge Function 仍对新增列缺失自动降级；旧 `news-live.json` 的待审条目迁移到私有队列 私有采集队列（已 gitignore）。

### 二、已发布旧数据规范化（先备份，不删除历史）
- **备份**（执行前）：本地资料包 —— 旧 `assets/data/news-live.json`（101 条）、`news-sources.json`、`app.js` / `style.css` / `news-config.js` / `news-covers.js` / `admin-news.js` / `share-pages.js`、`src/index.html`、`news.html` / `index.html` / `admin-news.html` / `feed.xml`、`tools/collect-news.mjs` / `build-feed.mjs` / `build-share.mjs` / `build-pages.js`、`supabase/functions/collect-news/index.ts`、`supabase/schema.sql`、`.github/workflows/collect-news.yml`、旧私有队列 `news-queue.pre.json`，以及只读导出的数据库已发布行快照 `news-db-published.json`（49 行，公开 anon 只读接口，未写生产库）。
- **数据变化**（`tools/news-normalize-published.mjs`，离线运行；报告 本地验收脚本）：
  | 项目 | 改动前 | 改动后 |
  | --- | --- | --- |
  | 公开静态快照 `assets/data/news-live.json` | 101 条（其中已发布 3、待审核 98 条混在公开文件；含内部代码 source_id） | **35 条**（仅已发布、已去重合并、`source_name` 实名、含 `importance` 与 `references`；无待审 / 日志 / 内部 ID 字段） |
  | 数据库已发布行（公开快照） | 49 条（含重复事件） | 与旧快照 3 条合并为 52 条池 → **35 条唯一事件**（合并 7 组、归档 17 条，`merged_into` 关联，不删除） |
  | 私有队列 私有采集队列 | 99 条（旧分支队列） | **150 条**：published 35 / archived 17（被合并归档）/ pending 82 / rejected 16（按相关性判定拒绝：团体通稿、其他成员为主等，保留原因） |
- **实际案例验证**（规则单测 + 浏览器 QA 均通过）：
  - **生日贺卡**：wb_echo（`9e7ee49d`）与 wb_stardust（`96e3d1b2`）同事件合并为 1 条，保留 2 个来源链接；`event_key = jisoo|social|birthday|2026-12-30`。
  - **扎克伯格合照**：Google News EN（`fc1f59e5`）与 KO（`cc9c4945`）同事件合并为 1 条，保留 2 个来源链接；韩文「저커버그」不再误判为杂志封面。
  - **Dior Addict**：Google News EN（`f0426dfe`）、wb_echo（`b6522619`、`bba10a6c`）3 条同事件合并为 1 条，保留 3 个来源链接；与「Dior 新年造型」「Dior 新光芒（多人活动）」不误合并。
- **数据库迁移仅准备、未执行**：`supabase/migrations/20261230_v1.6_news_quality.sql`（来源分级/新增列/索引/管理端来源列表）与 `supabase/migrations/20261230_v2_news_dedup.sql`（先建备份表；按 `event_key` 合并已发布重复行：参考链接写入 `news_references`、重复行改为 `archived` + `merged_into` + `merged_at`，不删除任何行；含只读预览 SQL 与回滚 SQL）。需用户确认后由人工在 Supabase SQL Editor 执行，并重新部署 Edge Function；未操作生产数据库。

### 三、首页「最新动态」模块（仅改倒计时下方模块）
- 标题保留 `NEWS 最新动态 / LATEST` 与「她最近的消息，都在这里。」；右上角与底部为「查看全部动态 →」（指向 `news.html`）；原描述文字（「首页展示最新 6 条」已过时）移除；其他模块、三个倒计时、导航未改。
- 默认最多 4 条（1 条重要动态 + 3 条最新；无重要动态时按最新时间 4 条；同事件不重复；不足 4 条按实际数量显示）；只使用已发布并经展示层合并去重的条目。
- 电脑端：左侧重点动态（有真实配图时显示 16:10 封面；无图纯文字），右侧 3 条简洁图文列表（标题、分类 · 来源 · 时间、右侧小缩略图；无图不留空）；细分隔线，无卡片阴影/大圆角/渐变。
- 手机端（≤960px）：4 条纵向紧凑排列（含重点动态统一为紧凑行），标题与来源在左、小缩略图在右（无图不留空占位），默认不显示长摘要；顶部重复的「查看全部动态」隐藏，仅保留底部入口。
- 点击任意条目打开详情弹窗（完整摘要、北京时间与韩国时间、全部来源、原文链接、分享）；外链图片加载失败自动隐藏缩略图，不显示破图 / 占位。

### 四、独立动态页 `news.html`（优化现有页面，未新建页面）
- **头部紧凑化**：保留标题与介绍文字；标题 26–40px（手机 26px），顶部留白由 160px 降至约 100px（桌面）/ 86px（手机），仍保证首屏不被固定导航遮挡；状态条区分「最新内容」发布时间与「最近采集检查」时间，并显示收录动态数与刷新按钮。
- **动态流**：重要官宣最多突出 1 条（仅默认视图，取重要度最高且已发布的一条）；普通新闻为单列紧凑列表，按实际日期分组（今天 / 昨天 / 具体日期「M 月 D 日」；跨年带年份）；无配图直接文字显示，不使用渐变、JISOO 水印或空白占位图；电脑端行高约 84px，手机端普通动态约 84–110px（长标题自然增高），一屏约 3–4 条。
- **详情**：点击任意条目打开弹窗（电脑居中 / 手机底部面板），显示完整摘要（无摘要时如实提示「暂无更多摘要」，不编造）、北京时间与韩国时间、原文标题、全部来源（主来源 + 参考来源，真实来源名与原文链接）、「查看原文」与「分享」；支持 × / 遮罩 / Esc 关闭，关闭后保持原浏览位置；`#nw-<id>` 锚点与旧被合并 ID 仍可打开对应合并后条目。
- **电脑端工具栏**：合并为单行（高 46px）：分类 / 来源 / 时间 下拉 + 搜索框 + 结果数量；下拉为奶油底圆角菜单（✓ 高亮、来源菜单内部滚动、选中即生效收起、外部点击 / Esc 关闭、一次只展开一个、↑↓ 移动焦点）；不写死年份、来源或数量。
- **手机端（≤960px）**：44px 紧凑栏「筛选 ｜ 共 N 条 ｜ 搜索图标 ｜ 最新优先 ▾」；点「筛选」从底部弹出圆角面板（分类 / 时间 / 来源，草稿「查看 N 条」动态更新，底部固定「重置」「查看 N 条」）；应用后关闭并展示结果；重开回显已应用条件；× / 遮罩 / Esc 关闭不应用草稿并解除滚动锁定；排序菜单支持最新 / 最早优先；搜索图标展开紧凑搜索框。
- **保留功能**：加载更多、分享、原文、搜索、RSS（`feed.xml`）、刷新按钮、动态数量统计、软导航切回重渲染、DB → 静态快照 → 历史归档三级回退。自动检查（每 4 分钟）发现更新时静默拉取、不重排页面，仅提示「有 N 条新动态 · 查看更新 / 稍后」，避免阅读位置跳动；无新消息不重复提示。

### 五、文件与版本
- 新增：`supabase/functions/collect-news/news-core.mjs`、`assets/js/news-core.js`（浏览器版，自动生成）、`tools/build-news-core.mjs`、`tools/news-normalize-published.mjs`、`tools/test-news-quality.mjs`、`supabase/migrations/20261230_v1.6_news_quality.sql`、`supabase/migrations/20261230_v2_news_dedup.sql`。
- 修改：`tools/collect-news.mjs`、`supabase/functions/collect-news/index.ts`、`news-sources.json`、`assets/data/news-live.json`、`assets/js/app.js`（新闻模块 V2.0 + 首页 `renderHomeNews`）、`assets/css/style.css`（末尾 V3.0 / V3.0.1 动态模块样式，仅作用于首页最新动态与动态页）、`src/index.html`、`tools/build-pages.js`、重建的 10 个页面（版本号 + 共用动态详情弹窗节点）。
- 版本：`app.js?v=20261230z101`、`style.css?v=20261230z101`、`news-core.js?v=20261230z101`（其余资源版本未变）；`node tools/build-pages.js` 重建 10 页。
- 未改：全站导航、三个倒计时、音乐播放器、杂志 / 画报 / 时尚 / 影视 / 荣誉 / 年表 / 留言页面内容与图片资源、`search-static.js`、`feed.xml`、`share/` 分享页。

### 六、测试与验证（本地）
- 规则单测 `node tools/test-news-quality.mjs`：**102 / 102** 通过（信息源分级、发布判定、原文/标题规则、结构化事件去重、采集合并/升级、相关性判定 13 项、实际案例 18 项、采集器相关性/传闻/饭圈/来源实名/公开快照 13 项）；`node tools/build-news-core.mjs --check` 同步。
- 浏览器回归 本地验收脚本（Playwright + 系统 Chrome，本地 本地预览，DB 模式真实数据）：电脑 1440 **38 / 38**；手机 360 / 390 / 430 各 **40 / 40**。覆盖：首页 4 条与 1+3 选取、来源实名、无摘要/占位、两列/单列布局、点击详情与 Esc 关闭；动态页紧凑标题区（不遮挡栏目小标）、状态条时间区分、重要官宣 ≤1 与日期分组、单列流、无渐变占位、手机行高 80–110px、电脑单行工具栏与下拉（奶油底 / ✓ / 内部滚动 / 单开 / Esc / 外部点击 / 选择生效收起 / 时间筛选）、手机 44px 栏 + 底部面板（草稿 / 应用 / 回显 / 重置 / × 与遮罩关闭 / 排序）、加载更多、搜索、手动刷新、静默自动检查不跳动、关闭详情保持滚动位置；实际案例「生日贺卡 / 扎克伯格 / Dior Addict」各仅 1 条且详情来源数 2 / 2 / 3；首页 → 动态页站内切页与返回；其他页面无 404 / 无 JS 报错。
- 回退模式验证：阻断 Supabase 请求后自动切到静态快照（feed 模式，35 条 live + 45 条历史归档 = 79 条），首页与动态页渲染正常；软导航 动态 → 音乐 → 后退回动态正常。
- 截图：测试截图（desktop / m360 / m390 / m430 的 `home`、`home-detail`、`news`、`news-detail`、`news-menu`、`sheet`）。仅模拟视口，未做真机 Safari。
- 未验证：Edge Function 在 Deno / Supabase 环境部署运行（本机无 Deno；TS 改动仅做代码审查与规则单测覆盖）；数据库迁移未执行；未在真机测试。

### 七、追加修订（00:32 用户反馈：标题样式与字体和网站保持一致）
- 用户反馈「最新动态里标题的样式还有字体」与「全部动态里的标题样式和字体」要和网站现在保持一致。对照站点现有标题体系（`.magazine-title` 17px / `.news-card h3` 17px / `.hn-card h3` 16.5px / `.section-title`：Noto Serif SC `--font-serif`、字重 600、负字距、行高约 1.5），新增 `style.css` V3.0.2 块（仅覆盖标题排版，不改布局与交互）：首页重点标题与动态页头条标题字重 700 → 600、行高 1.42–1.45、字距 -.015em / -.01em（字号 clamp 22–30px / 21–28px）；首页列表标题 16.5px（手机 15px）、动态页列表标题 17px（手机 15px），统一字重 600、行高 1.5、字距 -.005em；详情标题字重 600、行高 1.45（手机 19px）；动态页栏目标题保持 600 字重与 -.025em 字距。
- 复测：`news-v2-qa.mjs` 桌面 38/38、手机 390 40/40；截图 测试截图、`*-news.png` 已更新；版本仍为 `20261230z101`（CSS 本地预览 no-store，无需改版本号）。

### 八、追加修订（00:40 用户反馈：栏目标题 / 分类标签 / 重要动态徽标与站点统一）
- 对照站点其他页面同类型元素：栏目标题 `.section-label + .section-title`（Noto Serif SC 600、clamp(38–70px)、行高 1.16、字距 -.025em、`em` 为 Cormorant 斜体酒红；手机 ≤720px clamp(33–46px)）+ `.section-desc` 14px / 1.95；分类标签 `.tag / .tag--light`（胶囊 999px、padding 4px 10px、9.5px / 700 / .08em、`rgba(107,31,43,.08)` 底 + `var(--wine)` 字）；重要动态徽标沿用站点实心酒红胶囊（`.season-pill` 配色 `var(--wine)` + `#f9e9e2`，尺寸同 `.tag`）；核实 / 置顶徽标恢复站点原有胶囊（`.nw-verify` / `.nw-pin`）。
- 实现（`style.css` V3.0.3 块 + `app.js` 首页 `renderHomeNews` 小改）：动态页栏目标题恢复站点 `.section-title` / `.section-desc` 原有设计（只保留紧凑的顶部留白与头部下间距）；首页重点动态新增「重要动态」徽标 + 分类标签（`.hn-flags`），右侧三条与动态页列表 / 头条 / 详情统一使用 `.hn-tag` / `.nw-tag` 胶囊分类标签；`重要动态` 徽标 `.hn-kicker / .nw-kicker` 改实心酒红胶囊；手机端标签仅收紧为 padding 3px 9px / 9px，同一套样式不挤占正文。
- 仅样式调整：未改动态内容、抓取逻辑、页面结构与其他页面；版本仍 `20261230z101`。复测 `news-v2-qa.mjs`：桌面 41/41、手机 360 / 390 / 430 各 43/43（新增栏目标题与首页一致、徽标 / 标签圆角·配色·字号·字重·内边距断言）；截图 测试截图、`*-news.png` 已更新。

### 九、待确认 / 下一步
- 等用户本地预览确认后再提交推送 / 合并 / 部署；线上仍为 z100，`main` 未动。
- 如需让数据库侧也去掉重复已发布行（目前前端已按事件合并显示）：按 `20261230_v1.6_news_quality.sql` → 部署 Edge Function → `20261230_v2_news_dedup.sql` 顺序人工执行（先备份表，重复行归档不删除）。
- 顶部导航未新增「动态」入口（按用户要求如需新增先单独提方案）。
- `news-live.json` 已按「公开快照只含已发布」重建；GitHub Actions 下次运行新采集器时会把待审条目写入私有队列缓存（私有采集队列，已 gitignore，工作流已配置 actions/cache）。

---

## 2026-12-30 · 杂志图库 V2 导入（z96）· 已部署且验证通过（含 z91–z95 全部改动）

> 状态：**已部署且验证通过**（2026-12-30 22:18–22:33 北京时间）。代码提交 `646d4e8`（图库 V2 + 页面改版 + 缩略图 + 旧图移出）、`1981487`（846 张 V2 原图入库）、`746909b`（合并 z95 时尚足迹）、`789370a`（统一版本并重建页面）、`8ec20b1`（合并 origin/main 自动采集提交）；`main` 已推送 GitHub（`788547f..8ec20b1`）；香港主站与 GitHub Pages 均已上线 z96。最初按用户提供的 两个素材压缩包及 素材说明，仅替换 / 补充杂志图片与分类数据：846 张原图（主图 732 + 附录 114）入库，备查 202 张不复制不上页面；后续按用户反馈依次恢复原版卡片布局、改跨年连续网格与年份分隔、灯箱改用画报同款、筛选工具栏改版与字体优化（见下方追加修订）。

### 改动前后数量
| 项目 | 改动前（z94 数据层） | 改动后（V2 · z96） |
| --- | --- | --- |
| 刊期 | 94 期主列表（另 4 期待核未入列表） | **110 期**（含附录刊期 10 期、待核验刊期 7 期） |
| 图片引用 | 740 张（封面候选 158 + 内页候选 582） | **846 张**（唯一原图 846，SHA 全部唯一） |
| 主图 | 740（仅封面 / 内页） | **732**（封面 161 + 封面候选版本 8 + 编辑内页 563） |
| 附录 | —（未展示） | **114**（拍摄花絮 46 + 刊内广告 28 + 品牌刊物 17 + 实体刊页扫描 10 + 历史回顾 8 + 采访页扫描 5） |
| 站点原图 | `assets/img/magazine/orig/` 1023 个文件（1015 唯一 SHA，649MB） | `assets/img/magazine/v2/` **846 个文件**（716.3MB，逐张 SHA256 与清单一致，未重编码 / 未压缩 / 未裁剪） |
| 站点缩略图 | `assets/img/magazine/thumbs/` 157 个（6.5MB） | `assets/img/magazine/v2-thumbs/` **846 个** 560px WebP（23.6MB，由 `make` 脚本从 V2 原图生成，仅用于列表 / 详情展示） |
| 备查 / 重复 / 排除 | 255 独立归档 / 209 重复 / 54 排除 | **备查 202**（`private_reference`，不复制到站点） / **重复 209**（不复制，`duplicateMap` ID→首选 ID） / **排除 56**（不复制） |
| 来源构成 | — | 网站原图库 591 + 本次补充采集 255 |
| 专题 | 个人 32 / 双人 2 / 团体 21 / 待确认 39 | 个人 32 / 双人 2 / 团体 20 / 待确认 56 |
| 形态 | 纸本 49 / 数字 11 / 专刊特刊 4 / 别册 3 / 内页画报 27 | 纸本封面 52 / 数字封面 12 / 专刊·特刊（含别册）9 / 内页画报 37（含 10 期附录刊期） |
| 访谈 | 21 篇 | **21 篇**（沿用 08 表与既有映射，未改） |
| legacy | 157 帖 / 123 映射 | 157 帖 / 123 映射（沿用） |

- 旧原图 1023 个文件**全部在 `01_逐图总清单1313.csv` 内**（未列入清单的本地新增图 = 0），已整体迁移到备份目录（不删除，git 历史亦保留）；旧 `orig/`、`thumbs/` 不再留在站点目录。
- 旧版独有的 `201711_madame-figaro` 在 V2 中仅存低清备查（M0057，`private_reference/low_res/2017/201711_madame-figaro/`），不入图库，故主列表不再有该期（93 期旧刊期全部保留 + 17 期新增）。
- 待核验刊期 7 期：`review_vogue_history`、`review_bazaar-korea-special`、`review_bts_unassigned`、`review_teenage_early`、`review_japan-2025-ad`、`review_k-society-27`、`review_k-world-52`（标「刊期待核验 / 待核验刊期」，排序始终置末，不虚构标题日期）。
- 附录刊期 10 期：`review_vogue_history`、`2024_cartier-yearbook`、`202501_elle-japan-back-ad`、`202506_elle-china`、`202509_madame-figaro-ad`、`202510_wwd-ad`、`202511_vogue-japan-ad`、`2025_dior-magazine-spring`、`review_bts_unassigned`、`review_japan-2025-ad`。

### 修改内容
- **图片入库**：按 `gallery-data.json` 每期 `images` 数组复制 846 张原图 → `assets/img/magazine/v2/<images/ 之后的相对路径>`（不再次去重 / 删图 / 限制每期数量）；生成 846 张缩略图 → `assets/img/magazine/v2-thumbs/<ID>.webp`（宽 >560 等比缩至 560，不放大，透明底合成纸色 #f4ede4）；`private_reference` 202 张未复制。
- **数据层**（`tools/build-magazine-archive.mjs` 重写，数据 `version 3.0.0`）：以 V2 `gallery-data.json` + `02/03/04/08` 清单生成 110 期；每期 `assets[]` 按角色排序（封面 → 封面版本 → 内页 → 实体刊页扫描 → 采访页扫描 → 拍摄花絮 → 刊内广告 → 品牌刊物 → 历史回顾），字段含 `role / roleLabel / section / path / thumb / sha256 / sourceUrl / sourceType / sourceLabel / origin / rightsStatus / verificationStatus`；`counts` 含 `coverCandidates / coverOnly / coverVariants / editorialCandidates / appendixCandidates / appendixByRole / totalCandidates / interviews`；`appendixOnly`、`yearLabel` 标记附录刊期与待核验刊期；保留旧版非模板逐期说明、别名、legacy 微博帖映射（75 期）、同组拍摄关联（48 条 / 5 组 `editorialId`）、来源链接（180 条）与访谈；7 期附录刊期与 6 期待核验刊期的统一模板说明改为据实描述；构建内置硬校验（846 / 732 / 114 / 110 与唯一 SHA 846，不符即失败）。
- **前端**（`assets/js/magazine-archive.js` v3.0，视觉与交互沿用 z94）：卡片显示实际数量（`封面候选 N 款 · 内页候选 N 张 · 附录 N 张 · 访谈 N 篇`）与标签（封面 · 内页 · 附录 · 访谈）；附录刊期卡片标「附录资料」；待核验刊期标「刊期待核验 / 待核验刊期」；详情新增「图片构成」元信息行，按角色显示实际数量；右栏在「编辑内页」后按角色渲染附录独立分区（实体刊页扫描 / 采访页扫描 / 拍摄花絮 / 刊内广告 / 品牌刊物 / 历史回顾，仅显示有图的分区，`附录 N 张`）；封面候选版本（`cover_variant`）进入左侧版本切换（标签「版本 A/B…」，说明为「封面版本候选 N 款」）；灯箱图集 = 封面 / 版本 → 编辑内页 → 附录分区，同期限内连续翻页，页码追加「附录 N 张」，说明按角色标注（封面 / 封面版本 / 内页 / 实体刊页扫描 / 采访页扫描 / 拍摄花絮 / 刊内广告 / 品牌刊物 / 历史回顾），保留键盘 ←/→、上一张 / 下一张、触屏左右滑动、保存图片（指向 v2 原图）、打开位置对应所点缩略图。
- **软导航切回修复（v3.1）**：全站为软导航（`app.js` 只替换 `<main>` 内容，已加载过的页面脚本不重复执行）；原先从杂志页切到其他栏目再切回时，新的 `#mzGrid` 为空、列表 / 筛选 / 说明消失（z91 改为独立脚本后即存在的旧问题，非 V2 导入引起）。现 `magazine-archive.js` 改为 `mount()` 可重挂载：启动渲染一次，并用 `MutationObserver` 监听 `#main` 子节点替换，切回杂志页检测到新 `#mzGrid` 即重新绑定并渲染；排序按钮按新节点重新绑定（防重复），吸顶筛选栏引用随 `mount()` 更新；往返期间保留筛选状态。未改 `app.js` 与其他页面。
- **未改**：`assets/css/style.css`（保持 z94，无新增样式）、`src/index.html`、`assets/js/app.js`、旧 `assets/js/magazine-data.js`、导航栏、其他 9 个页面区块、搜索索引（`search-static.js` 无变化）、访谈内容与既有逐期文案、筛选控件与逻辑（专题 / 形态 / 年份 / 刊名 / 排序均未增删）。
- **版本**：`magazine-archive-data.js?v=20261230z96`、`magazine-archive.js?v=20261230z96`（`style.css` 保持 `?v=20261230z94`）；`node tools/build-pages.js` 重建 10 页（仅 `magazine.html` 2 行版本号变化）。

### 文件
- 修改：`tools/build-magazine-archive.mjs`（重写）、`assets/js/magazine-archive-data.js`（重建，781KB）、`assets/js/magazine-archive.js`（v3.0 渲染 + v3.1 软导航重挂载）、`tools/build-pages.js`（杂志页脚本版本 z96）、`magazine.html`（重建）、`CHANGELOG.md`。
- 新增（未跟踪）：`assets/img/magazine/v2/**`（846 个原图）、`assets/img/magazine/v2-thumbs/**`（846 个 WebP）。
- 迁移出站点（工作区显示为删除，实际整体移至备份，未删除）：`assets/img/magazine/orig/**`（1023）、`assets/img/magazine/thumbs/**`（157）。
- 工具（本地工具，不提交）：`import-magazine-v2.py`、`magazine-v2-qa.mjs`、`magazine-softnav-qa.mjs`、`magazine-preview-server.mjs`（去掉旧缩略图映射，改为直接服务仓库内 v2 资源）、`magazine-ui-qa.mjs`（内页画报断言兼容附录刊期）。
- 备份：本地副本（657MB：`assets/img/magazine/orig` 1023、`thumbs` 157、`assets/js/magazine-archive-data.js` / `magazine-archive.js` / `magazine-data.js` / `search-static.js`、`assets/css/style.css`、`magazine.html`、`src/index.html`、`tools/build-pages.js`、`tools/build-magazine-archive.mjs`）。
- 导入报告：本地验收脚本（846 条逐图 `id / issueId / role / path / bytes / sha256`）。

### 测试
- 数据 / 文件校验（Python）：110 期、846 张（主图 732 + 附录 114）；846 个原图路径全部存在且 SHA256 与 `gallery-data.json` 一致；846 个缩略图全部存在；站点 `v2/` 846 个文件、`v2-thumbs/` 846 个文件，无多余文件；846 原图 + 846 缩略图共 1692 个 URL 本地 HTTP 全部 200（无 404 / 空图）；备份 `orig` 1023 个文件（1015 唯一 SHA）全部命中 01 清单，未列入清单 0 张；备份 `thumbs` 157。
- 本地验收脚本（Playwright + 系统 Chrome，本地 本地预览）：桌面 1440 **91/91**；手机 360 **97/97**、390 **97/97**、430 **97/97**。覆盖：数据层数量与角色分布、附录 / 待核验刊期清单、加载更多后 110 期卡片数量与标签逐卡核对、110 张卡片缩略图加载成功、待核验刊期排序置末（最新 / 最早排序均置末）、筛选计数（专题 32/2/20/56、形态合计 110）、7 期代表性刊期详情（`202311_elle` 26 张 = 3 封面 + 10 内页 + 9 实体刊页扫描 + 4 采访页扫描；`202609_w` 40 张含花絮 15；`202510_vogue-china-ad` 1 封面 + 8 刊内广告；`202601_elle_editions_review` 4 封面版本；`2024_cartier-yearbook` 9 品牌刊物附录刊期；`review_k-society-27` 待核验刊期；`202205_bazaar-indonesia` 2 封面版本）的分区、缩略图数、图片构成行、灯箱逐张连续翻页顺序 / 页码 / 角色标注 / 原图 v2 路径 / 循环回第 1 张、手机触屏左滑、点附录缩略图定位 14 / 26、保存图片链接；无 404、无 JS 报错；其他 9 页无报错无 404。
- 本地验收脚本（z92–z94 回归）：桌面 **36/36**，手机 360 / 390 / 430 各 **38/38**（标题原版、统计块已移除、底部翻页导航、两列 / 四列栅格、筛选 / 排序 / 加载更多、详情双栏 / 手机纵向、封面版本切换、灯箱跨封面内页翻页、触屏滑动、保存图片、纯内页刊期、筛选栏 sticky 半透明毛玻璃 / `is-stuck`、其他页面无报错）。
- 本地验收脚本（软导航回归）：桌面 **17/17**、手机 390 **17/17** —— 杂志 → 音乐 → 杂志切回后列表 / 筛选 / 说明恢复；切回后排序单次切换、年份 2024 筛选、打开详情（3 封面版本 + 13 内页）、灯箱 3 / 16 → 4 / 16 跨封面进内页、筛选栏 `is-stuck` 吸顶；年份 2025 往返保留；页底「下一栏 时尚」切走 + 浏览器后退回杂志；多次往返；从首页软导航进入杂志（脚本动态加载）后渲染与含附录刊期详情；全程无 404、无 JS 报错。
- 截图：测试截图（desktop / m360 / m390 / m430 的 `list`、`detail-appendix`、`detail-appendix-only`、`appendix-lightbox`，以及 `desktop-softnav-back.png`、`m390-softnav-back.png`）。仅模拟视口，未做真机 Safari。

### 追加修订（20:40）· 列表恢复原版布局 + 大图灯箱改用画报同款（用户反馈）
- **用户反馈**：附原版杂志卡片截图——「杂志的布局，按照咱们现在的样子来；杂志在点开大图翻页的时候，翻页的动画效果和动作，按咱们画报的大图翻页效果来」。
- **列表恢复原版布局**（对照线上 z90 实测：年份分组 + 大号年份 + 4 列 289px 卡片 + 22px 圆角）：`#mzGrid` 改为 `.magazine-list`，`magazine-archive.js` v4.0 用本站原有 `.magazine-year / .magazine-year-head / .magazine-grid / .magazine-card / .magazine-cover / .magazine-count / .magazine-body / .magazine-top / .magazine-name / .magazine-issue / .magazine-title / .magazine-text / .magazine-meta / .magazine-actions / .magazine-src` 渲染；按刊期年份分组（2027→2016 + 「待核验」组，标题「N 期 · 共 M 张图片」），组内全部渲染（取消「加载更多」，底部改为「共 110 期 · 共 846 张图片」）。卡片：封面缩略图（v2-thumbs，3:4 cover）+ 右下数量角标「N 张」；刊名（`publication`，无刊名显示「杂志」）+ 刊期；标题 = `displayTitle · 封面与内页 / 封面 / 内页画报 / 附录资料`；简介 = 逐期说明；信息行 = 图片构成（封面 / 封面版本 / 内页 / 各附录角色实际数量，待核验刊期前缀「刊期待核验」）；操作 = 「查看全部 N 张」+「本期详情」+「原微博 ↗」（无微博链接时为「查看来源 ↗」）。手机 ≤600px 单列（原版规则）。新增 CSS 仅 V2.3 块（`.magazine-links` / `.magazine-detail` / 待核验年份标题字号）。
- **大图灯箱改用画报同款 `#lightbox`**：`app.js`（`stepLightbox` 之后）新增 `window.JISOO_ARCHIVE_LIGHTBOX.open(items, index)`，把杂志图集注入画报同一套灯箱（同一 `state.lightboxList` / `renderLightbox` / `goLightbox` / `stepLightbox` / 预加载 / 触屏滑动 / 键盘 ←→ / 保存按钮 / 页码）；`syncBodyLock` 增加 `isOpen('#mzModal')`（详情弹层打开时关灯箱不会误解锁滚动）。杂志页移除旧 `#mzLb` 灯箱；点卡片封面或「查看全部 N 张」直接打开灯箱（1 / N），详情大图与缩略图也打开同一灯箱并定位到对应张；图注单行「图源：刊期 · 角色[ · 版本] · 编号 · 来源 · 版权归原权利人所有」；翻页动画即画报的 `is-out-next/prev`（.19s 滑出）→ 150ms 后 `is-in-next/prev`（.5s 滑入）+ 图注淡入；相邻图预加载、未就绪提示「请等待图片加载」。`app.js` 版本 `?v=20261230z86` → `z96`、`style.css` → `z96`（全站 10 页版本号随之重建；`style.css` 仅追加 `.magazine-*` 块，`app.js` 仅新增导出与 `#mzModal` 判断，其他页面功能未变）。
- **保留**：页面标题 / 小字 / 底部翻页导航 / 筛选栏（专题 / 形态 / 年份 / 刊名 / 排序，吸顶毛玻璃）/「本期详情」双栏弹层（封面版本切换、编辑内页、附录独立分区、访谈与报道、核对来源）/ 待核验刊期置末 / 软导航切回重挂载。
- **年份筛选 chips 倒序（20:53 用户反馈）**：`#mzYears` 由 2016→2027 改为倒序 `全部年份, 2027, 2026, 2025, …, 2016`（`renderControls` 年份排序 `b - a`），与年份分组及原版一致；`magazine-ui-qa.mjs` 增加断言（桌面 35/35、手机 390 36/36）。
- **文件**：`assets/js/magazine-archive.js`（v4.0）、`assets/js/app.js`、`assets/css/style.css`（V2.3 块）、`src/index.html`（`#mzGrid` 容器类 + app.js / style.css 版本）、`tools/build-pages.js` 生成的全部 10 个页面（版本号）、`magazine.html`；未改 `magazine-archive-data.js`、其他页面区块与功能。备份：本地副本（改动前的 `magazine-archive.js` / `magazine-archive-data.js` / `app.js` / `style.css` / `src/index.html` / `build-pages.js` / `magazine.html`）。
- **测试**：本地验收脚本（重写）：桌面 **107/107**、手机 360 / 390 / 430 各 **112/112**；本地验收脚本（重写）：桌面 **34/34**、手机各 **35/35**；本地验收脚本（更新）：桌面 **17/17**、手机 390 **17/17**。覆盖：13 组年份分组与数量、110 期卡片文案逐卡核对、110 张缩略图加载、排序（待核验置末）、筛选、原版卡片样式（22px 圆角 / cover / 3:4）、详情 7 期代表刊期分区与数量、点封面 /「查看全部 N 张」/ 详情大图 / 缩略图四类入口打开 `#lightbox`、翻页动效类 `is-out-next`→`is-in-next`、26 / 40 / 9 / 4 / 3 / 2 张连续翻页顺序、循环回第 1 张、触屏左滑、保存链接、Esc 关灯箱后详情保留、软导航往返、其他 9 页无报错无 404、画报灯箱回归正常。截图：测试截图、`desktop-softnav-back.png` 等。仅模拟视口，未做真机 Safari。

### 追加修订（21:01）· 年份分组改为连续网格 + 年份交界竖线 / 年份标记（用户反馈）
- **用户要求**（附效果图）：仅改杂志列表的年份排列方式——取消每年独立占行，全部杂志按当前刊期排序进入同一个连续网格（桌面 4 列），前一年结束后下一年直接用剩余列；在不同年份交界处加一条细酒红竖线，并在下一年份第一张卡片上方显示年份；分隔线与年份标记不得额外占列；位置按实际数据动态判断；筛选 / 排序后重算；同一年内不重复；手机保持原有列数与响应式；保留卡片尺寸 / 圆角 / 图片 / 标题 / 文字 / 详情按钮 / 灯箱 / 数据；不改筛选栏、导航、其他页面。
- **实现**（`magazine-archive.js` v4.1 + `style.css` V2.4 块，未改数据与其他功能）：
  - `renderGrid()` 不再输出 `.magazine-year` 分段，改为单一 `.magazine-grid`，每张卡片包一层 `.magazine-cell`（`position: relative`，不裁切、不改变卡片尺寸与圆角）；与上一张年份不同（或列表第一张）的格子加 `.is-boundary` 并插入 `.magazine-year-mark`（年份 / 「待核验」），同一年内部不再重复。
  - `markColumns()` 按 `grid-template-columns` 实际列数给每格标 `.is-col-first`（`index % cols === 0`）；渲染后 `requestAnimationFrame` 补算，窗口 `resize` 时重算（列数 4→3→2→1 变化时竖线位置自动更新）。
  - 竖线：`.magazine-cell.is-boundary:not(.is-col-first)::before`，`width: 2px; background: var(--wine); left: calc(var(--mz-gap-x)/-2 - 1px); top: -28px; bottom: 0`——画在列间距正中，从年份标记高度延伸到卡片底部，不占列；行首换行处的年份交界只显示年份标记、不画竖线（`is-col-first` 时 `::before` 不生成）。手机单列时全部年份交界均为行首 → 仅年份标记。
  - 年份标记 `.magazine-year-mark` 绝对定位在卡片上方（`top: -25px`，手机 `-22px`），不占行、不遮挡封面；网格 `row-gap` 由 28px 调为 38px（手机 32px）并加 `margin-top: 16px`（手机 12px）为标记留出空间，避免与上一行卡片重叠。
  - 数据层未改：仍为 110 期 / 846 张（主图 732 + 附录 114）；排序 / 筛选仍用原 `filtered()`，分隔位置随结果动态计算。
- **测试**：本地验收脚本 桌面 **111/111**、手机 360 / 390 / 430 各 **116/116**（单一网格 110 格、13 个年份标记仅出现在各年第一张、首行 2027×1 后紧接 2026 占满剩余列、所有行连续填满仅末行可不满、桌面 11 处竖线为 2px `rgb(107,31,43)` 且 2 处行首交界无竖线、手机 0 竖线 13 标记、标记不遮挡封面不溢出、排序 / 筛选后标记重算、原有详情与灯箱全部断言）；本地验收脚本 桌面 **38/38**、手机各 **39/39**；本地验收脚本 桌面 **18/18**、手机 390 **18/18**。截图：测试截图、`desktop-v41-boundary.png`、`m390-v41-flow-top.png`、`m900-v41-flow.png` 等。仅模拟视口，未做真机 Safari。
- **说明**：桌面 4 列时 13 处年份交界中 11 处位于行中（画竖线），2 处（2027 起始、2022 起始）正好在新一行第 1 列，按「竖线只在列与列之间」只显示年份标记；如需行首也画线可再调整。

### 追加修订（21:13）· 筛选工具栏改版：电脑端单行下拉 + 手机端底部筛选面板（用户反馈 + 3 张效果图）
- **范围**：仅改杂志页筛选栏的显示与交互（`src/index.html` 杂志区块工具栏标记、`assets/js/magazine-archive.js` 的 `renderControls` 与事件、`assets/css/style.css` 末尾 V2.5 块）；筛选 / 排序 / 动态数量统计逻辑（`matchIssue / filtered / scopeOptions / formatOptions / yearOptions / pubOptions`）沿用原规则，不写死年份或数量；卡片、连续网格、年份竖线与标记、图片、文字、详情弹层、画报同款灯箱、全站导航、其他页面、数据与图片资源均未改。`style.css` / `app.js` / 脚本版本仍为 `z96`。
- **电脑端（>960px）**：原三排筛选项合并为一条横向工具栏（实测高 **48px**，`sticky` 吸顶 + 半透明毛玻璃 `rgba(250,246,240,.88)` / `blur(18px) saturate(1.35)` / 圆角 16px；滚动吸顶 `.is-stuck` 底色 `.96`），从左到右：`☰ 筛选` 标签 ｜ 专题 `[全部 ▾]`、形态 `[全部 ▾]`、年份 `[全部年份 ▾]`、刊名 `[全部刊名 ▾]` ｜ 排序 `[最新刊期优先 ▾]` ｜ `共 N 期`。点击某项只在对应按钮下方展开下拉（`.mz-menu`，奶油底 `#fbf8f3`、12px 圆角、轻阴影；选项左 ✓、中标签、右数量；选中项酒红文字 + 淡酒红底 + ✓）；年份（13 项）/ 刊名（36 项）菜单内部滚动（`max-height: 272px; overflow-y: auto`）；选中即生效并收起、`renderAll()` 重算网格与年份标记；点击工具栏外部 / Esc 关闭（Esc 焦点回到触发按钮）；一次只展开一个菜单；菜单内 ↑/↓ 移动焦点。`共 N 期` 与各选项数量由数据动态计算。
- **手机端（≤960px）**：默认收起为 **44px** 单行工具栏：`☰ 筛选` ｜ `全部 N` ｜ `最新刊期优先 ▾`（隐藏桌面字段与 `共 N 期`；无横向溢出；工具栏底到网格顶间距 ≥ 8px，不遮挡封面）。点「筛选」从屏幕底部弹出圆角面板（`.mz-sheet`，顶角 22px，挂到 `body` 下避免受切页动画 transform 影响；标题「筛选杂志」+ 关闭 ×；背景遮罩 `rgba(15,10,11,.5)`）；面板内容：专题 4 胶囊、形态 5 胶囊（酒红实心高亮为当前草稿项）、年份原生下拉（全部年份 → 2027…2016 倒序 13 项）、刊名原生下拉（全部刊名（110）+ 各刊名数量，36 项）；面板主体独立滚动（`overflow-y: auto; overscroll-behavior: contain`），底部固定「重置」「查看 N 本」（N 为草稿筛选后的动态数量，切换草稿即更新，未应用前不改列表）；点「查看 N 本」应用并关闭、展示对应结果、同步 `全部 N` 与年份标记；「重置」清空草稿为全部（不关闭）；关闭 × / 点击遮罩 / Esc 关闭且不应用草稿、解除滚动锁定；打开时 `body.is-locked`。排序按钮在手机端展开同一套排序下拉（视口内右对齐）。
- **无障碍 / 状态**：触发按钮 `aria-haspopup / aria-expanded / aria-controls`；菜单 `role=listbox`、选项 `role=option aria-selected`；面板 `role=dialog aria-modal`。软导航切走时自动关闭面板、清理 body 遗留节点并解除滚动锁定；切回重挂载后工具栏与筛选状态正常。
- **字体优化（21:43 用户反馈「字体太生硬」）**：`style.css` 追加 V2.6 块（仅字体属性，不改尺寸 / 布局 / 颜色 / 交互）——筛选栏全部文字（筛选 / 专题·形态·年份·刊名标签 / 按钮当前值 / 排序 / 共 N 期 / 全部 N / 下拉选项 / 面板标题·标签·胶囊·下拉·底部按钮）改用站点正文衬线 `Noto Serif SC`（`--font-serif`，字重 500/600，略加字距 .02–.12em，去掉原先 Manrope + 系统黑体的生硬感）；下拉选项数量（110 / 25 / 1…）改用站点展示字体 `Cormorant Garamond`（`--font-display`，16px / 600），与年份大数字、卡片数量角标同一套数字风格；箭头 / 关闭符号保留 `--font-sans`。实测工具栏高度不变（电脑 48px / 手机 44px）、961–1280px 仍单行不溢出、手机 338px 宽无溢出。
- **文件**：`src/index.html`（杂志工具栏新标记 + `#mzSheet` 面板）、`magazine.html`（重建）、`assets/js/magazine-archive.js`（v4.2 控件渲染 / 菜单 / 面板 / 事件）、`assets/css/style.css`（V2.5 布局交互块 + V2.6 字体块）、`CHANGELOG.md`；未改数据、图片、`app.js`、`tools/build-pages.js` 版本号与其他页面区块。
- **测试**：
  - 新增 本地验收脚本：电脑端 1440 **21/21**（单行 48px / 初始文案 / 年份下拉位置·奶油底·12px 圆角·阴影 / 13 项动态计数与 ✓ 高亮 / 菜单内部滚动 / 单开 / 选中即生效收起 / Esc 焦点归还 / 外部点击 / 再点收起 / ↑↓ 键盘 / 排序下拉 / 组合筛选重算 / 全部还原 / 吸顶 / 1024 与 1180px 仍单行不溢出）；手机 360 / 390 / 430 各 **19/19**（44px 三元素工具栏 / 不遮挡无溢出 / 底部面板贴底·22px 圆角·标题·关闭 / 全部选项与默认高亮 / 面板独立滚动 / 草稿不提前生效 / 按钮数量动态 / 应用关闭并展示结果 / 回显已应用条件 / 重置 / × 与遮罩与 Esc 关闭不应用 / 恢复全部 / 排序下拉视口内 / 吸顶）。
  - 回归：`magazine-ui-qa.mjs` 桌面 **40/40**、手机 360 / 390 / 430 各 **41/41**；`magazine-v2-qa.mjs` 桌面 **111/111**、手机各 **116/116**；`magazine-softnav-qa.mjs` 桌面 **18/18**、手机 390 **18/18**（含软导航往返、年份连续网格、详情、灯箱翻页等全部原有断言）。
  - 字体优化后复测：`magazine-toolbar-qa.mjs` 电脑 21/21、手机 360/390/430 各 19/19；`magazine-ui-qa.mjs` 电脑 40/40、手机 390 41/41；`magazine-v2-qa.mjs` 电脑 111/111；截图 测试截图。
  - 截图：测试截图、`desktop-v42-year-open.png`、`desktop-v42-pub-open.png`、`desktop-v42-sort-open.png`、`m360/m390/m430-v42-bar.png`、`*-v42-sheet.png`。仅模拟视口，未做真机 Safari。

### 发布记录（2026-12-30 22:18–22:33 · 已部署且验证通过）
- **发布内容**：z96 = 杂志档案 V2（110 期 / 846 张：主图 732 + 附录 114；原版卡片布局；跨年连续网格 + 年份分隔竖线/标记；画报同款 `#lightbox` 大图灯箱；筛选工具栏改版 + 字体优化）+ z91–z94 杂志页重构 + z95 时尚足迹 2015；`app.js` / `style.css` / `magazine-archive*.js` / `search-static.js` / `admin-news.html` 版本统一 `z96`。
- **提交与推送**：`646d4e8`（代码 / 数据 / 846 缩略图 / 旧 `orig` 1023 + `thumbs` 157 移出仓库）→ `1981487`（846 张原图 716MB 入库）→ `746909b`（合并 `fix/fashion-miles-2015`，CHANGELOG 冲突保留 z96 与 z95 两条）→ `789370a`（search-static / admin-news 版本 z96，`node tools/build-pages.js` 重建 10 页）→ `8ec20b1`（合并 origin/main 的新闻自动采集提交）。`git push origin main`：`788547f..8ec20b1`（含 740MB 新对象，经 gh-proxy 18888 一次推送成功；`.git` 约 1.2GB）。
- **香港主站**：发布前备份相关文件（10 页 + admin-news.html + app.js / search-static.js / style.css 及其 .gz，333KB）；旧图库 `assets/img/magazine/orig`（1023）与 `thumbs`（157）移至 相关文件（未删除，可回滚）；上传 `jisoo-z96-web.tar`（743,157,760 字节 / 2000 条目，sftp 708.7MB，283.8s，约 2.5MB/s）→ 解包并重建预压缩文件。校验：`v2` 846 文件、`v2-thumbs` 846 文件、`magazine-archive.js` 43143B + `.gz` 13117B、`magazine-archive-data.js` 781108B、`app.js` 314314B、`style.css` 297172B、`search-static.js` 14192B、`magazine.html` 27549B。
- **GitHub Pages**：push 后约 2 分钟构建完成；`magazine.html` / `fashion.html` / `index.html` / `magazine-archive*.js` / `app.js` / `style.css` / `v2` 原图 / `v2-thumbs` 均 200。
- **线上验证**：
  - 主站 curl：`magazine.html` 引用 `magazine-archive-data.js?v=20261230z96`、`magazine-archive.js?v=20261230z96`、`style.css?v=20261230z96`，含新工具栏 `mzBarFields` / `mzSheet`；`fashion.html` 含「与 iKON」1 次、「与 Rosé」0 次、「2015–2026」3 次、「从 2015 年的第一支广告」；`index.html` 为 `app.js?v=z96` / `search-static.js?v=z96` / `style.css?v=z96`；V2 原图与缩略图 200。
  - 主站 Playwright 冒烟（本地脚本，桌面 1440 + 手机 390）**12/12**：110 期连续网格 / 13 年份标记 / 工具栏 48px / 共 110 期；年份下拉选 2025 → 25 期；点封面灯箱 1 / 26 原图加载成功；→ 翻页 `is-out-next → is-in-next` 到 2 / 26；`202311_elle` 详情 23 缩略图；点附录缩略图灯箱 14 / 26 原图成功；手机 44px 工具栏 + 底部面板选「内页画报」→ 查看 37 本 → 37 期；其他 9 页无 404 无报错；时尚页 2015 足迹生效。
  - GitHub Pages Playwright 冒烟 **4/4**：110 期 / 13 标记 / 工具栏 48px / 缩略图加载；灯箱 1 / 26 原图加载成功；→ 2 / 26 成功；无 404 无报错。
  - 截图：测试截图、`live-z96-desktop-year.png`、`live-z96-mobile-sheet.png`。

### 已知问题 / 待确认
- 已发布（见上方发布记录）；线上为 z96（`8ec20b1`）。
- 推送前需评估仓库体积：新增 846 张原图约 716MB（旧 `orig` 649MB 仍在 git 历史中），GitHub Pages 站点有 1GB 建议上限；ECS 主站不受此限。可选方案待确认：原图与缩略图一并提交 / 仅提交缩略图与数据、原图由服务器托管 / Git LFS。
- 未核实来源与授权仍为 `needs_review`，不自动公开发布；`202205_bazaar-indonesia` 等仅存封面版本候选（无独立封面主图）；39 期保留原统一说明模板。
- 筛选栏未新增「待核验」年份或「附录」形态筛选项（按「筛选功能不变」保持原控件）；7 期待核验刊期在「全部年份」与对应刊名分组下可见并排在列表末尾。
- 按 V2 数据的刊期年份分组后，2027 年组目前只有 ELLE Japan 2027 年 1 月刊 1 期（旧版数据按发帖年份把它归在 2026 组，所以旧版首屏第一行是 4 张）；如需与旧版一样归入 2026 组请告知。

---

## 2026-12-30 · 杂志筛选栏恢复原版吸顶悬浮样式（z94）· 已提交未发布（本地预览待确认）

> 状态：**已提交但未发布**（分支 `style/magazine-ui-polish`；线上仍为 z90 `cbf6935`）。仅调整杂志页筛选栏（`#mzControls`）的视觉样式与吸顶状态，控件、筛选逻辑、数据、卡片、详情、灯箱均未改；未推送、未部署。

### 修改内容
- 按用户反馈与截图，将杂志页筛选栏从普通区块恢复为网站原版 `.magazine-toolbar` 的样式：
  - `position: sticky; top: calc(var(--header-h) - 2px); z-index: 40` 吸顶悬浮；圆角 22px（手机 ≤960px 为 18px）、边框 `rgba(107,31,43,.12)`、半透明底 `rgba(250,246,240,.44)` + `backdrop-filter: blur(18px) saturate(1.35)`、投影 `0 12px 30px rgba(60,30,25,.08)`。
  - 滚动吸顶后加 `.is-stuck`：描边加深为 `rgba(107,31,43,.2)`、底色加深为 `rgba(250,246,240,.6)`、投影加强为 `0 16px 38px rgba(60,30,25,.16)`；由 `magazine-archive.js` 内独立 scroll 监听同步（不改 `app.js`）。
  - 胶囊恢复原版 999px 圆角与悬停上浮（`translateY(-1px)`、酒红描边/文字）；桌面居中排列；手机端宽度 100%、各筛选行单行横向滚动（隐藏滚动条）、间距与字号更紧凑。
  - 保留原有控件与逻辑：专题（全部/个人/双人/团体）、形态（全部/纸本/数字/专刊特刊/内页画报）、年份 2016–2027、刊名下拉、排序；未新增筛选项。
- 版本号：`style.css?v=20261230z94`、`magazine-archive.js?v=20261230z94`；`node tools/build-pages.js` 重建 10 页。

### 文件
- 修改：`assets/css/style.css`（末尾 V2.2 `mz-` 块）、`assets/js/magazine-archive.js`（增加 `#mzControls` 吸顶 `.is-stuck` 同步）、`src/index.html`、`admin-news.html`（style.css 版本）、`tools/build-pages.js`（脚本版本）、`magazine.html` 等生成页（版本号）、`CHANGELOG.md`
- 未改：`magazine-archive-data.js`、旧 `magazine-data.js`、`app.js`、图片、其他页面区块。

### 测试
- 本地验收脚本：桌面 1440 **36/36**；手机 360 / 390 / 430 各 **38/38**（合计 150 项全过）。新增断言：筛选栏 `position: sticky`、半透明底 `rgba(250,246,240,.44)`、`blur(18px) saturate(1.35)`、圆角 22px / 手机 18px、胶囊 999px、投影存在；滚动 900px 后 `is-stuck`、吸顶位置 = header-h-2、底色加深为 `.6`、投影加强；原有列表 / 筛选 / 排序 / 加载更多 / 详情 / 版本切换 / 灯箱跨封面内页翻页 / 触屏滑动 / 保存图片 / 纯内页刊期 / 无 404 / 无 JS 报错 / 其他页面无报错全部通过。
- 截图：测试截图（桌面与手机吸顶态）、`*-list-v3.png`（顶部原版标题 + 新筛选栏）；仅模拟视口，未做真机 Safari。

### 已知问题 / 待确认
- 未发布；图片与缩略图仍未入库（上线前需按授权迁移）。
- 手机端筛选栏含 4 行控件（专题/形态/年份/刊名+排序），吸顶时约占 160px 高度；如需更矮可再合并行或精简，需用户确认。

---

## 2026-12-30 · 杂志页按反馈微调（z93）· 已提交未发布（本地预览待确认）

> 状态：**已提交但未发布**（分支 `style/magazine-ui-polish`；线上仍为 z90 `cbf6935`）。在 z92 视觉优化基础上按用户反馈调整：恢复网站原版标题与小字、移除统计块与待核实说明、底部翻页导航保持站点现有样式；数据、图片、分类、筛选、排序、详情与灯箱功能均未改动。

### 反馈与修改
1. **标题与小字恢复网站原版**：杂志区块头部改回 `07 杂志封面 / MAGAZINE` + `在封面里，遇见另一种她。` + 原小字 `JISOO 的杂志封面与内页大片：VOGUE、ELLE、BAZAAR、W Korea、GQ、Dazed……每一次登封，都是一次新的定格。`（不再使用 mockup 的「杂志档案 / MAGAZINE ARCHIVE」标题与副标题；`src/index.html` 用 `<h2 class="section-title">`，由 `build-pages.js` 按既有规则提升为页面唯一 h1）。
2. **移除统计块与待核实说明**：删除页面顶部 `.mz-stats`（已核实刊期 0 期 / 候选待核实 94 期…）与 `.mz-notice`（待核实说明）整块及对应渲染代码；同时移除筛选区下方的待确认提示行（`#mzHint`）；底部原长段「本页为杂志档案重构预览…」改为一行简短版权说明：「封面、内页与访谈按正式刊期整理；图片版权归原杂志与原权利人所有，仅作非商业粉丝展示。」（详情弹层内的候选/授权说明保留）。
3. **底部导航栏保持站点现有样式**：页面底部「上一栏 音乐 / 下一栏 时尚」`.page-pager` 未改样式（桌面 20px 圆角 / 手机 16px 圆角、纸色底 + 细边框，均为站点现有样式），测试中增加断言防止被杂志页新样式影响。
4. 版本号：`magazine-archive.js?v=20261230z93`（`style.css` 未再改动，保持 z92）；`node tools/build-pages.js` 重建页面。

### 文件
- 修改：`src/index.html`（杂志区块头部恢复原版、删除统计/说明/提示行）、`assets/js/magazine-archive.js`（去掉 renderStats 与提示行逻辑、简化底部说明）、`tools/build-pages.js`（脚本版本 z93）、`magazine.html`（重建）、`CHANGELOG.md`；其余页面无变化。
- 未改：`magazine-archive-data.js`（数据/分类原样）、`style.css`（V2.1 样式保持 z92）、图片、`app.js`、其他页面与全局组件。

### 测试
- 本地验收脚本：桌面 1440 **34/34**，手机 360 / 390 / 430 各 **36/36**（合计 142 项全过）：标题与小字为原版、统计块与待核实说明已移除、底部翻页导航为站点现有样式（链接 音乐/时尚、圆角 20/16px、纸色底）、列表两列/四列、筛选/排序/加载更多、详情与版本切换、灯箱跨封面内页翻页/触屏滑动/保存图片、纯内页刊期、无 404、无 JS 报错、其他页面无报错。
- 截图更新：测试截图、`desktop-bottom-v3.png`、`m390-list-v3.png`、`m390-bottom-v3.png`、`m360-list-v3.png`、`m430-list-v3.png`（以及 z92 的详情/灯箱截图）。仅模拟视口，未做真机 Safari。

### 已知问题 / 待确认
- 未发布；图片与缩略图仍未入库（上线前需按授权迁移）；详情弹层内仍保留「待核实候选」标注与来源说明（属于详情内容，未在本次移除范围）。
- 若「底部的导航栏」指的不是页面底部「上一栏/下一栏」翻页条（例如指详情弹层底部或播放器条），请告知具体位置，我再按站点现有样式调整。

---

## 2026-12-30 · 杂志档案列表与详情视觉优化（z92）· 已提交未发布（本地预览待确认）

> 状态：**已提交但未发布**（开发分支 `style/magazine-ui-polish`，基于 z91 `e23b2dd`；线上仍为 z90 `cbf6935`）。仅调整杂志列表与详情弹层的视觉样式 / 结构与交互衔接；数据、图片、分类、排序、筛选、搜索与全局组件均未改；未推送、未部署。

### 回滚点（先保存当前版本）
- Git 标签：`magazine-v2-data-rollback-20261230` → `e23b2dd`（z91 杂志数据整理版本，含 `10c870c` 数据层与 `e23b2dd` 文档）。
- 文件备份：本地副本（`magazine-archive.js`、`magazine-archive-data.js`、`style.css`、`src/index.html`、`build-pages.js`）。

### 任务目标
参考四张效果图对 `magazine.html` 做局部视觉优化，手机端最高优先级（360 / 390 / 430px），兼顾电脑端；仅改杂志列表与详情 UI，保留顶部导航 / Logo / 主标题 / 副标题 / 原有文字 / 页脚 / 全局组件，保留现有数据、图片、分类、排序、搜索、筛选与全部交互；不新增筛选项、不新增无关功能、不改全站配色；必须完整保留大图灯箱（含跨封面 / 内页连续翻页、原顺序与打开位置、上一张 / 下一张、页码、关闭、触屏滑动、保存图片），不重写灯箱功能。

### 修改内容（视觉 / 结构 / 交互衔接）
- **列表卡片（`cardHTML`）**：层级改为「专题 · 形态」→ 大号衬线刊名刊期 → 候选数量 → 底部标签（封面 · 内页 · 访谈）+「查看本期 ↗」；封面统一 3:4 图框、细边框、`object-fit: contain` 完整展示不裁切；取消整卡上浮 / 图片缩放，仅保留轻边框与阴影 hover；「待核实候选」角标保留；纯内页刊期继续在封面左上标注「内页画报」。
- **筛选区**：保留原有控件（专题 / 形态 / 年份 / 刊名 / 排序）与逻辑，样式更紧凑；手机端年份、形态 chips 改为单行横向滚动（隐藏滚动条），专题 4 项保留换行，刊名下拉 + 排序按钮同排；未新增搜索框、地区筛选等效果图中的示例控件。
- **详情弹层（`openDetail`）**：改为两栏网格——桌面左栏「完整大封面 + 封面版本切换（封面 A/B/C 缩略图，选中态酒红描边，点击切换大封面预览）+ 版本说明」，右栏「刊期与原有介绍（整理备注）、元信息、编辑内页、访谈与报道、核对来源」；手机端（≤820px）纵向堆叠：刊期与介绍 → 完整大封面 → 封面版本 → 编辑内页 → 访谈 → 来源；关闭按钮固定右上；无封面候选的刊期显示「内页画报」说明，不冒称封面。
- **大图灯箱（沿用并扩展原 `magazine-archive.js` 灯箱逻辑，未重写）**：
  - 图集合并为同一期「全部封面候选（按版本顺序）→ 全部内页候选（按原顺序）」，翻页可跨封面 / 内页连续浏览，不会跳到其他期，也不再拆成互不相通的两个图集。
  - 打开位置 = 所点图片（点大封面打开当前选中版本；点任意内页缩略图打开对应内页）；保留页码（`n / 总数 · 含封面 N 款`）、上一张 / 下一张、键盘 ← / →、Esc / 背景点击 / × 关闭。
  - 新增（补齐原有能力）：触屏左右滑动翻页（`touchstart/touchend`，阈值 42px）、保存图片链接（`<a download>` 指向当前原图路径）。
- **样式作用域**：全部新增 / 覆盖规则为 `style.css` 末尾「V2.1 杂志档案列表与详情视觉优化（z92）」块，仅使用 `.mz-*` 前缀与 `#mz*` 选择器，不影响其他页面、导航、音乐、首页倒计时与全局组件。
- **版本号**：`style.css?v=20261230z92`、`magazine-archive.js?v=20261230z92`（`magazine-archive-data.js` 数据未变保持 z91）；`node tools/build-pages.js` 重建 10 页与搜索索引。

### 文件
- 修改：`assets/js/magazine-archive.js`（卡片 / 详情 / 灯箱 UI 与触屏滑动、保存图片）、`assets/css/style.css`（末尾 V2.1 块）、`src/index.html`（style.css 版本）、`admin-news.html`（同上）、`tools/build-pages.js`（magazine-archive.js 版本）、`magazine.html` 及 9 个生成页（仅 style.css / 脚本版本号）、`CHANGELOG.md`
- 未改：`assets/js/magazine-archive-data.js`（分类与数据结果原样）、旧 `assets/js/magazine-data.js`、`app.js`、图片与缩略图（未重新处理图片）、其他页面区块与全局样式
- 备份：见上「回滚点」

### 测试（本地）
- 脚本 本地验收脚本（Playwright + 系统 Chrome；本地预览 本地预览，本地验收脚本 映射缩略图与补充包原图）：
  - 桌面 1440：**33 通过 / 0 失败**；手机 360 / 390 / 430：各 **35 通过 / 0 失败**（合计 138 项）。
  - 覆盖：标题 / 副标题 / 导航保留；控件齐全；桌面 4 列、手机 2 列、两列间距 10–12px；无横向溢出；年份横向滚动；封面 `object-fit: contain` 不裁切；卡片层级；年份 2027 → ELLE Japan；内页画报筛选全部标注且封面候选 0 款；VOGUE 刊名筛选；排序切换；个人专题 32 期加载更多；详情弹层打开、大封面完整、版本切换 3 款（A/B/C）与选中态切换、编辑内页 13 张、访谈原文链接、桌面双栏 / 手机纵向顺序；灯箱合并图集 16 张（3 封面 + 13 内页）、打开位置=当前选中封面（2/16）、→ 3/16 封面 C、→ 4/16 跨入内页、← 跨回封面、触屏左滑翻页、点第 2 张内页定位 5/16、保存图片链接（download + 原图路径）、Esc 关闭灯箱后详情保留、Esc 关闭详情；纯内页刊期（VOGUE Korea 2025-04）无版本切换、大封面标「内页画报」、灯箱 17 张全为内页；本地资源无 404；无 JS 报错；其他页面 index / fashion / news / gallery 无 JS 报错。
- 截图（测试截图）：`desktop-list.png`、`desktop-list-cards.png`、`desktop-detail.png`、`m390-list.png`、`m390-list-cards.png`、`m390-detail.png`、`m390-detail-2.png`、`m390-lightbox.png`、`m360-list.png`、`m360-list-cards.png`、`m430-list.png`、`m430-detail.png`。
- 仅模拟视口（系统 Chrome，含触屏事件模拟），未做真机 iPhone Safari 复测。

### 已知问题 / 待人工确认
- 未发布：仅本地分支提交与本地预览；确认后再决定是否合并发布。
- 图片 / 缩略图仍未入库（同 z91 说明：上线前需按授权复制 259 张补充原图与 740 张缩略图，否则线上 404）。
- 灯箱「保存图片」对补充包原图使用 `download` 属性；跨域策略由同源路径保证，预览服务器已映射，正式上线后路径同源。
- 效果图中的搜索框、地区筛选、面包屑与「拍摄花絮」页签未添加（按要求不新增筛选项 / 功能，保留网站原有控件与内容）。

---

## 2026-12-30 · 杂志档案 v2 重构（z91）· 已提交未发布（本地预览待确认）

> 状态：**已提交但未发布**（开发分支 `feat/magazine-archive-v2`，代码提交 `10c870c`；线上仍为 z90 `cbf6935`）。按 `WORKBUDDY_MAGAZINE_REBUILD.md` 与 `READ_ME_CN.md` 要求先做本地预览，未推送 GitHub、未部署主站/Pages；**图片与缩略图未入库**（待确认并核实授权后迁移）。

### 任务目标
以 01–06 CSV 与图片包为准重构杂志档案：新建规范数据层（刊期 / 版本 / 资产 / 访谈分离）、修复年份与刊期标签错位、饭制与无关素材移出主图库、封面与内页不混称、旧数据保留 legacy 映射；新版页面按「封面、内页与访谈」组织，未核实内容不得计入 verified 统计、不自动公开；先交迁移清单、预览与交接文件，经确认才发布。

### 迁移结果（前 → 后）
- 旧版：`assets/js/magazine-data.js` 157 条微博来源帖 / 105 个原始刊期标签 / 1273 次图片引用 / 1023 张不同原图（保留未动，作为回滚与 legacy 对照）。
- 输入：1313 张逐图分类（仓库现有 1023 + 补充包 290）；保留候选 **749**（封面候选 165、内页候选 584，其中 54 张早期团体画报标「团体待核」）；重复 **209**（8 完全重复 + 201 近似，映射 canonical_image_id 写入 `duplicateMap`）；移出主图库独立归档 **255**；排除 **54**；待核验暂不上线 **46**。
- 主列表：06 表 98 个正式候选刊期 → **94 期**进入主列表（剔除 4 期 period=unknown 的 `review_*` 候选，单列 `pendingUnknown`，不进入网页主列表）；独立归档/待核验 29 条单列 `excludedIssues`。
- 主列表资产：**740 张**（封面候选 **158** 款 + 内页候选 **582** 张；另 9 张属于 unknown 刊期不入主列表）；访谈 **21 篇**全部映射到对应刊期。
- 专题范围：个人 32 / 双人 2 / 团体 21 / 待确认 39；形态：纸本封面 49 / 数字封面 11 / 专刊·特刊 4 / 别册 3 / 内页画报 27。
- 已核实统计：**0 期 / 0 款封面**（所有候选均为 `needs_review`，未核实不计入）。
- legacy：157 条旧帖中 123 条映射到新刊期（`legacyToIssue`），34 条旧帖图片全部属于移出/待核/unknown 或并入其他条目，映射为 null 保留记录。

### 刊期与别名修正（依据 06 表与说明文档）
- `202009_dazed` → 2020 年 10 月刊（第 155 期，9 月公布）；`202701_elle-japan` → 2027 年 1 月刊（announcedAt 2026-11，公布时间不改正式刊期）；`202609_w` → 2026 年 9 月刊（Vol.9），合并「W Korea 2026 Vol.9」别名；`202611_vogue-china` → 2026 年 11 月刊，合并中英文别名；`202605_vmagazine` → V160 2026 夏季刊，普通 / 特别 / 韩文翻译版作为别名关联同一刊期（3 款封面候选）；`202006_elle-unknown` 保持刊期待核；`202503_billboard` 准确刊期待核；`202601-02_vogue-sg-digital`、`2023_elle-hongkong-digital` 月份留空。
- 同组拍摄关联：05 表的 17 组跨刊关系写入 `relations` 并生成 `editorialId` / `relatedIssues`；不同地区版本各自保留独立刊期，不重复上传同组画报。

### 数据结构（`assets/js/magazine-archive-data.js` → `window.JISOO_MAGAZINE_ARCHIVE`）
- `issues[]`：`issueId / publication / editionRegion / issueYear / issueMonth / issueSeason / volumeOrNumber / issueLabel / displayTitle / announcedAt / aliases / format / peopleScope / editorialId / relatedIssues / status / summaryZh / reviewNote / counts / variants[] / assets[] / interviews[] / sourceLinks[] / legacyIds[]`。
- `variants[]`：`id / label / format / imageId / sourceUrl / verificationStatus:'needs_review' / credit`；`assets[]`：`id / role(cover|editorial) / roleReview / path / thumb / width / height / sha256 / sourceUrl / sourceType / sourceLabel / credit / origin / rightsStatus / verificationStatus`。
- `stats`、`pendingUnknown[]`、`excludedIssues[]`、`relations[]`、`duplicateMap{}`、`legacyToIssue{}`。

### 界面（仅 magazine.html，不与其他页面联动）
- H1「杂志档案 / MAGAZINE ARCHIVE」+ 副标题「封面、内页与访谈。按正式刊期与发行版本整理…」；统计条区分「已核实 0 期（个人 0 · 双人 0 · 团体 0）/ 已核实封面 0 款」与「候选待核实 94 期 / 封面候选 158 款 / 内页候选 582 张 / 访谈 21 篇」。
- 筛选：一级 全部 / 个人专题 / 双人专题 / 团体专题；二级 全部形态 / 纸本封面 / 数字封面 / 专刊·特刊 / 内页画报；年份动态 2016–2027；刊名下拉；最新 / 最早排序；每次 24 期 + 加载更多。
- 卡片：4 列桌面 / 3 列 ≤1180 / 2 列手机；封面统一 3:4 图框 `object-fit: contain` 不裁切；无独立封面候选的刊期标注「内页画报」且不冒称封面；每卡显示刊名·地区、刊期、专题、候选款数 / 内页数 / 访谈标记、待核实状态。
- 详情弹层：刊期元信息（别名、同组关联、核实状态）、正式封面候选（每款注明版本，不同裁切不另算）、编辑内页（团体待核标记）、访谈与报道（原创摘要 + 原文链接；无原文不显示入口）、核对来源（含旧微博 legacy ID）。
- 灯箱：按需加载原图，Esc 关闭、←/→ 切图、计数与图源/版权说明；仅轻微 hover，无新增粒子/渐变/闪光/轮播。
- 未改其他页面、音乐、首页倒计时、全局样式；旧 `magazine-data.js` 保留但不再加载。

### 文件
- 新增：`assets/js/magazine-archive-data.js`（规范数据层，约 565KB）、`assets/js/magazine-archive.js`（页面渲染与交互）、`tools/build-magazine-archive.mjs`（CSV → 数据层构建脚本）
- 修改：`src/index.html`（杂志区块标记 + style.css 版本）、`assets/css/style.css`（末尾 V2.0 `mz-` 样式块）、`tools/build-pages.js`（杂志页脚本引用）、`magazine.html` 及 9 个根目录页（仅 `style.css?v=20261230z91` 版本号）、`admin-news.html`（同上）、`CHANGELOG.md`
- 未入库（待确认后迁移）：补充包 259 张原图（仍在 本地资料包）、740 张预览缩略图（仅本地 本地验收脚本，21MB，WebP 560px）

### 测试
- `node tools/build-magazine-archive.mjs`：生成 94 期 / 740 资产 / 21 访谈 / 123 legacy 映射；统计与 summary.json 一致。
- Playwright（本地验收脚本，桌面 1440 + 手机 390）→ **56 通过 / 0 失败**：统计区分已核实 0 与候选 94；年份 2016–2027；2027 筛选仅 ELLE Japan 2027-01；DAZED 第 155 期归 2020 年 10 月刊；内页画报筛选全部标「内页画报」且封面候选 0 款；个人专题 32 期（加载更多）；VOGUE 刊名筛选；排序切换；VOGUE HK 2024-06 详情（封面 3 / 内页 13 / 访谈原文链接 voguehk.com / 无溢出）；纯内页刊期显示「未发现独立封面候选」；灯箱打开加载原图、→ 切图、Esc 关闭；本地资源无 404、无 JS 报错、手机无横向滚动。
- 跨页 sanity：index / fashion / magazine 无 JS 报错。仅模拟视口（系统 Chrome），未做真机 Safari。

### 已知问题 / 待人工确认
- 未发布：仅本地分支提交与本地预览（本地预览，由 本地验收脚本 映射本地缩略图与补充包原图）。
- 全部 94 期与 740 张资产均为 `needs_review`：刊期归属、封面版本、图源与转载授权需人工逐项核实；`verified` 计数保持 0。
- 39 期专题范围待确认（仅在「全部」显示）；4 期 unknown 与 29 条独立归档不入主列表；34 条旧微博帖未映射到主列表（图片被移出/待核/unknown）。
- 补充包 259 张原图与 740 张缩略图尚未入库；确认上线并核实授权后再复制/生成并提交，否则线上会出现 404。
- 旧版 `magazine-data.js` 与新数据并存（旧文件未加载）；如需彻底清理需确认回滚窗口结束。

### 回滚
- 已备份旧版杂志资料，旧版数据文件保持不变。

---

## 2026-12-30 · 时尚足迹起始年份改为 2015（z95）· 已随 z96 发布（2026-12-30 22:2x）

> 状态：**已随 z96 发布**（2026-12-30 22:18–22:33）。代码提交 `66cbe32`（分支 `fix/fashion-miles-2015`），已合并入 `style/magazine-ui-polish`（合并提交 `746909b`）并随 z96 推送 GitHub、部署香港主站与 GitHub Pages（`fashion.html` 线上含「与 iKON」1 次、无「与 Rosé」、2015–2026 足迹与 SEO 生效）。仅更新 `fashion.html` 的「时尚足迹」列表与时间范围文案、SEO 描述年份范围；页面样式、品牌卡片、其他内容与全局组件均未改。
> 版本号说明：`z91–z94` 属于未合并的杂志档案分支（`feat/magazine-archive-v2` / `style/magazine-ui-polish`），本次时尚页使用 `z95` 避免冲突。

### 任务目标（用户原始要求摘要）
仅更新时尚页面的「时尚足迹」，起始年份改为 2015；只保留 JISOO 个人品牌经历及重要时尚活动，不收录 BLACKPINK 团体代言；2015–2022 使用用户提供的精简文案（个人共同出演的广告注明合作对象，不称个人独家代言）；2023–2026 原有时尚足迹保留不变；调整时间范围，保持当前页面样式及其他内容不变；完成后更新交接档案。随后用户补充：把 2017、2018 两条中的「与 Rosé」删掉。

### 修改内容
- 「时尚足迹」列表由 9 条（2018–2026）改为 **12 条（2015–2026）**：
  - 2015：出演 Samsonite RED、Nikon、AngelStone 广告；与 iKON 担任 SMART 学生服品牌模特。
  - 2016：出演 LG 手机系列广告。
  - 2017：担任 moonshot 气垫产品模特。（已按补充要求删去「与 Rosé」）
  - 2018：担任 KISS ME 广告模特；出席 Coach 纽约及上海时装秀。（已按补充要求删去「与 Rosé」）
  - 2019：合作 Cartier 珠宝画报，出席 Burberry 伦敦时装周；12月成为 Dior Beauty 韩国大使。
  - 2020：参与 Dior Bobby 手袋及 Pasha de Cartier 腕表企划。
  - 2021：成为 it MICHAA 品牌缪斯、Dior 时装与美妆全球大使及 CELEBe 品牌广告模特。
  - 2022：成为 Cartier 全球品牌大使。
  - 2023–2026：保留原内容不变（2023 Dunst 官方品牌大使 / 12 月 Dyson 护发品牌大使；2024 Self-Portrait 品牌合作 + Alo Yoga、Tommy Hilfiger 全球品牌大使；2025 Alo Sunset 特别版运动鞋企划；2026 首次出席 Met Gala + Salomon 全球品牌大使）。
- 时间范围文案：`.fashion-foot-head p` 由「从 2018 年的第一排，到 2026 年的 Met Gala 阶梯。」改为「从 2015 年的第一支广告，到 2026 年的 Met Gala 阶梯。」；`tools/build-pages.js` 中 fashion 页 SEO 描述由「2018–2026 时尚足迹」改为「2015–2026 时尚足迹」。
- 列表不含 BLACKPINK 团体商业合作；共同出演仅注明合作对象（iKON），未使用「个人独家代言 / 个人代言」等表述。
- 版本号：`assets/js/search-static.js?v=20261230z95`（搜索索引含 12 条时尚足迹）；`node tools/build-pages.js` 重建 10 页。

### 文件
- 修改：`src/index.html`（时尚足迹列表 2015–2022 + 时间范围文案 + search-static 版本号）、`tools/build-pages.js`（fashion SEO 描述 2015–2026）、`fashion.html`（重建）、其余 9 个根目录页与 `assets/js/search-static.js`（仅版本号 / 搜索索引随母版重建）、`CHANGELOG.md`
- 未改：`assets/css/style.css`、`assets/js/app.js`、`assets/js/data.js`、品牌卡片与其他区块、其他页面内容。

### 测试
- 本地验收脚本（Playwright，本地 本地预览）：桌面 1440 与手机 390 各 8 项，合计 **16 通过 / 0 失败**：12 条时尚足迹（2015–2026）逐字匹配；起始年份文案为 2015；2023–2026 原内容不变；不含 BLACKPINK 团体代言；仅保留 iKON 合作对象、已删去 Rosé 且未称个人独家代言；品牌卡 7 张未改动；SEO 描述为 2015–2026；页面无横向溢出、无 JS 报错。
- 截图：测试截图、`mobile-miles-2015.png`（桌面双列 / 手机单列，样式未变）。仅模拟视口，未做真机 Safari。

### 已知问题 / 待确认
- 未发布：仅本地分支提交；确认后再合并发布。
- 2015 条目中「与 iKON 担任 SMART 学生服品牌模特」按用户提供的核实文案保留（已注明合作对象，不称个人独家代言）；如需同样删去合作对象请告知。
- 2023–2026 按原样保留（含 12 月 Dyson 护发品牌大使等），未改。

### 回滚
- 2018–2026 九条版本的原文保留在版本历史中。


---

## 2026-12-30 · 时尚页其余品牌卡与时尚足迹按核实文案修正（z90）· 已部署且验证通过

> 状态：**已部署且验证通过**（2026-12-30 17:19–17:23 北京时间）。代码提交 `fe598da`，文档提交 `488cb2e`，发布记录提交见 `git log`。分支 `fix/fashion-brands-rest` 已合并进 `main` 并推送 GitHub；香港主站与 GitHub Pages 均已上线 z90。仅修改文字与资料来源说明，未调整布局、图片、样式、动画或任何代码逻辑。

### 任务目标（用户原始要求摘要）
继续修正 `fashion.html` 中其余五个品牌卡片（Dior、Cartier、Tommy Hilfiger、Dyson、Salomon）及「时尚足迹」，严格使用用户提供的核实文案，不自行扩写或添加未经证实的身份；保留上一轮 Alo Yoga 和 Self-Portrait 的修订；区分品牌合作、地区大使、品牌大使、全球品牌大使；页面资料来源改为品牌官方公告、BLISSOO 官方新闻与可靠时尚媒体，不以维基百科作为唯一来源；不调整布局、图片、效果或无关功能；更新 `CHANGELOG.md`，完成后汇报，不自动推送或发布。

### 修改项（修订前 → 修订后）

**Dior**
- 时间：`2019 — 至今`（不变；「品牌合作起始年份」说明放在详情末尾括号）
- 身份标签：`全球品牌大使` → `时装与美妆全球大使`
- 类别行：`时装 · 美妆 双线全球大使` → `时装与美妆`（类别，避免与身份标签重复；沿用其身份表述，不新增身份）
- 详情：前 `2019 年 12 月成为 Dior Beauty 韩国大使，2021 年 3 月升任时装与美妆双线全球大使；2026 年出席 Jonathan Anderson 时代的 Dior 秀场与高订系列，也是她 Met Gala 首秀的造型来源。` → 后 `2019 年成为 Dior Beauty 韩国大使，2021 年 3 月升任时装与美妆双线全球大使。参与 Lady Dior、Dior Beauty 等广告企划，2026 年身着 Dior 礼服首次出席 Met Gala。（2019 为品牌合作起始年份）`

**Cartier**
- 时间：`2022 — 至今`（不变）；身份：`全球品牌大使`（不变）；类别：`珠宝与腕表`（不变）
- 详情：前 `2019 年首次为 Cartier 拍摄杂志封面，2022 年 5 月成为全球品牌大使；Panthère、Clash、Trinity 等系列广告均有出镜。` → 后 `2019 年参与 Cartier 珠宝杂志拍摄，2022 年 5 月成为全球品牌大使，加入 Panthère de Cartier 家族。2024 年参与 Trinity 百年企划，2026 年佩戴 Cartier 珠宝出席 Met Gala。`

**Tommy Hilfiger**
- 时间：`2024 — 至今`（不变）；身份：`全球品牌大使`（不变）；类别：`美式经典服饰`（不变）
- 详情：前 `2024 年起担任全球品牌大使，以 #TommyFamily 的家族叙事出镜节日短片与纽约、上海的品牌活动。` → 后 `2024 年 10 月官宣全球品牌大使，出镜品牌秋季广告，随后参与跨年度新年系列、2025 年春季女装及 2026 年 Only in New York 秋季企划。`

**Dyson**
- 时间：`2023 — 2024`（不变；「已核实公开活动年份，不代表合约终止日期」说明放在详情末尾括号）
- 身份标签：`全球品牌大使` → `护发品牌大使`
- 类别：`护发科技`（不变）
- 详情：前 `2023 年起担任 Dyson 护发全球品牌大使，以一头黑长直出镜品牌广告与活动。` → 后 `2023 年 12 月成为 Dyson 护发品牌大使，首个合作项目为 Ceramic Pop 限定配色 Airwrap 多功能造型器。2024 年 3 月与品牌创始人 James Dyson 共同出席新品发布活动。（2023—2024 为已核实公开活动年份，不代表合约终止日期）`

**Salomon**
- 时间：`2026 — 至今`（不变）；身份：`全球品牌大使`（不变）；类别：`户外与越野跑`（不变）
- 详情：前 `2026 年 5 月官宣成为 Salomon 全球品牌大使，以 XT-Whisper GTX 等鞋款出镜，开启了「运动机能」的新章节。` → 后 `2026 年 5 月成为 Salomon 全球品牌大使，是首位获此身份的韩国艺人。随后在首尔拍摄 IN THE OPEN 2026 秋冬系列广告，呈现城市与户外运动风格。`

**Alo Yoga / Self-Portrait**：保留上一轮（z89）修订，未改动。

**时尚足迹**（由 6 条改为 9 条，2018–2026 全部按核实文案）
- 前：2018 `与 Coach 合作，出席纽约与上海时装周`；2019 `首次为 Cartier 拍摄杂志封面；出席 Burberry 伦敦时装周`；2020 `被 Dior 称为品牌缪斯；出演 Cartier Panthère 广告`；2023 `成为 Dunst 全球品牌大使`；2024 `与 Self-Portrait 开启品牌合作；成为 Alo Yoga、Tommy Hilfiger 全球品牌大使。`；2026 `首度出席 Met Gala；成为 Salomon 全球品牌大使`
- 后：
  - 2018：`出席 Coach 纽约及上海时装秀。`
  - 2019：`成为 Dior Beauty 韩国大使；参与 Cartier 珠宝杂志拍摄；出席 Burberry 伦敦时装周秀场。`
  - 2020：`参与 Dior Bobby 手袋及 Pasha de Cartier 腕表相关企划。`
  - 2021：`成为 Dior 时装与美妆全球大使。`
  - 2022：`成为 Cartier 全球品牌大使。`
  - 2023：`成为 Dunst 官方品牌大使；12 月成为 Dyson 护发品牌大使。`
  - 2024：`开启 Self-Portrait 品牌合作；成为 Alo Yoga、Tommy Hilfiger 全球品牌大使。`
  - 2025：`参与 Alo Sunset 特别版运动鞋企划。`
  - 2026：`首次出席 Met Gala；成为 Salomon 全球品牌大使。`

**资料来源说明（fashion 区块底部 section-note）**
- 前：`品牌合作与年份整理自维基百科「Jisoo」条目及公开报道，具体称谓与合约以品牌官方公布为准。`
- 后：`品牌合作与年份整理自品牌官方公告、BLISSOO 官方新闻与可靠时尚媒体报道，具体称谓与合约以品牌官方公布为准。`

**未改**：SEO 描述（仍为上一轮的「品牌大使与合作档案，以及 2018–2026 时尚足迹」）、页面标题、`style.css`、`app.js`、`data.js`、其他区块与功能。

### 核实来源
- 本轮文案为用户提供的核实版本；来源类别为品牌官方公告、BLISSOO 官方新闻与可靠时尚媒体报道。
- 上一轮（z89）记录的官方链接仍适用：BLISSOO 官方新闻（jisoo-meet-alo / jisoo-alo-sunsetsneakers-bloompink / jisoo-alo-fa26 / jisoo-selfportrait-24ss）、Self-Portrait 官网（diary-of-a-pop-star / portraits-of-jisoo）。本轮用户未提供新链接，未自行补充链接。

### 修改文件
- `src/index.html`（母版：Dior / Cartier / Tommy Hilfiger / Dyson / Salomon 五张卡、时尚足迹 9 条、资料来源说明、`search-static.js?v=20261230z90`）
- `fashion.html`（由母版重建）
- 其余 9 个根目录生成页 + `assets/js/search-static.js`：仅 `search-static.js?v=20261230z90` 版本号与搜索索引中的品牌/足迹文案随母版重建
- 更新变更记录。

### 测试
- 本地 本地预览 + Playwright（本地验收脚本）→ **26 通过 / 0 失败**：
  - 桌面 1440 与手机 390：7 张品牌卡（含 Alo / Self-Portrait 上一轮修订）时间、身份、类别、详情逐字匹配；时尚足迹 9 条（2018–2026）逐字匹配；资料来源含「品牌官方公告、BLISSOO 官方新闻与可靠时尚媒体报道」且页面无「维基百科」；SEO 描述仍为「品牌大使与合作档案」；品牌卡文字无溢出、页面无横向滚动、无 JS 报错。
- 截图检查桌面与手机端品牌卡、时尚足迹：换行正常、版式与样式未变。
- 仅模拟视口（系统 Chrome），未做真机 iPhone Safari 复测。

### 已知问题 / 待人工确认
- 线上 `fashion.html` 与 `assets/js/search-static.js?v=20261230z90` 已确认生效；未做真机 iPhone Safari 复测。
- Dior 的「（2019 为品牌合作起始年份）」与 Dyson 的「（2023—2024 为已核实公开活动年份，不代表合约终止日期）」以括号附在详情末尾展示，避免撑破顶部时间标签；如希望放在时间标签旁或改用脚注，可再调整。
- 首页「关于」段落仍写「先后与 Tommy Hilfiger、Alo、Self-Portrait、Dyson、Salomon 等品牌合作」（泛称合作，未称代言），本次未改。

### 发布记录（2026-12-30）
- **版本**：z90（资源 `assets/js/search-static.js?v=20261230z90`；`style.css`/`app.js` 未变） · **发布日期**：2026-12-30 17:19–17:23（北京时间）
- **commit SHA**：`fe598da`（z90 文案与重建页）、`488cb2e`（CHANGELOG 预记录）、发布记录提交见 `git log`
- **部署目标**：香港主站（Nginx）；GitHub Pages（`Jisoo103-Rukasa/-Jisoo-Portfolio-Web` main）
- **主站发布结果**：成功。发布前备份相关文件（fashion.html 等 10 个页面、search-static.js）；上传 11 个文件解包并重建预压缩文件。
- **线上验证**：
  - 主站：`fashion.html` 含「时装与美妆全球大使」2 处、「护发品牌大使」3 处、「首位获此身份的韩国艺人」、「参与 Alo Sunset 特别版运动鞋企划」、新 2024 足迹与资料来源说明；「维基百科」0 次；`index.html` 引用 `search-static.js?v=20261230z90`，搜索索引含新品牌/足迹文案（200，13789 字节）。
  - GitHub Pages：`fashion.html` 上述新文案均生效、「维基百科」0 次；`index.html` 为 `search-static.js?v=20261230z90`，搜索索引含新 Salomon 文案（推送后约 2 分钟构建完成）。
- **已知问题**：无线上异常；未做真机 iPhone Safari 复测。

---

## 2026-12-30 · 时尚页品牌身份修正：Alo Yoga / Self-Portrait（z89）· 已部署且验证通过

> 状态：**已部署且验证通过**（2026-12-30 17:14–17:17 北京时间）。代码提交 `45ec565`，文档提交 `f9bb643`，发布记录提交见 `git log`。分支 `fix/fashion-alo-selfportrait` 已合并进 `main` 并推送 GitHub；香港主站与 GitHub Pages 均已上线 z89。仅修改文字与 SEO 描述，未调整页面布局、样式、动画或任何代码逻辑。

### 任务目标（用户原始要求摘要）
仅修正 `fashion.html` 中 Alo Yoga 和 Self-Portrait 的品牌身份及相关文字，不调整页面布局、样式或动画：
1. Alo Yoga：时间 2024 — 至今；身份标签「全球品牌大使」；类别「运动与健康生活方式」；详情按官方口径重写（2024 年 1 月成为全球品牌大使，参与春季系列广告、2025 West Coast Wellness 企划、Sunset 特别版运动鞋推广，并出镜 2026 年秋季系列广告）。
2. Self-Portrait：时间 2024 — 至今；身份标签「品牌合作」；类别「伦敦设计师品牌」；详情按官方口径重写（2024 年 3 月开启品牌合作，春夏系列广告，Diary of a Pop Star、2025 秋冬、2026 Portraits of a Screen Star 等系列企划）。**禁止描述为品牌代言人或全球品牌大使。**
3. 同步修正「时尚足迹」2024 年记录为：与 Self-Portrait 开启品牌合作；成为 Alo Yoga、Tommy Hilfiger 全球品牌大使。
4. 页面 SEO 描述中的「品牌大使版图」改为「品牌大使与合作档案」。
5. 核对官方来源和桌面、移动端文字显示，保持其他品牌及页面逻辑不变。

### 修订前后内容

**Alo Yoga 品牌卡**
- 身份标签：`品牌代言人` → `全球品牌大使`
- 类别：`运动生活方式` → `运动与健康生活方式`
- 详情（前）：`2024 年成为 Alo Yoga 代言人，2026 年在香港拍摄「A little Alo moment」系列，把舞台上的能量带进日常。`
- 详情（后）：`2024 年 1 月成为 Alo Yoga 全球品牌大使，参与春季系列广告、2025 年 West Coast Wellness 企划与 Sunset 特别版运动鞋推广，并出镜 2026 年秋季系列广告。`

**Self-Portrait 品牌卡**
- 身份标签：`品牌代言人` → `品牌合作`
- 类别：`伦敦设计师品牌`（保持不变）
- 详情（前）：`2024 年成为 Self-Portrait 首位由音乐人担任的形象代言人，蕾丝与蝴蝶结的少女感成了她的另一面。`
- 详情（后）：`2024 年 3 月开启品牌合作，出镜春夏系列广告，随后参与 Diary of a Pop Star、2025 年秋冬及 2026 年 Portraits of a Screen Star 等系列企划。`

**时尚足迹 · 2024**
- 前：`成为 Self-Portrait 首位音乐人代言人，并接连拿下 Tommy Hilfiger、Alo Yoga 与 Dyson`
- 后：`与 Self-Portrait 开启品牌合作；成为 Alo Yoga、Tommy Hilfiger 全球品牌大使。`

**SEO 描述（fashion.html 的 meta description / og:description / twitter:description）**
- 前：`Dior、Cartier、Tommy Hilfiger、Alo Yoga、Self-Portrait、Dyson、Salomon——JISOO 的品牌大使版图与 2018–2026 时尚足迹。`
- 后：`Dior、Cartier、Tommy Hilfiger、Alo Yoga、Self-Portrait、Dyson、Salomon——JISOO 的品牌大使与合作档案，以及 2018–2026 时尚足迹。`（按要求把「品牌大使版图」改为「品牌大使与合作档案」，并把连接词改为「，以及」避免两个「与」连用）

### 官方核实来源（用户提供）
- https://www.blissoo.co.kr/en/news/view/?lang=en&name=jisoo-meet-alo
- https://blissoo.co.kr/en/news/view/?lang=en&name=jisoo-alo-sunsetsneakers-bloompink
- https://www.blissoo.co.kr/en/news/view/?lang=en&name=jisoo-alo-fa26
- https://www.blissoo.co.kr/en/news/view/?lang=en&name=jisoo-selfportrait-24ss
- https://www.self-portrait.com/en-kr/collections/diary-of-a-pop-star
- https://shop.us.self-portrait.com/collections/portraits-of-jisoo

### 修改文件
- `src/index.html`（母版：Alo / Self-Portrait 两张品牌卡、时尚足迹 2024、`search-static.js` 版本号）
- `tools/build-pages.js`（fashion 页 SEO 描述）
- `fashion.html`（由母版重建：文案 + 三个 meta 描述）
- 10 个根目录生成页 + `assets/js/search-static.js`：仅 `search-static.js?v=20261230z89` 版本号与搜索索引中 Alo / Self-Portrait 条目随母版重建
- 未修改：`assets/css/style.css`、`assets/js/app.js`、`assets/data.js`、其他品牌卡片、任何逻辑与自动发布配置

### 测试
- 本地 本地预览 + Playwright（本地验收脚本）→ **20 通过 / 0 失败**：
  - 桌面 1440 与手机 390：Alo / Self-Portrait 的时间、身份标签、类别、详情逐字匹配；页面无残留「品牌代言人」；Self-Portrait 未被称作代言人/大使；时尚足迹 2024 文案正确；meta description / og:description 含「品牌大使与合作档案」且无「品牌大使版图」；品牌卡文字无溢出、页面无横向滚动、无 JS 报错。
- 截图检查桌面与手机端品牌卡与时尚足迹：文字换行正常、卡片无溢出、版式与样式未变。
- 仅模拟视口（系统 Chrome），未做真机 iPhone Safari 复测。

### 已知问题 / 待人工确认
- 线上 `fashion.html`、`assets/js/search-static.js?v=20261230z89` 已确认生效；未做真机 iPhone Safari 复测。
- 首页「关于」段落仍写「先后与 Tommy Hilfiger、Alo、Self-Portrait、Dyson、Salomon 等品牌合作」，属泛称合作、未称代言，本次按要求未改（如需统一口径可另行确认）。

### 发布记录（2026-12-30）
- **版本**：z89（资源 `assets/js/search-static.js?v=20261230z89`；`style.css`/`app.js` 未变仍为 z88/z86） · **发布日期**：2026-12-30 17:14–17:17（北京时间）
- **commit SHA**：`45ec565`（z89 文案与重建页）、`f9bb643`（CHANGELOG 预记录）、发布记录提交见 `git log`
- **部署目标**：香港主站（Nginx）；GitHub Pages（`Jisoo103-Rukasa/-Jisoo-Portfolio-Web` main）
- **主站发布结果**：成功。发布前备份相关文件（fashion.html 等 10 个页面、search-static.js）；上传 11 个文件解包并重建预压缩文件。
- **线上验证**：
  - 主站：`fashion.html` meta description 为「…JISOO 的品牌大使与合作档案，以及 2018–2026 时尚足迹。」；页面「品牌代言人」出现 0 次；含「与 Self-Portrait 开启品牌合作；成为 Alo Yoga、Tommy Hilfiger 全球品牌大使。」；`index.html` 引用 `search-static.js?v=20261230z89`，搜索索引已含新文案（200，13079 字节）。
  - GitHub Pages：`fashion.html` meta 描述、Self-Portrait 新详情与 2024 时尚足迹均为新版，「品牌代言人」0 次；`index.html` 为 `search-static.js?v=20261230z89`，搜索索引含新 Alo 文案（推送后约 2 分钟构建完成）。
- **已知问题**：无线上异常；未做真机 iPhone Safari 复测。

---

## 2026-12-30 · 首页倒计时卡片背景（z88）· 已部署且验证通过

> 状态：**已部署且验证通过**（2026-12-30 17:02–17:07 北京时间）。代码提交 `ffffc4e`（rebase 到 origin/main 后；rebase 前为 `fc346d8`），文档提交 `682ee6a`，发布记录提交见 `git log`。分支 `feat/countdown-bg` 已合并进 `main` 并推送 GitHub；香港主站与 GitHub Pages 均已上线 z88。
> 说明：`z87` 为未合并的 `feat/news-quality` 分支（V1.6 动态质量专项）预留版本号，本次未包含动态改动。

### 任务目标
将用户提供的三张 WebP 放到 `assets/img/countdown/`，分别作为首页三个倒计时卡片的背景：`countdown-blur.webp` → blur 专辑发行；`countdown-jisoo-day.webp` → Jisoo Day 生日；`countdown-chugether.webp` → CHU-GETHER Party。按各事件实际 ID 绑定、不按卡片顺序绑定；背景铺满卡片、保持原始比例、优先展示右侧主体、保留左侧文字空间；必要时加轻微遮罩保证倒计时数字与按钮清晰；不改卡片功能、倒计时计算、日期、外链、桌面布局与移动端适配逻辑。

### 新增
- `assets/img/countdown/countdown-blur.webp`（960×864）、`countdown-jisoo-day.webp`（1672×941）、`countdown-chugether.webp`（1672×941）：原样拷贝自用户提供的文件。
- `assets/css/style.css` 末尾 V1.7 块：
  - 按事件 ID 绑定：`.now-card[data-event="blur"]`、`.now-mini[data-event="birthday"]`、`.now-mini[data-event="party"]`（事件配置在 `assets/js/data.js` 的 `events`，第三个活动实际 `id` 为 `party`，不是 `chugether`；`app.js` 渲染时把 `ev.id` 写入卡片 `data-event`，所以换顺序/换主焦点也不会错配）。
  - 背景 `background-size: cover`、`background-repeat: no-repeat`；blur 主卡 `background-position: 70% 46%`，两张迷你卡 `right center`（主体靠右）。
  - 遮罩：blur 主卡左侧深酒红渐变（0.94 → 0），迷你卡左侧纸色渐变（0.95 → 0）；迷你卡隐藏右上角装饰弧线 `::before`，主卡点阵透明度降到 0.12。
  - 手机端 `≤720px` 遮罩加重并调整 `background-position`；平板 / 小笔记本 `601–1100px` 迷你卡遮罩加厚（避免 CHU-GETHER 标题压到右侧深红幕布导致对比度不足）。

### 修改
- `src/index.html`、`admin-news.html`：`style.css` 版本号 `?v=20261226z84` → `?v=20261230z88`；`node tools/build-pages.js` 重新生成 10 个根目录页面与 `assets/js/search-static.js`（生成日期）。
- 未改动：`assets/js/app.js`、`assets/js/data.js`（倒计时计算、日期、外链、事件配置）、卡片 HTML 结构、桌面与移动端布局规则。

### 测试（本地）
- 本地 本地预览 + Playwright（脚本 本地验收脚本）→ **12 通过 / 0 失败**：桌面 1440 与手机 390 下三张卡均按 `data-event`（blur / birthday / party）绑定到正确图片、`background-size: cover`、三张图均返回 200、无 JS 报错。
- 截图检查 1440 / 1024 / 768 / 390 四个宽度：主体（blur 手写体与光晕、蛋糕、红幕与花束）在右侧可见，左侧文字、倒计时数字与按钮清晰；768px 下发现 CHU-GETHER 标题压到深色幕布，已加 `601–1100px` 遮罩修正后复测通过。
- 说明：为模拟视口测试（系统 Chrome），未做真机 iPhone Safari 复测。

### 已知问题 / 待人工确认
- 未做真机 iPhone Safari 复测；线上 `style.css?v=20261230z88` 与三张背景图已确认正常加载（服务器预压缩脚本不处理 webp，直接随文件上传）。
- 背景图位置/遮罩强度如想微调，只需改 `style.css` 末尾 V1.7 块里的 `background-position` 与渐变停靠点。

### 发布记录（2026-12-30）
- **版本**：z88（资源 `?v=20261230z88`） · **发布日期**：2026-12-30 17:02–17:07（北京时间）
- **commit SHA**：`ffffc4e`（z88 代码，rebase 后；原 `fc346d8`）、`682ee6a`（CHANGELOG 预记录）、发布记录提交见 `git log`
- **部署目标**：香港主站（Nginx）；GitHub Pages（`Jisoo103-Rukasa/-Jisoo-Portfolio-Web` main）
- **主站发布结果**：成功。发布前备份相关文件（style.css、10 个根目录 HTML、admin-news.html、search-static.js）；按差异上传 16 个文件（含 `assets/img/countdown/` 3 张 webp）解包并重建预压缩文件。
- **线上验证**：
  - 主站：`index.html` 与 `admin-news.html` 均为 `style.css?v=20261230z88`；style.css 含 3 处 countdown 背景引用，gzip 生效（Content-Encoding: gzip，50166 字节）；三张背景图 200（30060 / 73764 / 60532 字节，与本地一致）。
  - 主站真实浏览器（Playwright，桌面 1440）：`#nowGrid [data-event]` 三卡分别绑定 `countdown-blur.webp` / `countdown-jisoo-day.webp` / `countdown-chugether.webp`，无 JS 报错、无图片加载失败。
  - GitHub Pages：`index.html` 为 `style.css?v=20261230z88`；style.css 含 3 处背景引用；三张图 200 且字节一致（推送后约 2 分钟构建完成）。
- **已知问题**：无线上异常；未做真机 iPhone Safari 复测。

---

## 2026-12-27 · V1.4 杂志栏目与全站打磨（z42–z54）

### 新增
- **「杂志」栏目上线**：导航新增「杂志」，收录 JISOO 杂志封面与内页原图，按年份分组（2026–2021），支持「年份 + 杂志品牌」双重筛选，点击封面进入多图灯箱（可保存原图），每条含整理摘要、期数、来源链接与图源署名。
  - 数据来源：@Perisoo_小球 已筛选 98 条；@逻辑画像《Jisoo 2026 年杂志封面汇总》「封面 / 数字刊封面」25 条 74 图；《Jisoo 2025 年杂志封面合集》22 条 115 图；《Jisoo 2024 年杂志封面汇总合集》+《Jisoo 22 年刊物封面汇总》12 条 74 图。经 dHash + 像素均差复核去重后共 **157 条 / 1273 张原图**（2026:50 / 2025:45 / 2024:41 / 2023:14 / 2022:5 / 2021:2）。
- **动态页 v2**：29 条动态封面本地化（微博 / blissoo 官方 / YouTube，WebP）；默认视图新增通栏「本期头条」大卡（左图右文、固定高度）；无封面条目改用编辑风占位封面（酒红渐变 + ✿ 水印 + 按分类配色）；双列网格 + 移动端单列。
- **动态 AI 审核**：采集入库时先过关键词（广告 / 辱骂 / 威胁 / 诈骗直接拒绝），含 BLACKPINK 相关词或 AI 拿不准的转后台人工审核，其余自动发布（collect-news v14）。
- **画报新增 18 张**：@Perisoo_小球 2023-11-14 19:30「Hawaii 夏日甜心」扫图（画报共 2772 张）。
- **首页大图升级**：替换为高清原图（3412×1920 WebP）。
- **音乐弹窗说明**：改为「音频为本地收藏文件，仅供试听；除 Hugs & Kisses 为 90 秒片段外，其余均为完整版。」
- **动态页说明**：改为「只收录 JISOO 的个人动态，均采集自官方与公开新闻源，经翻译与审核发布，每条都标注真实来源。」

### 优化
- **顶部导航重排**：顺序调整为「首页 · 音乐 · 杂志 · 时尚 · 影视 · 画报 · 荣誉 · 年表 · 留言」；「动态」不再占主导航，入口保留在首页「最新动态」区块、页脚「最新动态」与留言页「下一栏 → 最新动态」。
- **导航当前类目高亮**：由小圆点改为实心胶囊（浅色页酒红底白字，深色顶部页金色底深字），悬停有淡色反馈。
- **杂志筛选条**：吸顶悬浮（滚动长列表时常驻）；移动端年份 / 品牌单行横向滑动，品牌默认只展示前 5 个（桌面 8 个），其余收进「更多杂志 +N」，选中项自动保留可见并滚入视野，选完自动收起。
- **年表悬浮窗**：悬停模式卡片不再拦截鼠标（只跟随光标），跨年份 / 条目切换立即更新内容；点击条目固定后才可交互（图文卡片、滚动、× 关闭）；穿过条目空隙时保持显示，离开列表稍作停留再关闭；滚动后命中区域缓存自动失效。
- 站内搜索新增「杂志」别名；画报数量文案更新为 2772 / 2752。

### 修复
- 动态页无封面占位卡片被旧样式压成 72px、文字出框（清理失效旧规则并补全换行 / 省略约束）。
- 年表悬浮窗在条目间移动时被自身遮挡导致「卡住」、切换延迟与闪烁。
- 首页大图清晰度不足。

### 部署
- 站点从阿里云大陆 ECS 迁出（未备案被 ICP 拦截），改用**腾讯云香港轻量服务器**：Nginx + Let's Encrypt HTTPS（`jisooforever.click` / `www`，自动续期）+ HTTP 301 跳转；GitHub Pages 保留为同步源，服务器 cron 每 5 分钟同步动态快照。

---

## 2026-12-27 · V1.3 细节打磨与彩蛋

### 新增
- **实时动态 AI 审核（V1.3.1）**：采集入库时自动审核——关键词限制（广告 / 辱骂 / 威胁 / 诈骗）直接拒绝；含 BLACKPINK 相关关键词（或自定义人工审核词）与 AI 拿不准的留在后台等人工审核；其余 AI 判定通过后自动发布。后台卡片显示 AI 判定与理由，新增「AI 审核待审核动态」按钮补跑历史条目；49 条历史待审核已处理（26 条通过发布、23 条留待人工）。
- **留言墙审核系统（V1.3 先审后发）**
  - 新留言先进入待审核，仅在留言者本机显示（卡片标注「待审核 · 仅自己可见」，可删除）；其他访客不可见（数据库 RLS 只读已发布）。
  - 机器审核：新 Edge Function `moderate-guestbook`（关键词黑名单 + Gemini 判断 approve / reject / review），正常留言自动公开、违规自动拒绝、拿不准的留给人工；可用 `GUESTBOOK_AUTO_APPROVE=false` 关闭自动通过。
  - 人工审核：后台 `admin-news.html` 新增「留言审核」页签——按状态筛选、查看 AI 判定与理由、通过 / 拒绝 / 归档 / 退回、填写审核备注、「AI 重新审核待审核留言」。
  - 留言者本机自动查询审核状态：通过后自动转为公开卡片并提示，被拒绝显示「未通过审核 · 仅自己可见」。
  - 历史留言全部保留并保持公开。
- **关于区徽章彩蛋**：右下角「JISOO · 1995 · FOREVER IN BLOOM」徽章连点 5 次 → 播放一次 Jisoo 笑声 + 散落花瓣（仅声音，无音频控制条 / 无横幅）。
- **xiuqi 署名彩蛋**：引文署名「—— xiuqi ✿」连点 5 次 → 播放一次「Jisoo：我爱你」+ 散落花瓣（同上，仅声音）；点击范围收紧到署名本身。
- **彩蛋收集编号**：四个彩蛋（标题 FLOWER / 生日印章 / 徽章笑声 / xiuqi 我爱你）改为按**首次发现顺序**动态编号（先触发即 1/4、2/4…），记录保存在本机，刷新保留。
- **画报按更新时间排序**：越晚更新越靠上（如 12.26 的 33 张排在 12.25 之前）；同一时间戳（同一条微博 / 同一天）每次打开随机打散，同次浏览内保持稳定。
- **年表年份快速定位**：桌面左侧吸顶年份导航（2016–2027，含条数、滚动高亮、点击跳转）；窄屏为顶部横向滚动条；详细视图自动隐藏。
- **关于区两张小拍立得**：悬停放大；点击打开单张照片灯箱（无翻页按钮，点照片或空白关闭）。
- **首页 JISOO 手写体替换为真实签名图**（裁剪透明边距的 WebP）。
- 新增品牌化 **404 页面**、`robots.txt`、`sitemap.xml`；非首页主标题升级为 `h1`。
- 新增画报图集：
  - @ilovemyself_forJISOO 2026-12-26 17:08 帖子 15 张；
  - @金智秀_KimJisooEcho 2026-12-26 22:39「智秀 Ins 更新」18 张（按账号显示图源署名）。
- 留言墙 / 页脚文案中的 BLINK 统一改为 XIUQI。

### 优化
- **开场信**：去掉卡片旋转与动画位移/缩放（改为纯透明度淡入），文字清晰、不抖动；每次打开首页都会重新出现（不再长期隐藏），点「跳过」只隐藏本次会话。
- **首屏小画框**：尺寸放大（116→146px，移动端同步）；鼠标悬停放大 1.4 倍；两张小画框每 3–5 分钟自动轮播（12 张图池，大画框不变）；点击打开当前照片（单张灯箱，无翻页，点照片 / 空白关闭）。
- **灯箱**：画报多图灯箱点击空白 / 图注 / 四周暗色区域均可关闭，点图片与保存按钮不误关；单张模式再点照片即关闭。
- **年表悬浮窗**：触发范围收紧到年份 / 日期 / 标题 / 正文实际文字行附近，空白区域不再误触发。
- **年表悬浮窗（手机端）**：新增右上角关闭按钮；悬浮窗打开时上下滑动页面（或在不可滚动的悬浮窗上滑动）自动关闭，悬浮窗内部仍可正常滚动；触屏只在文字附近轻点才打开，点条目空白或滑动后不误触。
- **JISOO 标题彩蛋点击范围**：收紧到文字字形本身（外扩 6px），右侧 / 上下空白不再计数。
- **彩蛋音频互斥**：徽章笑声与 xiuqi「我爱你」不会叠音。
- **画报数据**：图集条目写入精确时间戳；批量脚本加版本参数避免旧缓存。

### 修复
- 首页两张小画框图片被 `height` 属性拉长变形（补 `height: auto`）。
- 首屏签名 / 小照片等点击区域过大问题。
- 清理无用 CSS（约 160 行旧版卡片 / 状态栏 / 动画样式）与 3 个未使用 JS 函数、6 个未使用 CSS 变量。

---

## 2026-12-26 · V1.2.2 与 V1.2.1 稳定性升级

### 新增
- **微博信息源**：接入大粉 @金智秀_KimJisooEcho（`weibo_ajax` 适配器，每 30 分钟；分类「社交媒体」、核验级别「待核实」、仍需人工审核；依赖 `WEIBO_COOKIE`；首次采集 20 条全部 AI 翻译）。
- **YouTube Data API v3 适配器**：配置 `YOUTUBE_API_KEY` 后优先走官方 Data API，RSS 仅作降级；指数退避重试、频道 RSS 失败自动切换上传列表 RSS、失败次数 / 最近成功时间统计。
- **AI 补译**：Edge Function 支持 `mode=translate` 批量补译「待审核且未翻译」条目；后台新增「AI 补译待审核」按钮。
- **首页最新动态接入实时动态**：展示最新 6 条（审核通过的新动态 + 历史归档去重）；全站搜索纳入新动态；年表「详细」使用统一动态模型。
- **后台「运行状态」页**：采集通道（Cron → Edge Function）、最近检查 / 定时采集 / 内容发布 / 人工审核时间、自动发布开关、各状态数量、来源失败统计、最近 10 条采集日志、AI 翻译统计。
- **前端实时更新**：动态页每 4 分钟轻量检查更新、切回页面自动检查、手动刷新按钮、有新动态显示轻量提示；只重绘动态区，保留筛选与滚动位置；刷新失败保留现有内容并继续回退。
- **静态回退快照**：`tools/collect-news.mjs` + GitHub Actions 每 30 分钟更新 `assets/data/news-live.json`；前端按「云端数据库 → 静态快照 → data.js」三级回退。
- **阿里云镜像站**：Nginx 托管静态站点（80 / 8080），每 5 分钟从 GitHub Pages 同步动态快照；屏蔽 `.git`、`supabase/` 等非公开目录；品牌化 404。
- **封面失败回退**：外链封面（YouTube 缩略图等）加载失败自动换成纸色标签条；数据库模式下来源名显示为展示名而非原始 ID。

### 优化
- **时间口径统一**：「最近更新」= 已发布内容最大 `published_at`；`fetched_at / reviewed_at / updated_at / last_checked_at` 仅在后台显示。
- **公开页精简**：动态页只保留最近更新时间、动态总数、分类 / 来源 / 时间筛选、关键词搜索、刷新；技术说明、来源状态、错误信息、日志全部移到后台。
- **后台登录页精简**：只保留 Logo、标题、仅限授权管理员访问、邮箱、密码、登录、返回网站。
- **布局稳定性（CLS）**：动态页加载骨架、首屏就绪前隐藏翻页条 / 说明、图片补宽高与比例约束；实测 CLS：动态页 0.38→0.007、画报 0.32→0.023、年表 0.19→0。
- **无封面动态卡片**：从大块酒红占位改为 72px 纸色标签条。
- 首页近期焦点：删除全部「添加至日历」按钮及 ICS 代码；右侧两张小卡片倒计时改为与主卡片相同的四格数字时钟。
- 倒计时口径统一（D-N / 还有 N 天 / 倒计时数字）；节日标签跨 KST 零点自动切换。
- 开场信点「伴随音乐进入 / 安静进入」才播放音乐，默认静音；BGM 迷你控制器全站化、闲置自动收起。

### 修复
- 开场信刷新闪现问题（旧「已看过」标记逻辑已移除）。
- 外链封面破图、来源名显示原始 ID、emoji 标题截断导致入库失败（`clip()` 改为按码点截断）。
- 动态页 / 画报 / 年表首屏布局跳动。

---

## 2026-12-25 ~ 12-26 · V1.2 智能动态采集与更新系统

### 新增
- **独立动态页 `news.html`**：全部 / 官方公告 / 社交媒体 / 音乐 / 影视 / 时尚 / 舞台 / 综艺 / 荣誉 / 公开行程 分类，按来源 / 时间 / 关键词筛选，卡片展示真实来源、核验级别、北京时间 + 韩国时间、原文链接、分享按钮。
- **Supabase 后端**：`news / news_sources / news_references / fetch_logs / news_reviews / schedule_events / news_admins` 7 张表；RLS 仅公开已发布内容；管理 RPC（列表 / 更新 / 日志 / 来源 / 运行状态）。
- **Edge Function `collect-news`**：适配器化采集（YouTube ×2、BLISSOO 官网、Wikipedia、Google News 英 / 韩），去重合并多来源、AI 翻译摘要（Gemini）、默认待审核、手动触发。
- **定时采集**：Supabase `pg_cron` 每 5 分钟 tick + `pg_net` 调用函数，按各来源 15 / 30 / 45 / 1440 分钟间隔检查。
- **审核后台 `admin-news.html`**：Supabase Auth 邮箱密码登录（`news_admins` 白名单）、待审核 / 已发布 / 已拒绝 / 已归档 / 全部、编辑标题摘要分类、通过 / 拒绝 / 归档 / 退回 / 置顶、采集日志、来源状态、手动采集。
- **首页最新动态模块**与导航「动态」入口。

---

## 2026-12-24 ~ 12-25 · 站点上线（V1.0 / V1.1）

### 核心页面
- 多页静态站：首页 / 动态 / 荣誉 / 时尚 / 音乐 / 影视 / 画报 / 年表 / 留言，软导航切换不中断音乐。
- 首页：首屏人物主视觉（响应式人物优先）、近期焦点（1 主 2 次：专辑发行 / 生日 / PARTY 倒计时）、最新动态、跑马灯、关于智秀、页脚。
- 音乐：专辑详情弹窗、曲目试听、悬浮播放器 + Web Audio 实时频谱。
- 影视 / 获奖 / 时尚：作品卡片、详情弹窗、勋章与获奖记录、品牌大使与时尚足迹。
- 画报：沉浸式瀑布流（2721+ 张，微博 @ilovemyself_forJISOO + Instagram @sooyaaa__），分类 / 年份筛选、灯箱（手势滑动、保存原图、预加载、键盘操作）。
- 年表：精简（65 条）/ 详细（带图动态档案）双视图，悬停详情悬浮框。
- 留言墙：匿名云端共享（Supabase），点赞 / 删除绑定匿名令牌，限流防刷；未配置时本地演示模式。

### 体验与彩蛋
- 开场信「Dear xiuqi」（伴随音乐 / 安静进入 / 跳过，页脚可重读）。
- 全站搜索（`/` 或 `Ctrl+K`）：覆盖 12 类内容，支持别名 / 韩文 / 译名、分组计数、热门与历史、直达深链并高亮。
- 背景音乐（FLOWER 伴奏）全站迷你控制器：默认静音、音量、关闭后缩成小花、闲置 5 秒收起。
- 彩蛋：连点标题 5 次 FLOWER 花瓣雨；连点生日印章 5 次 HAPPY JISOO DAY 纸屑；输入 `flower` / `0103` 同样触发。
- 全站触底回弹（桌面 + 手机）、粉色小花光标、移动端导航自动收起、触屏无蓝色高亮框。
- 页脚只在首页显示；其余页面底部为「上一栏 / 下一栏」翻页条。

---

## 当前部署与待办

- **采集链路**：Supabase（Tokyo）`pg_cron` → Edge Function `collect-news`（v14）→ 待审核 → 后台人工审核；静态回退由 GitHub Actions 每 30 分钟更新；微博来源需维护 `WEIBO_COOKIE`。
- **留言审核**：Edge Function `moderate-guestbook`（v1）+ 插入触发器 + 每 2 分钟兜底 cron。
- **主站（镜像）**：腾讯云香港轻量服务器，启用 HTTPS 和定时同步。
- **GitHub Pages**：`https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web/` 保留为同步源与备用访问。
- **杂志栏目数据**：`assets/js/magazine-data.js`（157 条 / 1273 图），原图 `assets/img/magazine/orig/`、封面缩略图 `assets/img/magazine/thumbs/`；更新需重新生成数据文件并分批推送大图。
- 阿里云大陆 ECS 已撤站（Nginx 停用、站点与 cron 删除，机器保留），可按需释放。

## z100 · 2026-12-30 · 图片和媒体加载（含 z97–z99）

- 首页主图、专辑与 MV 封面按连接状况和可见区域加载，减少首屏竞争，保留高清大图。
- 新点播时根据连接提示和本站传输速度选择音视频版本。播放中保留进度，轻量文件起播失败后尝试原文件。
- 新增 10 首 128 kbps 音频副本，原始音频不变。MV 两档由主站单独托管，GitHub Pages 镜像不包含视频。
- 通过本地手机视口、两档限速、页面构建和脚本检查。真机表现依网络及浏览器而异。
