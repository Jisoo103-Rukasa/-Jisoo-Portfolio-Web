// ============================================================================
// JISOO ARCHIVE V2.0 · 动态质量核心规则（纯 JS / ESM，无运行时依赖）
// 同一份文件同时被：
//   · Supabase Edge Function  supabase/functions/collect-news/index.ts（Deno 直接 import）
//   · 静态采集脚本            tools/collect-news.mjs（Node import）
//   · 前端展示层              assets/js/news-core.js（由 tools/build-news-core.mjs 生成，挂在 window.JISOO_NEWS_CORE）
//   · 单元测试                tools/test-news-quality.mjs
// 共用，避免多套逻辑漂移。
//
// 内容：
//   1) 信息源分级 A/B/C/D 与发布判定 decidePublish()
//   2) 相关性判定 assessRelevance()：只收录以 JISOO 个人 / 个人作品 / 官方活动 / 品牌合作为核心的内容；
//      Google News 等搜索聚合不得仅凭 BLACKPINK 关键词判定相关；团体内容仅在明确含 JISOO 个人内容时保留；
//      饭圈应援 / 打投 / 营销推广 / 未经证实的传闻直接拒绝。
//   3) 事件签名：人物 + 事件类型 + 作品/活动实体 + 事件日期；sameEvent() 判断是否同一事件
//   4) 原文/证据判断 hasSubstantiveBody()、简体中文标题检查 isChineseTitle()
//   5) 关键词规则 ruleModeration()
//   6) 重要度 importanceScore() / isImportant()：首页「1 条重要 + 3 条最新」与重要官宣选取
//   7) 来源显示名 displaySourceOf()：前端只显示真实来源名，不暴露 wb_echo / google_news_ko 等内部 ID
//   8) 合并去重 mergeDuplicates()：同事件多来源合并为一条，其他链接作为参考来源保留
//   9) 公开快照字段清洗 toPublicItem() / toPublicSource() / buildPublicFeed()
// ============================================================================

export const TIERS = ['A', 'B', 'C', 'D'];
const TIER_RANK = { A: 0, B: 1, C: 2, D: 3 };

export function normalizeTier(t) {
  const v = String(t || '').trim().toUpperCase();
  return TIERS.includes(v) ? v : '';
}

/** 信息源分级：优先读显式 tier；旧数据没有 tier 时按 source_type 兜底 */
export const SOURCE_TIER_DEFAULTS = {
  yt_jisoo: 'A', blissoo_site: 'A', wb_official: 'A', x_blissoo: 'A', ig_sooyaaa: 'A',
  yt_blackpink: 'B',
  wikipedia_en: 'C',
  google_news_en: 'D', google_news_ko: 'D', wb_echo: 'D', wb_stardust: 'D', naver_news: 'D'
};
export function tierOfSource(src) {
  const explicit = normalizeTier(src && (src.tier || src.source_tier || src.sourceTier));
  if (explicit) return explicit;
  const st = String((src && (src.source_type || src.sourceType)) || '').toLowerCase();
  if (st === 'official') return 'A';
  if (st === 'brand') return 'B';
  if (st === 'media' || st === 'reference') return 'C';
  const sid = String((src && (src.source_id || src.sourceId || src.id)) || '');
  if (sid && SOURCE_TIER_DEFAULTS[sid]) return SOURCE_TIER_DEFAULTS[sid];
  return 'D';
}

/** 返回更“高”的一级（A > B > C > D）；用于合并时决定主记录 */
export function betterTier(a, b) {
  const ta = normalizeTier(a) || 'D';
  const tb = normalizeTier(b) || 'D';
  return TIER_RANK[ta] <= TIER_RANK[tb] ? ta : tb;
}
export function tierRank(t) {
  const k = normalizeTier(t);
  return k ? TIER_RANK[k] : 9;
}

export const escapeRegExp = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const clip = (s, n) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  const chars = Array.from(t);
  return chars.length > n ? `${chars.slice(0, Math.max(0, n - 1)).join('')}…` : t;
};
export const normKey = (s) => String(s || '').toLowerCase().normalize('NFKC').replace(/[\s\p{P}\p{S}]+/gu, '');
export const pad2 = (n) => String(n).padStart(2, '0');

// ---------------------------------------------------------------------------
// 0) 来源显示名（真实名称，不暴露内部 ID）
// ---------------------------------------------------------------------------
export const SOURCE_LABELS = {
  yt_jisoo: 'JISOO 官方 YouTube',
  yt_blackpink: 'BLACKPINK 官方 YouTube',
  blissoo_site: 'BLISSOO 官方网站',
  wikipedia_en: 'Wikipedia · Jisoo (EN)',
  google_news_en: 'Google News · JISOO (EN)',
  google_news_ko: 'Google News · 지수 (KO)',
  wb_echo: '微博 · @金智秀_KimJisooEcho',
  wb_official: '微博 · @sooyaaa_智秀（官方）',
  wb_stardust: '微博 · @KimJisoo金智秀_StarDust',
  x_blissoo: 'X · @officialBLISSOO',
  ig_sooyaaa: 'Instagram · @sooyaaa__',
  naver_news: 'Naver News · 지수',
  archive: '本站历史归档'
};

/** 来源 ID → 真实展示名（不返回内部代码；未知 ID 也给出中性名称） */
export function sourceLabelOf(id, srcMap) {
  const key = String(id || '');
  if (!key) return '未知来源';
  const s = srcMap && srcMap[key];
  if (s && s.name) return String(s.name);
  if (SOURCE_LABELS[key]) return SOURCE_LABELS[key];
  if (/^[a-z0-9_\-]+$/i.test(key)) return '公开来源';
  return key;
}

/**
 * 条目在前端展示的来源名：优先真实发布媒体 / 账号（publisher），其次来源配置名；
 * 聚合类（Google News 等）在 publisher 存在时显示「媒体名（Google News）」，否则显示来源名。
 */
