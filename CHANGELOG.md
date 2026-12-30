# 更新日志 · CHANGELOG

**JISOO ARCHIVE · 金智秀作品档案**（https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web/）
非官方粉丝站 · 酒红与奶油白复古杂志风 · 纯静态多页站点

> 当前资源版本：`20261230z90`（2026-12-30，线上）· 开发中：`20261230z95`（时尚足迹起始年份改为 2015，已提交未发布；z91–z94 为未合并的杂志档案分支）
> 在线地址：https://jisooforever.click/ （腾讯云香港 · HTTPS）· https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web/ （GitHub Pages）

---

## 2026-12-30 · 时尚足迹起始年份改为 2015（z95）· 已提交未发布

> 状态：**已提交但未发布**（分支 `fix/fashion-miles-2015`，基于 `main` `cbf6935` z90；代码提交 `66cbe32`；线上仍为 z90）。仅更新 `fashion.html` 的「时尚足迹」列表与时间范围文案、SEO 描述年份范围；页面样式、品牌卡片、其他内容与全局组件均未改；未推送、未部署。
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
- `.tools/fashion-miles-qa.mjs`（Playwright，本地 `http://127.0.0.1:8792/fashion.html`）：桌面 1440 与手机 390 各 8 项，合计 **16 通过 / 0 失败**：12 条时尚足迹（2015–2026）逐字匹配；起始年份文案为 2015；2023–2026 原内容不变；不含 BLACKPINK 团体代言；仅保留 iKON 合作对象、已删去 Rosé 且未称个人独家代言；品牌卡 7 张未改动；SEO 描述为 2015–2026；页面无横向溢出、无 JS 报错。
- 截图：`output/fashion-qa2/desktop-miles-2015.png`、`mobile-miles-2015.png`（桌面双列 / 手机单列，样式未变）。仅模拟视口，未做真机 Safari。

### 已知问题 / 待确认
- 未发布：仅本地分支提交；确认后再合并发布。
- 2015 条目中「与 iKON 担任 SMART 学生服品牌模特」按用户提供的核实文案保留（已注明合作对象，不称个人独家代言）；如需同样删去合作对象请告知。
- 2023–2026 按原样保留（含 12 月 Dyson 护发品牌大使等），未改。

### 回滚
- `git revert 66cbe32` 后运行 `node tools/build-pages.js` 即可恢复 2018–2026 九条版本；旧文案在 git 历史与 z90 线上版本中均保留。

---

## 2026-12-30 · 时尚页其余品牌卡与时尚足迹按核实文案修正（z90）· 已部署且验证通过

> 状态：**已部署且验证通过**（2026-12-30 17:19–17:23 北京时间）。代码提交 `fe598da`，文档提交 `488cb2e`，发布记录提交见 `git log`。分支 `fix/fashion-brands-rest` 已合并进 `main` 并推送 GitHub；香港主站与 GitHub Pages 均已上线 z90。仅修改文字与资料来源说明，未调整布局、图片、样式、动画或任何代码逻辑。

### 任务目标（用户原始要求摘要）
继续修正 `fashion.html` 中其余五个品牌卡片（Dior、Cartier、Tommy Hilfiger、Dyson、Salomon）及「时尚足迹」，严格使用用户提供的核实文案，不自行扩写或添加未经证实的身份；保留上一轮 Alo Yoga 和 Self-Portrait 的修订；区分品牌合作、地区大使、品牌大使、全球品牌大使；页面资料来源改为品牌官方公告、BLISSOO 官方新闻与可靠时尚媒体，不以维基百科作为唯一来源；不调整布局、图片、效果或无关功能；按 `AGENTS.md` 更新交接档案及 `CHANGELOG.md`，完成后汇报，不自动推送或发布。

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
- `CHANGELOG.md`；`PROJECT_HANDOVER.md` 与本地交接笔记补记

### 测试
- 本地 `node serve.js 8790` + Playwright（`.tools/fashion-qa2.mjs`）→ **26 通过 / 0 失败**：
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
- **部署目标**：香港主站 `43.132.151.203` `/var/www/jisoo`（Nginx）；GitHub Pages（`Jisoo103-Rukasa/-Jisoo-Portfolio-Web` main）
- **主站发布结果**：成功。发布前备份 `/var/backups/jisoo-pre-z90-20261230-171914.tar.gz`（fashion.html 等 10 个页面、search-static.js）；上传 11 个文件解包，chown www-data，执行 `/usr/local/bin/jisoo-gzip-static.sh`。
- **线上验证**：
  - 主站：`fashion.html` 含「时装与美妆全球大使」2 处、「护发品牌大使」3 处、「首位获此身份的韩国艺人」、「参与 Alo Sunset 特别版运动鞋企划」、新 2024 足迹与资料来源说明；「维基百科」0 次；`index.html` 引用 `search-static.js?v=20261230z90`，搜索索引含新品牌/足迹文案（200，13789 字节）。
  - GitHub Pages：`fashion.html` 上述新文案均生效、「维基百科」0 次；`index.html` 为 `search-static.js?v=20261230z90`，搜索索引含新 Salomon 文案（推送后约 2 分钟构建完成）。
