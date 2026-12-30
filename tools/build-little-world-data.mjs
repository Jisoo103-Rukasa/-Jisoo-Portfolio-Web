#!/usr/bin/env node
// ============================================================================
// 生成「智秀的小宇宙 / JISOO'S LITTLE WORLD」档案数据：assets/js/little-world-data.js
// 素材来源：用户提供的两个月熊 / 小灰尘档案包（只取 image-manifest.csv 中 display_role = gallery 的正式展示图）
//   · 月熊 DALGOM：C:/Users/VIP/Downloads/JISOO-DALGOM-月熊档案/DALGOM
//   · 小灰尘 SHUMON：C:/Users/VIP/Downloads/JISOO-SHUMON-小灰尘档案/SHUMON
// 图片由本地导入脚本复制到 assets/img/little-world/（原图字节不变 + WebP 缩略图），本脚本只生成数据并校验文件存在。
// 用法：node tools/build-little-world-data.mjs [--dalgom <dir>] [--shumon <dir>]
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (flag, def) => { const i = process.argv.indexOf(flag); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def; };
const DALGOM_DIR = arg('--dalgom', 'C:/Users/VIP/Downloads/JISOO-DALGOM-月熊档案/DALGOM');
const SHUMON_DIR = arg('--shumon', 'C:/Users/VIP/Downloads/JISOO-SHUMON-小灰尘档案/SHUMON');
const OUT = path.join(ROOT, 'assets', 'js', 'little-world-data.js');