export function displaySourceOf(item, srcMap) {
  const it = item || {};
  const sid = it.source_id || it.sourceId || '';
  const pub = String(it.publisher || '').trim();
  const base = sourceLabelOf(sid, srcMap);
  const isAgg = it.source_platform === 'news_rss' || /^google_news/i.test(sid) || it.source_platform === 'naver';
  if (pub && isAgg && !/^google\s*news$/i.test(pub) && pub !== base) return `${pub}（Google News）`;
  // 社交平台（微博 / X / Instagram 等）用配置的来源名（已含账号），不使用搬运时写入的 publisher 字段
  const isSocial = ['weibo', 'x', 'twitter', 'instagram', 'tiktok', 'youtube'].includes(String(it.source_platform || '').toLowerCase());
  if (pub && !isAgg && !isSocial && pub !== base) return pub;
  return base;
}

// ---------------------------------------------------------------------------
// 1) 关键词规则（广告 / 辱骂 / 威胁 / 诈骗 → 直接拒绝；BLACKPINK-only 等 → 转人工）
// ---------------------------------------------------------------------------
export const JISOO_MENTION_RE = /jisoo|지수|智秀|kim\s*jisoo/i;
// BLACKPINK 相关（团体名 + 成员名）：仅在「没有同时提到 JISOO」时才转人工审核
export const HOLD_BP_RE = new RegExp([
  'black\\s*pink', 'blackpink', '블랙핑크', '블핑', '粉墨',
  '\\bjennie\\b', '\\blisa\\b', '\\bros[eé]\\b'
].join('|'), 'i');

const BLOCK_RULES = [
  // 注意：不要把 t.cn 短链、单独「代购」列入黑名单——微博粉丝站的正常图集/资讯帖也常带 t.cn 链接和「专辑代GO」
  [/(加|\+)\s*(微信|vx|v信|薇信|qq|telegram|tg)|微信\s*[:：]?\s*[a-z0-9_-]{5,}|vx\s*[:：]?\s*[a-z0-9_-]{5,}|刷单|兼职日结|免费领取|扫码领取|低价代充|刷粉|买粉|博彩|赌场|裸聊|约炮|色情视频|成人视频/i, '广告 / 引流信息'],
  [/(傻逼|操你妈|去死吧|贱人|婊子|fuck\s*you|bitch|asshole)/i, '辱骂 / 攻击性内容'],
  [/(杀你|弄死你|人肉搜索|开盒|曝光隐私|报复社会)/i, '威胁 / 隐私相关内容'],
  [/(中奖了|点击领取|免费送手机|加群领|私聊我领|低价充值)/i, '诈骗 / 诱导信息']
];

/** 关键词规则：返回 { action: 'reject' | 'hold' | null, reason } */
export function ruleModeration(text, opts = {}) {
  const hay = String(text || '');
  for (const [re, label] of BLOCK_RULES) {
    if (re.test(hay)) return { action: 'reject', reason: `关键词限制：${label}` };
  }
  for (const k of (opts.blockKeywords || [])) {
    if (k && hay.toLowerCase().includes(String(k).toLowerCase())) return { action: 'reject', reason: `关键词限制：${k}` };
  }
  const holdEnv = (opts.holdKeywords || []).filter(Boolean);
  if (holdEnv.length) {
    const re = new RegExp(holdEnv.map(escapeRegExp).join('|'), 'i');
    if (re.test(hay)) return { action: 'hold', reason: '命中人工审核关键词，转人工审核' };
  }
  if (HOLD_BP_RE.test(hay) && !JISOO_MENTION_RE.test(hay)) {
    return { action: 'hold', reason: '含 BLACKPINK 相关词且未提及 JISOO，转人工审核' };
  }
  return { action: null, reason: '' };
}

// ---------------------------------------------------------------------------
// 2) 文本 / 实体 / 日期 / 事件类型
// ---------------------------------------------------------------------------
const ZH_RE = /[\u4e00-\u9fff]/;
const HANGUL_RE = /[\uac00-\ud7af]/;
/** 标题是否为简体中文（至少含一个汉字，且不含韩文；纯英文 / 韩文标题视为未翻译） */
export function isChineseTitle(title) {
  const t = String(title || '');
  return ZH_RE.test(t) && !HANGUL_RE.test(t);
}

/** 是否只有标题没有正文：原文等于标题、或只是「来源 报道：标题」的壳 */
export function isTitleOnly(item) {
  const title = String(item.original_title || item.title || '').replace(/\s+/g, ' ').trim();
  const text = String(item.original_text || '').replace(/\s+/g, ' ').trim();
  if (!text) return true;
  if (text === title) return true;
  const stripped = text.replace(/^[^：:]{1,40}(报道|報導|report(?:s|ed)?)[：:]\s*/i, '').trim();
  return stripped === title;
}

/** 是否有足够原文/证据（不依赖标题相似度的“实质正文”） */
export function hasSubstantiveBody(item) {
  const title = String(item.original_title || item.title || '').replace(/\s+/g, ' ').trim();
  const text = String(item.original_text || '').replace(/\s+/g, ' ').trim();
  if (!text || isTitleOnly(item)) return false;
  const stripped = text.replace(/^[^：:]{1,40}(报道|報導|report(?:s|ed)?)[：:]\s*/i, '').trim();
  const rest = stripped.replace(title, '').replace(/https?:\/\/\S+/g, '').replace(/[·\-—|｜:：\s]+/g, '');
  return Array.from(rest).length >= 30;
}