- **回滚方式**：主站 `sudo tar xzf /var/backups/jisoo-pre-z90-20261230-171914.tar.gz -C /var/www/jisoo && sudo chown -R www-data:www-data /var/www/jisoo && sudo /usr/local/bin/jisoo-gzip-static.sh`；GitHub/Pages `git revert` 发布提交后推送并等重建。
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
5. 在交接档案记录修订前后内容及官方来源；更新 `PROJECT_HANDOVER.md`、`CHANGELOG.md`，遵循 `AGENTS.md`；检查桌面端和移动端文字显示；不改其他品牌、代码逻辑或自动发布。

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
- 本地 `node serve.js 8790` + Playwright（`.tools/fashion-qa.mjs`）→ **20 通过 / 0 失败**：
  - 桌面 1440 与手机 390：Alo / Self-Portrait 的时间、身份标签、类别、详情逐字匹配；页面无残留「品牌代言人」；Self-Portrait 未被称作代言人/大使；时尚足迹 2024 文案正确；meta description / og:description 含「品牌大使与合作档案」且无「品牌大使版图」；品牌卡文字无溢出、页面无横向滚动、无 JS 报错。
- 截图检查桌面与手机端品牌卡与时尚足迹：文字换行正常、卡片无溢出、版式与样式未变。
- 仅模拟视口（系统 Chrome），未做真机 iPhone Safari 复测。

### 已知问题 / 待人工确认
- 线上 `fashion.html`、`assets/js/search-static.js?v=20261230z89` 已确认生效；未做真机 iPhone Safari 复测。
- 首页「关于」段落仍写「先后与 Tommy Hilfiger、Alo、Self-Portrait、Dyson、Salomon 等品牌合作」，属泛称合作、未称代言，本次按要求未改（如需统一口径可另行确认）。

### 发布记录（2026-12-30）
- **版本**：z89（资源 `assets/js/search-static.js?v=20261230z89`；`style.css`/`app.js` 未变仍为 z88/z86） · **发布日期**：2026-12-30 17:14–17:17（北京时间）
- **commit SHA**：`45ec565`（z89 文案与重建页）、`f9bb643`（CHANGELOG 预记录）、发布记录提交见 `git log`
- **部署目标**：香港主站 `43.132.151.203` `/var/www/jisoo`（Nginx）；GitHub Pages（`Jisoo103-Rukasa/-Jisoo-Portfolio-Web` main）
- **主站发布结果**：成功。发布前备份 `/var/backups/jisoo-pre-z89-20261230-171404.tar.gz`（fashion.html 等 10 个页面、search-static.js）；上传 11 个文件解包，chown www-data，执行 `/usr/local/bin/jisoo-gzip-static.sh`。
- **线上验证**：
  - 主站：`fashion.html` meta description 为「…JISOO 的品牌大使与合作档案，以及 2018–2026 时尚足迹。」；页面「品牌代言人」出现 0 次；含「与 Self-Portrait 开启品牌合作；成为 Alo Yoga、Tommy Hilfiger 全球品牌大使。」；`index.html` 引用 `search-static.js?v=20261230z89`，搜索索引已含新文案（200，13079 字节）。
  - GitHub Pages：`fashion.html` meta 描述、Self-Portrait 新详情与 2024 时尚足迹均为新版，「品牌代言人」0 次；`index.html` 为 `search-static.js?v=20261230z89`，搜索索引含新 Alo 文案（推送后约 2 分钟构建完成）。