function parseCsv(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift();
  return rows.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

const slugId = (entry, rel) => `${entry}-${rel.replace(/\.[^.]+$/, '').replace(/\//g, '-').replace(/\s+/g, '-')}`;
const dateKey = (s) => {
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?/.exec(String(s || ''));
  return m ? `${m[1]}${m[2] || '00'}${m[3] || '00'}` : '00000000';
};

function loadPack(entry, dir) {
  const rows = parseCsv(path.join(dir, 'image-manifest.csv'));
  const out = [];
  for (const r of rows) {
    if (r.display_role !== 'gallery') continue;
    const rel = r.relative_path;
    const id = slugId(entry, rel);
    const img = `assets/img/little-world/${entry}/${rel}`;
    const thumb = `assets/img/little-world/thumbs/${entry}/${id}.webp`;
    for (const p of [img, thumb]) {
      if (!fs.existsSync(path.join(ROOT, p))) throw new Error(`缺少图片文件（请先运行导入脚本）：${p}`);
    }
    out.push({
      id, rel, img, thumb, w: Number(r.width) || 0, h: Number(r.height) || 0,
      category: r.category, title: r.title_zh || '', date: r.date || '', dateNote: r.date_type || '',
      sourceType: r.source_type || '', credit: r.credit || '', sourcePage: r.source_page || '', rights: r.rights_status || ''
    });
  }
  return out;
}

const dalgomRows = loadPack('dalgom', DALGOM_DIR);
const shumonRows = loadPack('shumon', SHUMON_DIR);
const byRel = (rows, rel) => { const x = rows.find((r) => r.rel === rel); if (!x) throw new Error('manifest missing ' + rel); return x; };

// 同组内标题 + 日期相同的多张图，自动补序号，避免图集里出现无法区分的重复标题
function labelDuplicates(items) {
  const counts = {};
  items.forEach((it) => { if (it.sub) return; const k = `${it.title}|${it.date}`; counts[k] = (counts[k] || 0) + 1; });
  const seen = {};
  return items.map((it) => {
    if (it.sub) return it;
    const k = `${it.title}|${it.date}`;
    if (counts[k] > 1) { seen[k] = (seen[k] || 0) + 1; return { ...it, sub: `${String(seen[k]).padStart(2, '0')} / ${String(counts[k]).padStart(2, '0')}` }; }
    return it;
  });
}
const strip = ({ rel, category, ...rest }) => rest;

// ---------------- 月熊 DALGOM ----------------
const dSoloRep = byRel(dalgomRows, 'solo/DALGOM_001_2018-07-06-ig-story.jpg');
const dSolo = [
  dSoloRep,
  ...dalgomRows.filter((r) => r.category === '单照' && r !== dSoloRep).sort((a, b) => dateKey(a.date).localeCompare(dateKey(b.date)) || a.rel.localeCompare(b.rel))
];
const dWith = dalgomRows.filter((r) => r.category === '智秀合影').sort((a, b) => dateKey(b.date).localeCompare(dateKey(a.date)) || a.rel.localeCompare(b.rel));
const dDaily = dalgomRows.filter((r) => ['节目截图', '公开动态截图', '双犬公开动态拼图'].includes(r.category)).sort((a, b) => dateKey(b.date).localeCompare(dateKey(a.date)) || a.rel.localeCompare(b.rel));
if (dSolo.length + dWith.length + dDaily.length !== dalgomRows.length) throw new Error('DALGOM 分组未覆盖全部 gallery 图');

const dalgom = {
  id: 'dalgom',
  name: '月熊',
  en: 'DALGOM',
  kr: '달곰',
  badge: 'JISOO 的狗狗',
  tagline: '2015.05.15 · 马尔济斯犬',
  rep: {
    img: dSoloRep.img, thumb: `assets/img/little-world/thumbs/dalgom/${dSoloRep.id}-rep.webp`,
    credit: 'JISOO 公开 IG Story（2018-07-06，TheQoo 存档）', w: dSoloRep.w, h: dSoloRep.h
  },
  intro: '月熊（Dalgom，달곰；也被称为 Bandalgom，반달곰）是金智秀从练习生时期开始饲养的白色马尔济斯犬。2018 年，智秀带着当时 3 岁的月熊出现在 SBS 综艺《We Will Channel You》中，展示了月熊的日常和握手小绝技。月熊也是她不时在公开社交平台分享的生活伙伴。',
  facts: [
    ['英文名', 'DALGOM（달곰；亦称 Bandalgom / 반달곰）'],
    ['生日', '2015 年 5 月 15 日'],
    ['品种', '马尔济斯犬（Maltese）'],
    ['与智秀', '从练习生时期开始相伴']
  ],
  sections: [
    { title: '与智秀的故事', en: 'STORY', paragraphs: [
      '从 2015 年智秀练习生时期开始，月熊就陪在她身边；2018 年 12 月，智秀带着当时 3 岁的月熊登上 SBS 综艺《We Will Channel You》，公开介绍了月熊的日常和握手小绝技。',
      '2021 年，智秀在公开社交平台分享与月熊的日常；2023 年月熊生日时，她分享了 Dior 宠物包。月熊也是她不时在公开社交平台分享的生活伙伴。',
      '生日（2015 年 5 月 15 日）来自公开生日动态及媒体交叉佐证（原始 IG Story 已过期）。本站不对月熊的私生活、当前生活地点、病情等无可靠公开来源的细节作推测。'
    ] }
  ],
  groups: [
    { key: 'solo', label: '月熊独照', en: 'SOLO', desc: '月熊的单人照片与生日礼物记录（2022 年 Weverse 公开原照为推荐代表图）。', items: labelDuplicates(dSolo.map(strip)) },
    { key: 'with_jisoo', label: '与智秀的合照', en: 'WITH JISOO', desc: '智秀公开发布或媒体转刊的智秀与月熊合照；日期为来源刊发日期，不自动等于拍摄日期。', items: labelDuplicates(dWith.map(strip)) },
    { key: 'daily', label: '公开日常', en: 'DAILY', desc: '官方节目公开静态图、公开动态截图，以及公开动态中的双犬同框拼图（非月熊单照）。', items: labelDuplicates(dDaily.map(strip)) }
  ],
  notes: [
    '「公开日常」中的 2025-01-09 双犬图为公开动态拼图：白色为月熊、棕色为 Kuma（Jennie 的狗狗），已明确标注对象，不混入月熊独照。',
    '媒体回顾与转刊图片的日期为来源刊发日期，原始拍摄日期未确认的已在清单中注明，不写死拍摄时间。'
  ],
  sources: [
    ['SBS News 官方报道（2018-12-21）', 'https://news.sbs.co.kr/amp/news.amp?news_id=N1005067512'],
    ['SBS 官方节目片段（YouTube）', 'https://www.youtube.com/watch?v=dJVPuv263FE'],
    ['YG Life 2018 节目报道', 'https://yg-life.com/archives/120408?lang=en'],
    ['Cosmopolitan Korea（2023-02-28）', 'https://www.cosmopolitan.co.kr/article/75391'],
    ['Cosmopolitan Philippines（2019-05-16 生日报道）', 'https://www.cosmo.ph/entertainment/blackpink-dog-moms-birthday-greetings-a2520-20190516'],
    ['2021-05-15 IG Story 公开转载归档（二手存档）', 'https://www.reddit.com/r/BlackPink/comments/ncc294'],
    ['JISOO 2022-07-15 公开 Weverse 动态', 'https://weverse.io/blackpink/artist/0-101210972?hl=zh-cn'],
    ['2023 生日礼物报道（Insight）', 'https://web.insight.co.kr/news/438900'],
    ['2024 生日报道（Mirchi）', 'https://mirchi.in/stories/music/blackpinks-jisoos-pet-dog-dalgom-turns-9-check-out-how-she-celebrated-his-birthday/110165698'],
    ['Vogue HK 月熊介绍与照片回顾', 'https://www.voguehk.com/en/article/celebrity/korean-celebrity-dogs/']
  ]
};

// ---------------- 小灰尘 SHUMON ----------------
const sChar = ['official_character_png/SH-land-finalsh-P-001.png', 'official_character_png/SH-land-finalsh-P-002.png', 'official_character_png/SH-land-finalsh-P-003.png']
  .map((rel, i) => ({ ...byRel(shumonRows, rel), title: `官方透明 PNG · 角色表情 ${String(i + 1).padStart(2, '0')}`, alpha: true }));
const sWith = shumonRows.filter((r) => r.category === '智秀与SHUMON').map((r) => ({ ...r, title: r.title || '智秀与小灰尘' }));
const sMerchOrder = ['merch/SHUMON_018_2026-membership.jpg', 'merch/SHUMON_002_2025-03-amortage-baby.png', 'merch/SHUMON_004_2025-03-amortage-cushion.png', 'merch/SHUMON_007_2025-03-amortage-keychain.png'];
const sMerchSub = {
  'merch/SHUMON_018_2026-membership.jpg': '2026 官方会员礼盒',
  'merch/SHUMON_002_2025-03-amortage-baby.png': 'AMORTAGE · Baby 款',
  'merch/SHUMON_004_2025-03-amortage-cushion.png': 'AMORTAGE · 靠垫',
  'merch/SHUMON_007_2025-03-amortage-keychain.png': 'AMORTAGE · 挂件'
};
const sMerch = sMerchOrder.map((rel) => ({ ...byRel(shumonRows, rel), sub: sMerchSub[rel] }));
const sRegionalOrder = ['regional/sg-black.webp', 'regional/sg-pink.webp', 'regional/sg-combination.webp', 'regional/sg-pouch.webp'];
const sRegional = sRegionalOrder.map((rel) => byRel(shumonRows, rel));
const sCollabOrder = ['music_collab/SHUMON_011_2026-11-sun-showers.png', 'music_collab/SHUMON_012_2026-11-sun-showers.jpg', 'collab_products/hello-kitty-mirror.png', 'events/kaohsiung-announcement-more.jpg'];
const sCollabSub = {
  'music_collab/SHUMON_011_2026-11-sun-showers.png': 'Sun Showers 官方宣传物料 · 方图',
  'music_collab/SHUMON_012_2026-11-sun-showers.jpg': 'Sun Showers 官方宣传物料 · 横图 16:9',
  'collab_products/hello-kitty-mirror.png': 'Hello Kitty × JISOO 联名手镜（明确带 SHUMON）',
  'events/kaohsiung-announcement-more.jpg': '2025 高雄 OPEN 大气球游行活动预告海报'
};
const sCollab = sCollabOrder.map((rel) => ({ ...byRel(shumonRows, rel), sub: sCollabSub[rel] }));
const sUsed = sChar.length + sWith.length + sMerch.length + sRegional.length + sCollab.length;
if (sUsed !== shumonRows.length) throw new Error(`SHUMON 分组未覆盖全部 gallery 图：${sUsed}/${shumonRows.length}`);

const sRep = sChar[0];
const shumon = {
  id: 'shumon',
  name: '小灰尘',
  en: 'SHUMON',
  kr: '슈몬',
  badge: 'JISOO 原创角色',
  tagline: '智秀亲手创作的角色',
  rep: {
    img: sRep.img, thumb: `assets/img/little-world/thumbs/shumon/${sRep.id}-rep.webp`,
    credit: 'SHUMON 官方网站（shumontopia.com）公开透明 PNG', w: sRep.w, h: sRep.h, transparent: true
  },
  intro: 'SHUMON（슈몬，粉丝常称“小灰尘”）是金智秀原创的角色。智秀在中学时期受到灰尘团启发，亲手画出了这个小小的角色。多年后，它从纸上的随手涂画走进了她的音乐、周边和跨界合作，成为她创意表达的一部分。',
  facts: [
    ['英文名', 'SHUMON（슈몬）'],
    ['中文', '小灰尘（粉丝常用译名）'],
    ['创作者', '金智秀 JISOO'],
    ['起源', '中学时期的手绘灰尘团']
  ],
  sections: [
    { title: '创作背景与灵感', en: 'ORIGIN', paragraphs: [
      '智秀在中学时期受到灰尘团启发，亲手画出了这个小小的角色。2025 年 11 月，她在 Vogue 访谈中确认了中学时期的创作以及不同颜色的设定。',
      '多年后，它从纸上的随手涂画走进了她的音乐、周边和跨界合作：2025 年《AMORTAGE》周边推出 SHUMON 挂件、靠垫等商品；2026 年，SHUMON 出现在《Sun Showers》官方单曲视觉和与《愤怒的小鸟大电影 3》的音乐合作动画中。',
      '本站不虚构准确创作日期、角色生日、人物设定、人格和不同颜色的官方名称；也不将 TurtleRabbitKim、CLICK Bear 或 Hello Kitty 等其他 IP 自动归为 SHUMON。'
    ] }
  ],
  groups: [
    { key: 'character', label: '官方角色形象', en: 'CHARACTER', desc: '来自 SHUMON 官网的原始透明 PNG（三张不同表情）。官网尘团与 logo 属于装饰素材，不作为独立角色展示。', items: labelDuplicates(sChar.map(strip)) },
    { key: 'with_jisoo', label: '与智秀的合照', en: 'WITH JISOO', desc: '智秀公开发布的与小灰尘的合照。', items: labelDuplicates(sWith.map(strip)) },
    { key: 'merch', label: '官方周边', en: 'MERCH', desc: '《AMORTAGE》官方周边与 2026 官方会员礼盒的公开商品展示图；商品说明长图仅作参考，不在图集重复展示。', items: labelDuplicates(sMerch.map(strip)) },
    { key: 'regional', label: '地区快闪限定', en: 'POP-UP', desc: '2025 年 3 月新加坡 AMORTAGE 快闪公开的地区限定 SHUMON 与活动商品图（活动方 / 媒体公开报道）。', items: labelDuplicates(sRegional.map(strip)) },
    { key: 'collab', label: '联名与合作', en: 'COLLABS', desc: '《Sun Showers》官方宣传物料、Hello Kitty × JISOO 联名手镜（仅收录明确带 SHUMON 的官方商品图）与 2025 高雄 OPEN 活动预告海报。', items: labelDuplicates(sCollab.map(strip)) }
  ],
  notes: [
    '官网尘团透明 PNG（6 张）、品牌 logo、官网手机版同款图、favicon、商品说明长图、媒体拼图、个人生活衍生造型参考图仅作档案参考，未进入正式图集。',
    'Hello Kitty × JISOO 商品仅收录明确带 SHUMON 的联名手镜图片；不将 Hello Kitty 等其他 IP 归为 SHUMON。各来源对《Sun Showers》音源发行日期与视频公开日期表述不同，站内仅标注月份。'
  ],
  sources: [
    ['SHUMON 官方网站', 'https://shumontopia.com/'],
    ['SHUMON 官方 X', 'https://x.com/shumontopia'],
    ['SHUMON 官方 Instagram', 'https://www.instagram.com/shumontopia'],
    ['SHUMON 官方小红书', 'https://www.xiaohongshu.com/user/profile/68c19572000000001a00d785'],
    ['JISOO 2025-11-01 Vogue 访谈', 'https://www.vogue.com/article/in-the-bag-jisoo'],
    ['Vogue 2025-11-21 官方访谈视频（YouTube）', 'https://www.youtube.com/watch?v=Xj2vhUXAeps'],
    ['TopStarNews 2025-03-26 报道（JISOO 公开 IG 图）', 'https://www.topstarnews.net/news/articleView.html?idxno=15623137'],
    ['JISOO Store 2026 官方会员礼包', 'https://store.jisoo.app/products/kit'],
    ['Sun Showers 报道（Future of the Force）', 'https://thefutureoftheforce.com/2026/11/20/jisoo-releases-the-ecstatic-new-single-sun-showers-from-the-angry-birds-movie-3/'],
    ['TopStarNews 关于 SHUMON 与 OST 的报道', 'https://global.topstarnews.net/zh-cn/articleView.html?idxno=16271407'],
    ['新加坡 AMORTAGE 快闪报道（NUYOU）', 'https://www.nuyou.com.sg/lifestyle/jisoo-coming-to-singapore-amortage-pop-up'],
    ['香港快闪报道（The Standard）', 'https://www.thestandard.com.hk/news/article/231125/Blackpink-Jisoos-surprise-stop-at-Causeway-Bay-lights-up-fans'],
    ['2025 高雄 OPEN 活动官网', 'https://www.openopen.com.tw/event/25openyourdream/index.html'],
    ['2025 高雄 OPEN 报道（FTNN）', 'https://www.ftnn.com.tw/news/507356'],
    ['KREAM Hello Kitty × SHUMON 手镜', 'https://kream.co.kr/products/753597'],
    ['个人生活衍生造型报道（The Straits Times，非正式联名）', 'https://www.straitstimes.com/life/entertainment/k-pop-star-jisoo-uploads-instagram-story-of-singapore-made-macarons']
  ]
};

const data = {
  version: '1.0.0',
  generatedAt: new Date().toISOString(),
  title: '智秀的小宇宙',
  subtitle: "JISOO'S LITTLE WORLD",
  rightsNote: '素材来自公开网页与官方渠道，版权归原权利人所有；仅作非商业粉丝档案展示，网站再发布授权待核，确认具备展示权限后再发布。',
  entries: [dalgom, shumon]
};
const js = `/* 智秀的小宇宙 / JISOO'S LITTLE WORLD 档案数据（由 tools/build-little-world-data.mjs 生成，请勿手改）\n` +
  `   素材来源：DALGOM / SHUMON 档案包 image-manifest.csv 中 display_role = gallery 的正式展示图；\n` +
  `   decoration / reference 素材未进入图集。 */\nwindow.JISOO_LITTLE_WORLD = ` + JSON.stringify(data, null, 1) + ';\n';
fs.writeFileSync(OUT, js, 'utf8');
const count = (e) => e.groups.reduce((n, g) => n + g.items.length, 0);
console.log('[little-world] wrote', path.relative(ROOT, OUT), (js.length / 1024).toFixed(1) + 'KB');
console.log('[little-world] dalgom groups:', dalgom.groups.map((g) => `${g.label} ${g.items.length}`).join(' / '), 'total', count(dalgom));
console.log('[little-world] shumon groups:', shumon.groups.map((g) => `${g.label} ${g.items.length}`).join(' / '), 'total', count(shumon));