// 作品 / 活动 / 品牌 / 杂志 / 人物：key 统一小写，按优先级排列（越具体越靠前，越适合当主实体）
const KNOWN_ENTITIES = [
  // 具体产品线 / 具体活动（先于泛品牌、泛活动，避免不同事件被合并）
  { key: 'dior addict', re: /dior\s*addict|\baddict\b|디올\s*어딕트|迪奥\s*魅惑/i, specific: true },
  { key: 'birthday', re: /生日贺卡|生日祝福|생일\s*(?:카드|축하)|happy\s*birthday|birthday\s*(?:card|project)|JISOO\s*DAY|HAPPY\s*JISOO\s*DAY|生日|birthday|생일/i, specific: true },
  { key: 'zuckerberg', re: /zuckerberg|저커버그|扎克伯格/i, specific: true },
  { key: 'met gala', re: /met\s*gala|메트\s*갈라/i, specific: true },
  { key: 'paris fashion week', re: /paris\s*fashion\s*week|파리\s*패션위크|巴黎时装周/i, specific: true },
  { key: 'npop', re: /\bnpop\b/i, specific: true },
  // 音乐作品
  { key: 'blur', re: /《\s*blur\s*》|「\s*blur\s*」|\bblur\b/i, specific: true },
  { key: 'click', re: /《\s*click\s*》|「\s*click\s*」|\bCLICK\b/, specific: true },
  { key: 'addicted', re: /《\s*addicted\s*》|「\s*addicted\s*」|\bADDICTED\b/i, specific: true },
  { key: 'flower', re: /《\s*flower\s*》|「\s*flower\s*」|\bFLOWER\b/, specific: true },
  { key: 'earthquake', re: /《\s*earthquake\s*》|「\s*earthquake\s*」|\bearthquake\b/i, specific: true },
  { key: 'amortage', re: /《\s*amortage\s*》|「\s*amortage\s*」|\bAMORTAGE\b/i, specific: true },
  { key: 'eyes closed', re: /《\s*eyes\s*closed\s*》|「\s*eyes\s*closed\s*」|\bEYES\s+CLOSED\b/i, specific: true },
  { key: 'hugs & kisses', re: /\bHUGS?\s*(?:&|AND|＆)\s*KISSES\b/i, specific: true },
  // 影视作品
  { key: 'monthly boyfriend', re: /订阅男友|月刊男友|\bMonthly\s*Boyfriend\b|\bBoyfriend\s+on\s+Demand\b/i, specific: true },
  { key: 'newtopia', re: /新乌托邦|\bNewtopia\b/i, specific: true },
  { key: 'snowdrop', re: /雪滴花|\bSnowdrop\b/i, specific: true },
  { key: 'omniscient reader', re: /全知读者视角|\bOmniscient\s+Reader\b/i, specific: true },
  // 活动 / 节目
  { key: 'gayo daejeon', re: /가요대전|GAYO\s*DAEJEON|歌谣大祝祭|歌谣大战/i, specific: true },
  { key: 'chu-gether', re: /CHU[-\s]?GETHER/i, specific: true },
  { key: 'lights love action', re: /LIGHTS,?\s*LOVE,?\s*ACTION/i, specific: true },
  // 品牌（泛实体：单个品牌命中不足以免日期合并不同活动）
  { key: 'dior', re: /\bdior\b|디올|迪奥/i },
  { key: 'cartier', re: /\bcartier\b|까르띠에|卡地亚/i },
  { key: 'tommy hilfiger', re: /tommy\s*hilfiger/i },
  { key: 'alo yoga', re: /\balo\s*yoga\b|\balo\b/i },
  { key: 'self-portrait', re: /self[-\s]?portrait/i },
  { key: 'dyson', re: /\bdyson\b/i },
  { key: 'salomon', re: /\bsalomon\b/i },
  { key: 'coach', re: /\bcoach\b/i },
  { key: 'burberry', re: /\bburberry\b/i },
  { key: 'chanel', re: /\bchanel\b|샤넬|香奈儿/i },
  // 杂志（泛实体）
  { key: 'vogue', re: /\bvogue\b|보그/i },
  { key: 'elle', re: /\belle\b|엘르/i },
  { key: 'bazaar', re: /bazaar|바자|芭莎/i },
  { key: 'w korea', re: /\bw\s*korea\b|더블유/i },
  { key: 'gq', re: /\bgq\b/i },
  { key: 'dazed', re: /\bdazed\b/i },
  { key: 'marie claire', re: /marie\s*claire|마리\s*클레르|嘉人/i },
  { key: "l'officiel", re: /l['’]officiel/i },
  { key: 'cosmopolitan', re: /cosmopolitan|코스모폴리탄/i },
  { key: 'allure', re: /allure|알루어/i },
  { key: 'esquire', re: /esquire|에스콰이어/i }
];
const SPECIFIC_KEYS = new Set(KNOWN_ENTITIES.filter((e) => e.specific).map((e) => e.key));
const BRAND_KEYS = new Set(['dior', 'dior addict', 'cartier', 'tommy hilfiger', 'alo yoga', 'self-portrait', 'dyson', 'salomon', 'coach', 'burberry', 'chanel']);

const QUOTE_RE = /《([^》]{1,24})》|「([^」]{1,24})」|『([^』]{1,24})』|“([^”]{1,24})”|"([^"]{1,24})"/g;
const STOP_ENTITY = /^(jisoo|지수|金智秀|智秀|blackpink|블랙핑크|black pink|blissoo|官方|公告|新闻|视频|更新|photo|photos|video|news)$/i;

export function extractEntities(text) {
  const s = String(text || '');
  const out = [];
  const add = (k) => { const v = String(k || '').trim().toLowerCase(); if (v && !STOP_ENTITY.test(v) && !out.includes(v)) out.push(v); };
  for (const ent of KNOWN_ENTITIES) if (ent.re.test(s)) add(ent.key);
  // 书名号 / 引号里的专名（如《新专名》），过滤已命中的与泛词
  let m;
  QUOTE_RE.lastIndex = 0;
  while ((m = QUOTE_RE.exec(s))) {
    const tok = (m[1] || m[2] || m[3] || m[4] || m[5] || '').trim();
    if (tok.length >= 2 && tok.length <= 24 && !STOP_ENTITY.test(tok) && !out.some((k) => k === tok.toLowerCase() || k.includes(tok.toLowerCase()) || tok.toLowerCase().includes(k))) {
      add(tok);
    }
  }
  return out;
}

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
/** 提取事件日期（YYYY-MM-DD 数组）。没有年份的月日按参考时间的年份补齐；支持 YYMMDD（如微博 261230）。 */
export function extractDates(text, refIso) {
  const s = String(text || '');
  const out = new Set();
  const ref = refIso ? new Date(refIso) : new Date();
  const refY = isNaN(ref.getTime()) ? new Date().getUTCFullYear() : ref.getUTCFullYear();
  const push = (y, mo, d) => {
    if (y >= 2015 && y <= 2035 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31) out.add(`${y}-${pad2(mo)}-${pad2(d)}`);
  };
  let m;
  const reFull = /(20\d{2})\s*(?:[-./]|年|년)\s*(\d{1,2})\s*(?:[-./]|月|월)\s*(\d{1,2})\s*(?:日|일)?/g;
  while ((m = reFull.exec(s))) push(+m[1], +m[2], +m[3]);
  const reDot = /(20\d{2})\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})\b/g;
  while ((m = reDot.exec(s))) push(+m[1], +m[2], +m[3]);
  // 微博常见 6 位日期：261230 / 20261230
  const reYy = /(?:^|[^\d])(2[0-9])(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?!\d)/g;
  while ((m = reYy.exec(s))) push(2000 + +m[1], +m[2], +m[3]);
  const reEn = /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(20\d{2})?\b/gi;
  while ((m = reEn.exec(s))) push(m[3] ? +m[3] : refY, MONTHS[m[1].slice(0, 3).toLowerCase()], +m[2]);
  const reEn2 = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?,?\s*(20\d{2})?\b/gi;
  while ((m = reEn2.exec(s))) push(m[3] ? +m[3] : refY, MONTHS[m[2].slice(0, 3).toLowerCase()], +m[1]);
  const reCj = /(\d{1,2})\s*(?:月|월)\s*(\d{1,2})\s*(?:日|일)/g;
  while ((m = reCj.exec(s))) push(refY, +m[1], +m[2]);
  return Array.from(out);
}