- **回滚方式**：主站 `sudo tar xzf /var/backups/jisoo-pre-z89-20261230-171404.tar.gz -C /var/www/jisoo && sudo chown -R www-data:www-data /var/www/jisoo && sudo /usr/local/bin/jisoo-gzip-static.sh`；GitHub/Pages `git revert` 发布提交后推送并等重建。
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
- 本地 `node serve.js 8790` + Playwright（脚本 `.tools/countdown-qa.mjs`）→ **12 通过 / 0 失败**：桌面 1440 与手机 390 下三张卡均按 `data-event`（blur / birthday / party）绑定到正确图片、`background-size: cover`、三张图均返回 200、无 JS 报错。
- 截图检查 1440 / 1024 / 768 / 390 四个宽度：主体（blur 手写体与光晕、蛋糕、红幕与花束）在右侧可见，左侧文字、倒计时数字与按钮清晰；768px 下发现 CHU-GETHER 标题压到深色幕布，已加 `601–1100px` 遮罩修正后复测通过。
- 说明：为模拟视口测试（系统 Chrome），未做真机 iPhone Safari 复测。

### 已知问题 / 待人工确认
- 未做真机 iPhone Safari 复测；线上 `style.css?v=20261230z88` 与三张背景图已确认正常加载（服务器预压缩脚本不处理 webp，直接随文件上传）。
- 背景图位置/遮罩强度如想微调，只需改 `style.css` 末尾 V1.7 块里的 `background-position` 与渐变停靠点。

### 发布记录（2026-12-30）
- **版本**：z88（资源 `?v=20261230z88`） · **发布日期**：2026-12-30 17:02–17:07（北京时间）
- **commit SHA**：`ffffc4e`（z88 代码，rebase 后；原 `fc346d8`）、`682ee6a`（CHANGELOG 预记录）、发布记录提交见 `git log`
- **部署目标**：香港主站 `43.132.151.203` `/var/www/jisoo`（Nginx）；GitHub Pages（`Jisoo103-Rukasa/-Jisoo-Portfolio-Web` main）
- **主站发布结果**：成功。发布前备份 `/var/backups/jisoo-pre-z88-20261230-170222.tar.gz`（style.css、10 个根目录 HTML、admin-news.html、search-static.js）；按差异上传 16 个文件（含 `assets/img/countdown/` 3 张 webp）解包，chown www-data，执行 `/usr/local/bin/jisoo-gzip-static.sh`。
- **线上验证**：
  - 主站：`index.html` 与 `admin-news.html` 均为 `style.css?v=20261230z88`；style.css 含 3 处 countdown 背景引用，gzip 生效（Content-Encoding: gzip，50166 字节）；三张背景图 200（30060 / 73764 / 60532 字节，与本地一致）。
  - 主站真实浏览器（Playwright，桌面 1440）：`#nowGrid [data-event]` 三卡分别绑定 `countdown-blur.webp` / `countdown-jisoo-day.webp` / `countdown-chugether.webp`，无 JS 报错、无图片加载失败。
  - GitHub Pages：`index.html` 为 `style.css?v=20261230z88`；style.css 含 3 处背景引用；三张图 200 且字节一致（推送后约 2 分钟构建完成）。
- **回滚方式**：主站 `sudo tar xzf /var/backups/jisoo-pre-z88-20261230-170222.tar.gz -C /var/www/jisoo && sudo chown -R www-data:www-data /var/www/jisoo && sudo /usr/local/bin/jisoo-gzip-static.sh`，并删除 `/var/www/jisoo/assets/img/countdown/`；GitHub/Pages `git revert` 发布提交后推送并等 Pages 重建。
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
- 站点从阿里云大陆 ECS 迁出（未备案被 ICP 拦截），改用**腾讯云香港轻量服务器** `43.132.151.203`：Nginx + Let's Encrypt HTTPS（`jisooforever.click` / `www`，自动续期）+ HTTP 301 跳转；GitHub Pages 保留为同步源，服务器 cron 每 5 分钟同步动态快照。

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
- **主站（镜像）**：腾讯云香港轻量 `43.132.151.203`（Ubuntu 26.04 + Nginx 1.28 + Let's Encrypt HTTPS，证书 2027-03-27 到期自动续期），站点目录 `/var/www/jisoo`，80 → 443 统一跳转；`/etc/cron.d/jisoo-news-sync` 每 5 分钟从 GitHub Pages 同步 `assets/data/news-live.json`。
- **GitHub Pages**：`https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web/` 保留为同步源与备用访问。
- **杂志栏目数据**：`assets/js/magazine-data.js`（157 条 / 1273 图），原图 `assets/img/magazine/orig/`、封面缩略图 `assets/img/magazine/thumbs/`；更新需重新生成数据文件并分批推送大图。
- 阿里云大陆 ECS `39.97.51.38` 已撤站（Nginx 停用、站点与 cron 删除，机器保留），可按需释放。