const TYPE_RULES = [
  ['release', /\b(releas(?:e|es|ed|ing)|drop(?:s|ped)?|out\s+now|pre-?order|presale|teaser|tracklist|title\s+track|music\s+video|comeback|debut|single|album|mini\s+album|ep)\b|发行|上线|预售|预告|主打曲|先行曲|新歌|正规专辑|迷你专辑|单曲|음원|발매|컴백|앨범/i],
  ['award', /\b(award|awards|wins?|winning|won|prize|daesang|nominat(?:ed|ion))\b|获奖|颁奖|大赏|提名|수상|대상/i],
  ['magazine', /\b(magazine|cover|editorial|photoshoot|pictorial)\b|杂志|封面|画报|内页|写真|화보|(?<!저)커버/i],
  ['brand', /\b(ambassador|brand\s+ambassador|brand|campaign|advert\w*|endorse\w*|collab\w*|collection|pop-?up|launch)\b|代言|大使|品牌|广告|联名|快闪|系列/i],
  ['schedule', /\b(fan\s*meeting|concert|tour|showcase|event|party|fan\s*sign|meet\s*&\s*greet|meet\s+and\s+greet)\b|见面会|演唱会|巡演|活动|签售|见面|生日会/i],
  ['stage', /\b(stage|performance|performs?|fancam|music\s+show|inkigayo|m\s*countdown|music\s+bank|music\s+core|red\s+carpet|mc|host|hosting|festival|gayo)\b|舞台|直拍|歌谣|大祝祭|红毯|主持|人气歌谣|音中/i],
  ['drama', /\b(drama|film|movie|series|netflix|jtbc|tvn|acting|actor|actress|episode|air(?:s|ed)?)\b|剧|电影|开播|上映|收视|演技|出演|드라마|영화/i],
  ['official', /\b(notice|announcement|announce[sd]?|statement|official\s+notice|lineup|schedule)\b|公告|通知|声明|官宣|日程/i],
  ['social', /\b(instagram|insta|ins\s+story|weibo|twitter|tiktok|youtube|posted|update|photo|photos|pictures?|selfie|year-end)\b|更新|超话|自拍|晒照|vlog|유튜브|사진|合照|合影|晒出|照片/i],
  ['rumor', /\b(rumou?r|dating|dating\s+rumou?rs?|controversy|scandal|alleged)\b|绯闻|恋情|争议|质疑|爆料|传闻/i]
];
const BRAND_RE = /\b(dior|cartier|tommy\s*hilfiger|alo\s*yoga|self[-\s]?portrait|dyson|salomon|coach|burberry|chanel)\b|diorbeauty|dior\s*beauty|dior\s*addict|迪奥|卡地亚|디올|까르띠에|샤넬/i;

export function detectType(text) {
  const t = String(text || '');
  // 品牌 / 产品线优先（Dior Addict 等品牌活动即使带 photo / update 字样也归入 brand，保证同事件类型一致）
  if (BRAND_RE.test(t) && !/\b(award|wins?|album|single|drama|film|tour|concert)\b|获奖|专辑|单曲|剧|电影|巡演|演唱会/i.test(t)) return 'brand';
  for (const [type, re] of TYPE_RULES) if (re.test(t)) return type;
  return 'other';
}

// ---------------------------------------------------------------------------
// 2b) 相关性判定（是否以 JISOO 个人为核心）
// ---------------------------------------------------------------------------
const KO_JISOO_BAD_PREFIX = ['주가', '물가', '소비', '행복', '지능', '경제', '수출', '브랜', '종합', '코스', '주식', '기업', '체감', '난이', '학업', '성적'];
/** 统计文本中 JISOO 的提及（英文 JISOO / 中文 智秀 / 韩文 지수；排除「주가지수」等非人名用法） */
export function countJisooMentions(text) {
  const s = String(text || '');
  let n = 0;
  const en = s.match(/\bjisoo\b|sooyaaa/gi);
  if (en) n += en.length;
  const zh = s.match(/金智秀|智秀/g);
  if (zh) n += zh.length;
  let idx = 0;
  while ((idx = s.indexOf('지수', idx)) !== -1) {
    const before = s.slice(Math.max(0, idx - 2), idx);
    const after = s.slice(idx + 2, idx + 3);
    const badBefore = KO_JISOO_BAD_PREFIX.some((w) => before.endsWith(w));
    const badAfter = after === '율' || after === '수';
    if (!badBefore && !badAfter) n += 1;
    idx += 2;
  }
  return n;
}

const OTHER_MEMBER_RE = /\b(jennie|lisa|ros[eé]|jennie\s*kim)\b|제니|리사|로제|지수\s*외|其他成员/gi;
const GROUP_RE = /black\s*pink|blackpink|블랙핑크|블핑|粉墨/i;
// 饭圈应援 / 打投 / 营销推广（非官方来源命中即拒绝）
const FAN_NOISE_RE = /应援|大屏|解锁任务|打投|投票|集资|抽奖|中奖|名单公布|代\s*go|代购|直邮|团购|拼车|招新|简章|特典|手幅|灯牌|应援物|饭拍|饭制|打榜|刷瓜|控评|空瓶|反黑|净化|词条|版头|打卡|咖啡厅|卡车|地铁广告|定金|补款|拼团|冲销量|切瓜|直邮|开团|折扣码|优惠码|优惠券|限时优惠|点击购买|购买链接|扫码购买|下单立减|(?:^|[\s（(])cr\./i;
// 未经证实的传闻 / 私生活爆料（任何来源命中即拒绝）
const RUMOR_RE = /绯闻|恋情|热恋|偷拍|爆料|传闻|谣言|疑似|丑闻|恋爱说|私生活|열애|열애설|루머|스캔들|의혹|사생|dating\s+rumou?rs?|rumou?rs?|scandal|alleged|controversy|leaked/i;

/**
 * 相关性判定：只收录以 JISOO 个人 / 个人作品 / 官方活动 / 品牌合作为核心的动态。
 * 规则：
 *   · 传闻 / 私生活爆料 → 拒绝（任何等级）
 *   · 饭圈应援 / 打投 / 营销推广 → 拒绝（非 A/B 官方来源）
 *   · 媒体 / 搜索聚合（C/D 级、news_rss / naver 等）必须在标题里点名 JISOO（标题即报道主体）；
 *     只有 BLACKPINK 关键词、标题主体是其他成员、或完全未提 JISOO → 拒绝
 *   · 官方来源（A/B）允许标题未点名但正文明确提到 JISOO
 *   · 团体内容（标题同时含 BLACKPINK 或其他成员）只有在标题明确含 JISOO 时才保留
 * 返回 { relevant, reason, titleHasJisoo, bodyHasJisoo, groupRelated, personal }
 */
export function assessRelevance(item, opts = {}) {
  const it = item || {};
  const title = [it.original_title, it.title_zh, it.title].filter(Boolean).join(' ');
  const body = [it.original_text, it.summary_zh, it.summary, it.description].filter(Boolean).join(' ');
  const all = `${title} ${body}`;
  const tier = normalizeTier(opts.tier) || '';
  const official = tier === 'A' || tier === 'B';
  const platform = String(opts.platform || it.source_platform || '').toLowerCase();
  const titleCount = countJisooMentions(title);
  const bodyCount = countJisooMentions(body);
  const titleHasJisoo = titleCount > 0;
  const bodyHasJisoo = bodyCount > 0;
  const groupRelated = GROUP_RE.test(all);
  const otherMemberInTitle = OTHER_MEMBER_RE.test(title);
  const otherMemberOnly = otherMemberInTitle && !titleHasJisoo;

  if (RUMOR_RE.test(title) || (RUMOR_RE.test(all) && !official)) {
    return { relevant: false, reason: '未经证实的传闻 / 私生活爆料，不进入公开动态流', titleHasJisoo, bodyHasJisoo, groupRelated, personal: false };
  }
  if (!official && FAN_NOISE_RE.test(all)) {
    return { relevant: false, reason: '饭圈应援 / 打投 / 营销推广内容，不进入公开动态流', titleHasJisoo, bodyHasJisoo, groupRelated, personal: false };
  }
  if (otherMemberOnly) {
    return { relevant: false, reason: '报道主体为其他成员，不进入公开动态流', titleHasJisoo, bodyHasJisoo, groupRelated, personal: false };
  }
  if (!titleHasJisoo && !bodyHasJisoo) {
    return { relevant: false, reason: '未提及 JISOO（仅命中 BLACKPINK 等团体关键词），判定为无关资讯', titleHasJisoo, bodyHasJisoo, groupRelated, personal: false };
  }
  const searchAgg = platform === 'news_rss' || platform === 'naver' || /^google_news/i.test(String(it.source_id || ''));
  // 搜索聚合 / 媒体：标题必须点名 JISOO（Google News 不得仅凭 BLACKPINK 关键词判定相关）
  if ((searchAgg || !official) && !titleHasJisoo) {
    return { relevant: false, reason: '标题主体不是 JISOO（正文偶有提及），判定为非 JISOO 核心资讯', titleHasJisoo, bodyHasJisoo, groupRelated, personal: false };
  }
  // 团体内容：明确含 JISOO 个人内容（标题点名）才保留
  if (groupRelated && !titleHasJisoo) {
    return { relevant: false, reason: '团体通稿且标题未明确提及 JISOO，不进入公开动态流', titleHasJisoo, bodyHasJisoo, groupRelated, personal: false };
  }
  return { relevant: true, reason: groupRelated ? '团体活动中含明确 JISOO 个人内容' : 'JISOO 个人核心内容', titleHasJisoo, bodyHasJisoo, groupRelated, personal: true };
}

/** 结构化事件签名：人物 + 事件类型 + 作品/活动实体 + 事件日期 */
export function analyzeItem(item) {
  const title = String(item.original_title || item.title || '');
  const body = String(item.original_text || item.summary || item.summary_zh || '');
  const text = `${title} ${body}`;
  const entities = extractEntities(text);
  const dates = extractDates(text, item.published_at || item.publishedAt || '');
  const type = detectType(text);
  const person = countJisooMentions(text) > 0 ? 'jisoo' : 'other';
  return { person, entities, dates, type, primary: entities[0] || '' };
}

export function eventKeyOf(item) {
  const s = item && item._sig ? item._sig : analyzeItem(item || {});
  return [s.person, s.type, s.primary || 'none', s.dates[0] || 'nodate'].join('|');
}

export function bigrams(s) {
  const t = String(s || '').toLowerCase().normalize('NFKC').replace(/#[^#\s]{1,30}#?/g, ' ').replace(/[\s\p{P}\p{S}]+/gu, '');
  const set = new Set();
  for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2));
  return set;
}
/** 标题字符二元组 Dice 系数（只作补充信号，不单独决定合并） */
export function titleSim(a, b) {
  const A = bigrams(a), B = bigrams(b);
  if (A.size < 3 || B.size < 3) return 0;
  let inter = 0;
  A.forEach((g) => { if (B.has(g)) inter += 1; });
  return (2 * inter) / (A.size + B.size);
}

export const EVENT_WINDOW_MS = 96 * 3600 * 1000;
/**
 * 判断两条内容是否为同一事件（同一人物 + 同一事件类型 + 共享事件日期 / 具体作品活动实体）。
 * · 标题相似度只在类型一致、实体不冲突时作为补充信号
 * · 只共享泛实体（如都只提到 Dior / VOGUE）时，需要标题高度相似且 24 小时内，避免不同活动误合并
 * · 双方都写了明确日期且完全不重叠 → 不是同一事件
 */
export function sameEvent(a, b) {
  const A = a._sig || analyzeItem(a);
  const B = b._sig || analyzeItem(b);
  if (A.person !== 'jisoo' || B.person !== 'jisoo') return false;
  const ta = Date.parse(a.published_at || a.publishedAt || a.publishedMs || '') || 0;
  const tb = Date.parse(b.published_at || b.publishedAt || b.publishedMs || '') || 0;
  if (ta && tb && Math.abs(ta - tb) > EVENT_WINDOW_MS) return false;
  // 同类型或至少一方为 other（避免把 brand 与 stage 等硬合并）
  if (A.type !== B.type && A.type !== 'other' && B.type !== 'other') return false;
  const sharedDates = A.dates.filter((d) => B.dates.includes(d));
  const sharedEnt = A.entities.filter((e) => B.entities.includes(e));
  if (A.dates.length && B.dates.length && !sharedDates.length) return false;
  const sharedSpecific = sharedEnt.filter((e) => SPECIFIC_KEYS.has(e));
  const sim = titleSim(a.original_title || a.title || '', b.original_title || b.title || '');
  if (sharedSpecific.length && (sharedDates.length || !ta || !tb || Math.abs(ta - tb) <= 72 * 3600 * 1000)) return true;
  if (sharedDates.length && A.primary && A.primary === B.primary) return true;
  if (sharedEnt.length >= 2) return true;
  if (sharedEnt.length === 1) {
    // 只有一个泛实体：需要标题明显相似且时间接近，避免「都提到 Dior」的不同活动被合并
    const generic = !sharedSpecific.length;
    if (generic && sim >= 0.5 && (!ta || !tb || Math.abs(ta - tb) <= 24 * 3600 * 1000)) return true;
  }
  // 实体冲突（各有不同作品/活动）时不看标题相似度
  if (A.entities.length && B.entities.length && !sharedEnt.length) return false;
  return sim >= 0.86;
}

// ---------------------------------------------------------------------------
// 3) 发布判定
// ---------------------------------------------------------------------------
/**
 * @param {object} ctx
 * @param {string} ctx.tier                A/B/C/D
 * @param {string} [ctx.sourceType]        official/media/reference/social/brand
 * @param {string|null} ctx.ruleAction     'reject' | 'hold' | null
 * @param {string} [ctx.ruleReason]
 * @param {{relevant:boolean,reason?:string}} [ctx.relevance]  assessRelevance() 的结果
 * @param {'approve'|'reject'|'review'|null} [ctx.aiVerdict]
 * @param {string} [ctx.aiReason]
 * @param {'ai'|'fallback'|'none'} [ctx.aiStatus]
 * @param {boolean} ctx.hasBody
 * @param {boolean} ctx.chineseTitle
 * @param {boolean} [ctx.isRepost]
 * @param {boolean} [ctx.autoPublishOfficial]  官方来源在 AI 未返回结论时是否可自动通过
 * @param {boolean} [ctx.legacyAuto]           AUTO_PUBLISH_OFFICIAL 旧开关
 * @returns {{status:'published'|'pending'|'rejected', verdict:'approve'|'reject'|'review', reason:string}}
 */
export function decidePublish(ctx) {
  const c = ctx || {};
  const ruleAction = c.ruleAction || null;
  if (ruleAction === 'reject') return { status: 'rejected', verdict: 'reject', reason: c.ruleReason || '关键词限制' };
  if (c.relevance && c.relevance.relevant === false) {
    return { status: 'rejected', verdict: 'reject', reason: c.relevance.reason || '非 JISOO 个人核心内容' };
  }
  if (ruleAction === 'hold') return { status: 'pending', verdict: 'review', reason: c.ruleReason || '命中人工审核关键词，转人工审核' };

  const tier = tierOfSource({ tier: c.tier, source_type: c.sourceType });
  const verdict = c.aiVerdict || 'review';
  const reason = String(c.aiReason || '');
  const aiNoConclusion = c.aiStatus === 'fallback' || c.aiStatus === 'none' || !c.aiStatus;

  if (tier === 'D') {
    if (verdict === 'reject') return { status: 'rejected', verdict: 'reject', reason: reason || 'AI 判定不适合发布' };
    return { status: 'pending', verdict, reason: `D 级来源（粉丝搬运 / 搜索聚合）默认待审核，不自动发布${reason ? '；' + reason : ''}` };
  }
  if (tier === 'C') {
    if (verdict === 'reject') return { status: 'rejected', verdict: 'reject', reason: reason || 'AI 判定不适合发布' };
    if (verdict !== 'approve') return { status: 'pending', verdict: 'review', reason: reason || 'AI 拿不准，转人工审核' };
    if (c.isRepost) return { status: 'pending', verdict: 'review', reason: '转载 / 搬运内容不自动发布' };
    if (!c.chineseTitle) return { status: 'pending', verdict: 'review', reason: '标题尚未转为简体中文' };
    if (!c.hasBody) return { status: 'pending', verdict: 'review', reason: '媒体来源缺少原文，证据不足，待人工核实' };
    return { status: 'published', verdict: 'approve', reason: reason || 'AI 审核通过（媒体来源，含原文）' };
  }
  // A / B：JISOO、BLISSOO 官方及合作方官方账号
  if (verdict === 'reject') {
    return { status: 'pending', verdict: 'review', reason: `官方来源转人工复核（AI 原判：${reason || 'reject'}）` };
  }
  if (c.legacyAuto) return { status: 'published', verdict: 'approve', reason: '官方来源自动发布' };
  if (verdict === 'approve') {
    if (!c.chineseTitle) return { status: 'pending', verdict: 'review', reason: '标题尚未转为简体中文' };
    return { status: 'published', verdict: 'approve', reason: reason || 'AI 审核通过' };
  }
  if (aiNoConclusion && c.autoPublishOfficial && c.chineseTitle && !c.isRepost) {
    return { status: 'published', verdict: 'approve', reason: '官方来源（AI 未返回结论时自动通过）' };
  }
  return { status: 'pending', verdict: 'review', reason: reason || 'AI 拿不准，转人工审核' };
}

// ---------------------------------------------------------------------------
// 4) 重要度：优先新专辑 / 正式官宣 / 新广告 / 新杂志 / 公开活动及重要个人动态
// ---------------------------------------------------------------------------
export function importanceScore(item) {
  const it = item || {};
  const text = [it.title_zh, it.title, it.original_title, it.summary_zh, it.summary, it.category, (it.tags || []).join(' ')].filter(Boolean).join(' ');
  let score = 0;
  if (it.is_featured) score += 60;
  const cat = String(it.category || '');
  if (cat === '官方公告') score += 26;
  if (/\b(album|studio album|mini album|single|comeback|pre-?order|presale|title\s+track|music\s+video|teaser|tracklist|debut)\b|新专辑|正规专辑|迷你专辑|首张|新歌|新单曲|发行|定档|预售|先行曲|主打曲|回归|음원|발매|컴백|앨범/i.test(text)) score += 30;
  if (/官宣|正式|公告|announce|official(?:ly)?|confirm(?:ed)?|공식/i.test(text)) score += 14;
  if (/\b(ambassador|campaign|advert\w*|endorsement|collab\w*|dior\s*addict|new\s+collection)\b|新广告|广告大片|代言|品牌大使|品牌合作|联名|全新.{0,8}系列|新品系列|合作系列/i.test(text)) score += 24;
  if (/\b(magazine|cover|editorial|photoshoot|pictorial)\b|杂志|封面|画报|内页|写真|화보|커버/i.test(text)) score += 16;
  if (/\b(fan\s*meeting|concert|tour|showcase|red\s*carpet|award|festival|gayo|event|party|birthday)\b|见面会|演唱会|巡演|公开活动|红毯|颁奖|大赏|歌谣|生日|生日贺卡|생일/i.test(text)) score += 14;
  if (it.verification_status === 'official' || it.verify === 'official') score += 8;
  if (it.cover_url || it.cover) score += 3;
  // 维基百科条目修订只作资料更新，不参与首页「重要动态」
  if (it.source_id === 'wikipedia_en' || /Wikipedia/i.test(String(it.title_zh || it.title || ''))) score -= 45;
  return score;
}

/** 是否算「重要动态」：置顶 / 官方公告 / 新专辑 / 正式官宣 / 新广告 / 新杂志 / 公开活动 */
export const IMPORTANT_THRESHOLD = 24;
export function isImportant(item) {
  return importanceScore(item) >= IMPORTANT_THRESHOLD;
}

/**
 * 首页最新动态选取（最多 4 条）：1 条重要 + 3 条最新；没有重要动态时按最新时间展示 4 条；
 * 同一事件不重复；不足 4 条按实际数量显示。
 * @param {Array} list 已去重合并、已发布的条目（带 importanceScore 可用字段）
 * @param {number} [max=4]
 */
export function pickHomeNews(list, max = 4) {
  const pool = (Array.isArray(list) ? list : []).filter(Boolean);
  if (!pool.length) return [];
  const byTime = pool.slice().sort((a, b) => (Date.parse(b.published_at || b.publishedAt || b.publishedMs || '') || 0) - (Date.parse(a.published_at || a.publishedAt || a.publishedMs || '') || 0));
  const used = new Set();
  const picked = [];
  const add = (it) => { if (it && !used.has(it)) { used.add(it); picked.push(it); } };
  // 1) 重要动态：置顶优先，其次重要度最高（同分取最新）
  const imp = byTime.filter((it) => isImportant(it)).sort((a, b) => (importanceScore(b) - importanceScore(a)) || ((Date.parse(b.published_at || b.publishedAt || b.publishedMs || '') || 0) - (Date.parse(a.published_at || a.publishedAt || a.publishedMs || '') || 0)));
  if (imp.length) add(imp[0]);
  // 2) 其余按最新时间补足
  for (const it of byTime) { if (picked.length >= max) break; add(it); }
  return picked.slice(0, max);
}

// ---------------------------------------------------------------------------
// 5) 合并去重（同事件多来源 → 一条主记录 + 其余作为参考来源保留）
// ---------------------------------------------------------------------------
/**
 * 合并一组条目（不修改原数组 / 原对象）。用于前端展示层合并 DB 重复行、静态快照归一化。
 * 主记录优先级：置顶 > 来源等级高 > 官方/已核实 > 中文标题 > 有摘要/封面 > 更早发布（首发）。
 * 返回 { list, merged: [{ primaryId, mergedIds, title }] }
 */
export function mergeDuplicates(items, srcMap) {
  const list = (Array.isArray(items) ? items : []).filter(Boolean);
  const parent = list.map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[rb] = ra; };
  const sigs = list.map((it) => analyzeItem(it));
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = { ...list[i], _sig: sigs[i] }, b = { ...list[j], _sig: sigs[j] };
      if (sameEvent(a, b)) union(i, j);
    }
  }
  const groups = new Map();
  list.forEach((it, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
  const verifyRank = (it) => {
    const v = it.verification_status || it.verify || '';
    return v === 'official' ? 0 : v === 'verified' ? 1 : v === 'reported' ? 2 : 3;
  };
  const rankOf = (it) => {
    const tier = tierOfSource({ tier: it.source_tier || it.sourceTier, source_id: it.source_id, sourceType: it.source_type });
    const zh = isChineseTitle(it.title_zh || it.title || it.original_title || '') ? 0 : 1;
    const hasSum = (it.summary_zh || it.summary || '').trim() ? 0 : 1;
    const hasCover = (it.cover_url || it.cover) ? 0 : 1;
    return [it.is_featured ? 0 : 1, tierRank(tier), verifyRank(it), zh, hasSum, hasCover];
  };
  const cmpRank = (a, b) => {
    const ra = rankOf(list[a]), rb = rankOf(list[b]);
    for (let k = 0; k < ra.length; k++) if (ra[k] !== rb[k]) return ra[k] - rb[k];
    return (Date.parse(list[a].published_at || '') || 0) - (Date.parse(list[b].published_at || '') || 0);
  };
  const out = [];
  const merged = [];
  for (const idxs of groups.values()) {
    const sorted = idxs.slice().sort(cmpRank);
    const primary = { ...list[sorted[0]] };
    const refs = [];
    const pushRef = (r) => { if (r && r.source_url && !refs.some((x) => x.source_url === r.source_url)) refs.push(r); };
    (Array.isArray(primary.references) ? primary.references : []).forEach(pushRef);
    (Array.isArray(primary.news_references) ? primary.news_references : []).forEach(pushRef);
    for (const k of sorted.slice(1)) {
      const o = list[k];
      pushRef({
        source_platform: o.source_platform || '', source_account: o.source_account || '',
        source_url: o.source_url || '', original_title: o.original_title || o.title_zh || '',
        published_at: o.published_at || '', source_id: o.source_id || '', publisher: o.publisher || null
      });
    }
    // 主记录自身的链接不作为参考来源
    const selfKeys = new Set([primary.source_url, ...(Array.isArray(primary.references) ? primary.references.map((r) => r && r.source_url) : [])].filter(Boolean));
    const refsOut = refs.filter((r) => r.source_url !== primary.source_url);
    // 合并后若主记录缺摘要而其他来源有中文摘要，可借用（只借用已有内容，不编造）
    if (!String(primary.summary_zh || primary.summary || '').trim()) {
      for (const k of sorted.slice(1)) {
        const s = String(list[k].summary_zh || list[k].summary || '').trim();
        if (s) { primary.summary_zh = s; break; }
      }
    }
    if (!primary.cover_url && !primary.cover) {
      for (const k of sorted.slice(1)) { const c = list[k].cover_url || list[k].cover; if (c) { primary.cover_url = c; break; } }
    }
    primary.references = refsOut;
    delete primary.news_references;
    primary.merged_count = sorted.length;
    primary.merged_ids = sorted.map((k) => String(list[k].id || ''));
    if (sorted.length > 1) merged.push({ primaryId: String(primary.id || ''), mergedIds: sorted.slice(1).map((k) => String(list[k].id || '')), title: primary.title_zh || primary.original_title || '' });
    out.push(primary);
  }
  return { list: out, merged };
}

// ---------------------------------------------------------------------------
// 6) 公开快照清洗：静态快照只保留已发布内容；待审核、采集日志只留在受限后台
// ---------------------------------------------------------------------------
export function toPublicItem(it, srcMap) {
  if (!it || it.publish_status !== 'published') return null;
  const refs = Array.isArray(it.references) ? it.references.filter((r) => r && r.source_url) : [];
  const item = {
    id: String(it.id || ''),
    source_id: it.source_id || '',
    source_platform: it.source_platform || '',
    source_account: it.source_account || '',
    publisher: it.publisher || null,
    source_name: displaySourceOf(it, srcMap),
    external_id: it.external_id || '',
    original_title: it.original_title || '',
    title_zh: it.title_zh || it.original_title || '',
    original_text: it.original_text || '',
    summary_zh: it.summary_zh || '',
    source_url: it.source_url || '',
    cover_url: it.cover_url || null,
    category: it.category || '公开行程',
    tags: Array.isArray(it.tags) ? it.tags : [],
    published_at: it.published_at || '',
    event_at: it.event_at || null,
    fetched_at: it.fetched_at || '',
    updated_at: it.updated_at || '',
    reviewed_at: it.reviewed_at || '',
    language: it.language || 'en',
    verification_status: it.verification_status || 'unverified',
    publish_status: 'published',
    is_featured: !!it.is_featured,
    is_repost: !!it.is_repost,
    source_tier: normalizeTier(it.source_tier) || 'D',
    translation_status: it.translation_status || 'fallback',
    importance: importanceScore(it),
    references: refs.map((r) => ({
      source_platform: r.source_platform || '', source_account: r.source_account || '',
      source_url: r.source_url, original_title: r.original_title || '', published_at: r.published_at || '',
      source_id: r.source_id || '', publisher: r.publisher || null
    }))
  };
  return item;
}

export function toPublicSource(s) {
  if (!s || !s.id) return null;
  return {
    id: s.id, name: s.name || sourceLabelOf(s.id), platform: s.platform || '', account: s.account || '',
    sourceType: s.sourceType || s.source_type || 'media',
    tier: tierOfSource(s),
    enabled: s.enabled !== false
  };
}

/** 由队列构造公开静态快照（仅已发布条目 + 公开来源元信息，不含日志 / 待审核） */
export function buildPublicFeed(queue, meta = {}) {
  const srcMap = {};
  (queue.sources || []).forEach((s) => { if (s && s.id) srcMap[s.id] = s; });
  const items = (queue.items || []).filter((it) => it && it.publish_status === 'published').map((it) => toPublicItem(it, srcMap)).filter(Boolean);
  items.sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || '')));
  const sources = (queue.sources || []).map(toPublicSource).filter(Boolean);
  const pubTimes = items.map((i) => i.published_at).filter(Boolean).sort();
  const revTimes = items.map((i) => i.reviewed_at).filter(Boolean).sort();
  const checked = (queue.sources || []).map((s) => s.lastCheckedAt).filter(Boolean).sort();
  return {
    version: '2.0',
    generatedAt: meta.generatedAt || new Date().toISOString(),
    lastCheckedAt: checked.length ? checked[checked.length - 1] : null,
    lastPublishedAt: pubTimes.length ? pubTimes[pubTimes.length - 1] : null,
    lastContentAt: pubTimes.length ? pubTimes[pubTimes.length - 1] : null,
    lastReviewedAt: revTimes.length ? revTimes[revTimes.length - 1] : (queue.lastReviewedAt || null),
    mode: 'static-feed',
    autoPublishOfficial: !!queue.autoPublishOfficial,
    sources,
    items
  };
}
