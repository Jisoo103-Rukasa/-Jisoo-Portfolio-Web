#!/usr/bin/env node
// ============================================================================
// JISOO ARCHIVE · 杂志档案 z111 增量补丁（在 V2 规范数据层之上做「增 / 改 / 隐」）
// ----------------------------------------------------------------------------
// 输入：assets/js/magazine-archive-data.js（V2 生成结果，846 张 / 110 期）
// 输出：同文件覆盖写回（version 3.1.0-z111），并在 tools/magazine-patch-report.json（可用 --report 覆盖）记录实际变更
// 原则：不物理删除任何原图 / 原资产；隐藏的图片移入 issue.hiddenAssets（保留内部出处与原因）；
//       已有图优先、不重复复制；14 张交接封面按原路径 + SHA256 收录；1 张香港 ELLE 2027.01 仅作内部备查。
// 用法：node tools/patch-magazine-archive-z111.mjs [--out <file>] [--report <file>]
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = path.join(ROOT, 'assets', 'js', 'magazine-archive-data.js');
const arg = (f, d) => { const i = process.argv.indexOf(f); return i >= 0 ? process.argv[i + 1] : d; };
const SRC = arg('--src', DATA_FILE);
const OUT = arg('--out', DATA_FILE);
const REPORT = arg('--report', path.join(ROOT, 'tools', 'magazine-patch-report.json'));

// ---------- 读取现有数据 ----------
const srcText = fs.readFileSync(SRC, 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(srcText, sandbox);
const D = JSON.parse(JSON.stringify(sandbox.window.JISOO_MAGAZINE_ARCHIVE));

const APPENDIX_ROLES = ['print_scan', 'interview_scan', 'bts', 'in_mag_ad', 'sponsored_feature', 'brand_publication', 'retrospective'];
const ROLE_LABEL = { cover: '封面', cover_variant: '封面版本', editorial: '编辑内页', print_scan: '实体刊页扫描', interview_scan: '采访页扫描', bts: '拍摄花絮', in_mag_ad: '刊内广告', sponsored_feature: '刊内赞助专题', brand_publication: '品牌刊物', retrospective: '历史回顾' };
const sectionOf = (r) => (r === 'cover' || r === 'cover_variant') ? 'cover' : (r === 'editorial' ? 'editorial' : 'appendix');
const V = '2027-01-02-z111';
const RIGHTS = '使用权未核实；仅供研究/整理，不自动公开';

// ---------- 14 张推荐封面 + 1 张备查（交接 new-assets.csv，SHA256 已逐张核对） ----------
const HANDOFF = [
  ['M1401', '202701_elle-indonesia', 'ElleIndonesia_202701_official_post_mirror.jpg', 2720, 3504, '005c70bc3e8bfbb9df206cf95e6e0653a680c07adf3fa865ef7e63974917065c', 'https://www.instagram.com/p/DhE8YSLyHCh/', 'official_social_mirror', 'ELLE Indonesia 官方 Instagram 帖（公开镜像）', '官方社媒原帖（公开镜像可追溯官方账号；原帖未直读）', 'assets/img/magazine/v2/2027/202701_elle-indonesia/01_Covers/M1401.jpg'],
  ['M1402', '202504_vogue', 'VogueKorea_202504_cover_01.jpg', 2693, 3378, 'e7cf9d404f27502eeae92137855831206b0af1f7fb57bfc9aa283cef1db3934d', 'https://www.blissoo.co.kr/news/view/?lang=ko&name=jisoo-dior-vogue-apr2025', 'publisher', 'BLISSOO 官方新闻（刊方采访见 vogue.co.kr）', 'BLISSOO 官方独立单封', 'assets/img/magazine/v2/2025/202504_vogue/01_Covers/M1402.jpg'],
  ['M1403', '202504_vogue', 'VogueKorea_202504_cover_02.jpg', 2693, 3378, '58c4e5489b00a55ebc51df1134d1507aee3fc609a00f2a22bb07dcdd477138ea', 'https://www.blissoo.co.kr/news/view/?lang=ko&name=jisoo-dior-vogue-apr2025', 'publisher', 'BLISSOO 官方新闻（刊方采访见 vogue.co.kr）', 'BLISSOO 官方独立单封', 'assets/img/magazine/v2/2025/202504_vogue/01_Covers/M1403.jpg'],
  ['M1404', '202504_vogue', 'VogueKorea_202504_cover_03.jpg', 2693, 3378, '2f5988968864208aa1f854a70b6a471a724ba5e02809075a1f4dea0763302555', 'https://www.blissoo.co.kr/news/view/?lang=ko&name=jisoo-dior-vogue-apr2025', 'publisher', 'BLISSOO 官方新闻（刊方采访见 vogue.co.kr）', 'BLISSOO 官方独立单封', 'assets/img/magazine/v2/2025/202504_vogue/01_Covers/M1404.jpg'],
  ['M1405', '202504_vogue', 'VogueKorea_202504_cover_04.jpg', 2693, 3378, '04123bb72f9a57a2efb1c54e0f2b664cacf3313335775f5bcd3c7bc4d4430edc', 'https://www.blissoo.co.kr/news/view/?lang=ko&name=jisoo-dior-vogue-apr2025', 'publisher', 'BLISSOO 官方新闻（刊方采访见 vogue.co.kr）', 'BLISSOO 官方独立单封', 'assets/img/magazine/v2/2025/202504_vogue/01_Covers/M1405.jpg'],
  ['M1406', '202504_vogue', 'VogueKorea_202504_cover_05.jpg', 2693, 3378, '048b2df8bba4d0b80fba5a08a69d367a8e1fab1b53f1aab17a3c0a86e56e65f7', 'https://www.blissoo.co.kr/news/view/?lang=ko&name=jisoo-dior-vogue-apr2025', 'publisher', 'BLISSOO 官方新闻（刊方采访见 vogue.co.kr）', 'BLISSOO 官方独立单封', 'assets/img/magazine/v2/2025/202504_vogue/01_Covers/M1406.jpg'],
  ['M1407', '202504_vogue', 'VogueKorea_202504_cover_06.jpg', 2693, 3378, '8d8ddc123a4128c95698e745d822e330ba8ccb87a87a679737e5eaa77cb668c4', 'https://www.blissoo.co.kr/news/view/?lang=ko&name=jisoo-dior-vogue-apr2025', 'publisher', 'BLISSOO 官方新闻（刊方采访见 vogue.co.kr）', 'BLISSOO 官方独立单封', 'assets/img/magazine/v2/2025/202504_vogue/01_Covers/M1407.jpg'],
  ['M1408', '202504_vogue', 'VogueKorea_202504_cover_07.jpg', 2693, 3378, 'bf183a19cbf8e3e39079a08e56fc3b02f02f6025843144fbe4d5aab35cafa2dd', 'https://www.blissoo.co.kr/news/view/?lang=ko&name=jisoo-dior-vogue-apr2025', 'publisher', 'BLISSOO 官方新闻（刊方采访见 vogue.co.kr）', 'BLISSOO 官方独立单封', 'assets/img/magazine/v2/2025/202504_vogue/01_Covers/M1408.jpg'],
  ['M1409', '202302_gq', 'GQKorea_202302_cover_01.jpg', 1000, 1382, 'f4ee70a143159a2f67792218db3359718b71330935428d512f14d150552b0d45', 'https://www.gqkorea.co.kr/2023/01/18/%EC%A7%80%ED%81%90-2%EC%9B%94%ED%98%B8-%EB%B8%94%EB%9E%99%ED%95%91%ED%81%AC-%EC%A7%80%EC%88%98-%EC%BB%A4%EB%B2%84-%EB%B0%8F-%EB%AA%A9%EC%B0%A8-%EA%B3%B5%EA%B0%9Cgq-korea-2023-february-issue/', 'publisher', 'GQ Korea 官方（2023-01-18 正式刊期公开）', 'GQ Korea 官方刊期封面', 'assets/img/magazine/v2/2023/202302_gq/01_Covers/M1409.jpg'],
  ['M1410', '202302_gq', 'GQKorea_202302_cover_02.jpg', 1000, 1382, 'c90bd88f86cf0e7a2c44cb4bf84545441e725a947e72343ed204c68e6c81d62c', 'https://www.gqkorea.co.kr/2023/01/18/%EC%A7%80%ED%81%90-2%EC%9B%94%ED%98%B8-%EB%B8%94%EB%9E%99%ED%95%91%ED%81%AC-%EC%A7%80%EC%88%98-%EC%BB%A4%EB%B2%84-%EB%B0%8F-%EB%AA%A9%EC%B0%A8-%EA%B3%B5%EA%B0%9Cgq-korea-2023-february-issue/', 'publisher', 'GQ Korea 官方（2023-01-18 正式刊期公开）', 'GQ Korea 官方刊期封面', 'assets/img/magazine/v2/2023/202302_gq/01_Covers/M1410.jpg'],
  ['M1411', '202302_gq', 'GQKorea_202302_cover_03.jpg', 1000, 1382, '8495c7949c036130f758b593586c8da554f60a8da7733dc6f4af8d73045bad58', 'https://www.gqkorea.co.kr/2023/01/18/%EC%A7%80%ED%81%90-2%EC%9B%94%ED%98%B8-%EB%B8%94%EB%9E%99%ED%95%91%ED%81%AC-%EC%A7%80%EC%88%98-%EC%BB%A4%EB%B2%84-%EB%B0%8F-%EB%AA%A9%EC%B0%A8-%EA%B3%B5%EA%B0%9Cgq-korea-2023-february-issue/', 'publisher', 'GQ Korea 官方（2023-01-18 正式刊期公开）', 'GQ Korea 官方刊期封面', 'assets/img/magazine/v2/2023/202302_gq/01_Covers/M1411.jpg'],
  ['M1412', '202701_elle-japan', 'ELLE-JP-2027-01-print.jpg', 1240, 1648, '558b15350878be05a05c07e867935fb5a66f0faf64904ea9f1ae300ae725afa3', 'https://prtimes.jp/main/html/rd/p/000000945.000008128.html', 'publisher', 'PR TIMES · ELLE 出版方正式新闻稿', 'ELLE Japan 出版方正式新闻稿（印刷版封面）', 'assets/img/magazine/v2/2027/202701_elle-japan/01_Covers/M1412.jpg'],
  ['M1413', '202602_elle-hongkong', 'HK202602-C-full-thirdparty.webp', 900, 1125, '00fec442851a8c6849e4bffbd63b3659c6329aad5541ed051718a9365b4ba352', 'https://shop.cosmart.hk/elle-magazine-2026-02-main', 'third_party_repost', '第三方完整单封（对照出版社官方版次 C 确认）', '第三方转载单封；版次对照出版社官方商品页确认（C = 绿色裙郁金香）', 'assets/img/magazine/v2/2026/202602_elle-hongkong/01_Covers/M1413.webp'],
  ['M1414', '202602_elle-hongkong', 'HK202602-D-full-thirdparty.webp', 900, 1125, '7fbe8ece44bc9e11f30f7ee528185d2b1d2766b7ad631b40be391b10a80fae52', 'https://shop.cosmart.hk/elle-magazine-2026-02-main', 'third_party_repost', '第三方完整单封（对照出版社官方版次 D 确认）', '第三方转载单封；版次对照出版社官方商品页确认（D = 黑帽深蓝）', 'assets/img/magazine/v2/2026/202602_elle-hongkong/01_Covers/M1414.webp'],
];
const BACKUP = { id: 'M1415', issueId: '202701_elle-hongkong', file: 'ELLE-HK-2027-01-print.jpg', width: 1080, height: 1080, sha256: '1af8b0ef54553a9c3a2ae911c14a3dfa4c2f9a158dde09a07c0e04c0619a30ae', sourceUrl: 'https://shop.cosmart.hk/elle-magazine-2027-01-main', sourceImage: 'https://shop.cosmart.hk/media/catalog/product/e/l/elle_jan27_1.jpg', path: 'assets/img/magazine/v2-reference/2027/202701_elle-hongkong/M1415.jpg', note: '官方商品图：1080×1080 外框、真实封面约 663×864，仅作版次证据备查，不上前台、不计入高清增量；与 ELLE Japan 2027.01 同组拍摄' };

const makeAsset = ([id, issueId, file, w, h, sha, url, stype, slabel, credit, relPath]) => ({
  id, role: 'cover', roleLabel: '封面', roleReview: '', section: 'cover', path: relPath, thumb: `assets/img/magazine/v2-thumbs/${id}.webp`,
  width: w, height: h, sha256: sha, sourceUrl: url, sourceType: stype, sourceLabel: slabel, credit,
  origin: 'supplemental', originLabel: 'z111 交接补录（原路径 / SHA256 核对）', rightsStatus: RIGHTS, verificationStatus: 'needs_review'
});
const makeVariant = (id, label, format, url, credit, role = 'cover') => ({ id: `v-${id}`, label, format, imageId: id, role, sourceUrl: url, verificationStatus: 'needs_review', credit });

// ---------- 隐藏清单（明确团体 / 双人照片：只移入 hiddenAssets，不删除） ----------
const HIDE = {
  M0388: '团体封面（BLACKPINK 四人）', M0390: '团体照（四人）', M0391: '团体照（四人）', M0392: '团体照（多人）', M0393: '团体照（车内多人）', M0394: '团体照（四人）',
  M0211: '团体封面（BLACKPINK 四人）', M0207: '团体照（四人）', M0208: '团体照（四人）', // z111b：M0195 实为 JISOO 独坐个人封面（竖排 JISOO 字样），已恢复
  // z111b：M0014 实为 JISOO 红唇 VOGUE 水印个人特写，已恢复为编辑内页
  M0090: '双人照', M0091: '团体照（四人）', M0092: '团体照（四人）', M0093: '团体照（四人）', M0094: '团体照（四人黑白）',
  M0079: '双人封面', M0083: '双人封面', M0080: '双人照', M0081: '双人照', M0082: '双人照', M0084: '双人照', M0085: '双人照',
  M0076: '双人照',
  M0062: '团体照（四人）', M0063: '团体照（四人）', M0064: '团体照（四人）',
  M0058: '团体照（多人）', M0059: '团体照（四人）',
  M0053: '团体照（四人）',
  M0048: '团体封面（多人）',
  M0046: '团体照（四人）',
  M0043: '双人拼图',
  M0038: '团体照（四人）', M0039: '团体照（四人）', M0040: '团体照（四人）', M0041: '团体照（四人）',
  M0033: '团体照（四人）', M0034: '双人照',
  M0023: '团体封面（四人）', M0019: '团体照（四人）', M0020: '团体拼图', M0022: '团体照（四人）', M0024: '双人照', M0028: '团体照（四人）', M0029: '团体照（四人）', M0031: '双人照', M0032: '团体照（四人）',
  M0065: '团体封面（四人）',
  M0061: '团体照（多人）',
  M0004: '团体封面（四人）', M1296: '双人照（黑白）', M1297: '团体照（四人黑白）', M1298: '团体照（四人黑白）',
  M0001: '团体照（四人）', M0002: '团体照（四人）',
  // 待确认刊中核出的明确团体 / 双人图
  M0050: '团体照（四人）', M0051: '团体照（四人）',
  M0069: '双人照（BLACKPINK）', M0070: '双人照（BLACKPINK）',
  M1291: '团体封面（BLACKPINK）', M1292: '团体照（BLACKPINK）', M1293: '团体照（BLACKPINK）',
  M1306: '双人封面（K! WORLD）', M1307: '双人封面（K! WORLD）',
  M1303: '多人封面（K-SOCIETY）', M1305: '多人封面（K-SOCIETY）', M1304: '多人封面刊内页（K-SOCIETY）',
  M0008: '团体照（VOGUE 黑白）', M0009: '团体照（VOGUE 黑白）',
};

// 经核为真实个人独照：unknown → solo
const SOLO = ['202701_elle-japan', '202611_vogue-china', '202609_w', '202609_t-china-supplement', '202606_v-china', '202605_bazaar-hk-wave', '202604_le-magazine-40',
  '202604_bazaar-singapore-digital', '202604_bazaar-malaysia-digital', '202604_bazaar-china-digital', '202604_bazaar-australia', '202603_billboard-brazil', '202602_elle-vietnam',
  '202601_vogue-hk-digital', '202601_elle-taiwan-digital', '202601_citta-bella-malaysia', '202605_vmagazine', '202601-02_vogue-sg-digital', '202510_vogue-sg-digital',
  '202510_vogue-china-supplement', '202510_vogue-china-ad', '202509_vogue-hk-supplement', '202508_elle-malaysia', '202506_vogue-thailand', '202506_vogue-sg-digital',
  '202506_vogue-hk-digital', '202504_noblesse', '202504_bazaar-thailand-digital', '202504_bazaar-singapore-digital', '202205_bazaar-vietnam', '202205_bazaar-thailand-digital',
  '202205_bazaar-malaysia', '202205_bazaar-indonesia', '202112_vogue-korea-dior-beauty', '202006_elle-unknown', '2023_elle-hongkong-digital', '202601_elle-australia-digital',
  '201709_sheltter', 'review_vogue_history', 'review_bazaar-korea-special'];

// 混合刊隐藏后剩余全为个人独照 → 专题范围改为 solo
const MIXED_TO_SOLO = ['202212_vogue-korea', '202206_rolling-stone', '202010_elle', '202003_vogue_bp', '201803_ceci', '201802_allure', '201711_numero', '201710_s-cawaii',
  '201710_elle', '201709_popteen', '201709_nylon-x-sheltter', '201709_nylon', '201707_highcut', '201701_nylon', '201711_zipper', '201611_nylon', '201609_1stlook'];

// ---------- 工具 ----------
const issueById = (id) => D.issues.find((i) => i.issueId === id);
function recalc(it) {
  const assets = it.assets || [];
  const coverIds = new Set((it.variants || []).map((v) => v.imageId));
  const covers = assets.filter((a) => coverIds.has(a.id));
  const appendixByRole = {};
  APPENDIX_ROLES.forEach((r) => { const n = assets.filter((a) => a.role === r).length; if (n) appendixByRole[r] = n; });
  const appendix = assets.filter((a) => APPENDIX_ROLES.includes(a.role));
  it.counts = {
    coverCandidates: covers.length,
    coverOnly: assets.filter((a) => a.role === 'cover').length,
    coverVariants: assets.filter((a) => a.role === 'cover_variant').length,
    editorialCandidates: assets.filter((a) => a.role === 'editorial').length,
    appendixCandidates: appendix.length,
    appendixByRole,
    totalCandidates: assets.length,
    coverVerified: 0,
    interviews: (it.interviews || []).length
  };
  return it;
}
const report = { added: [], hidden: [], split: [], newIssues: [], reclassified: [], backup: [], dedupe: [], notes: [] };

// ---------- 1) 新资产 + 变体 ----------
const newAssets = HANDOFF.map(makeAsset);
newAssets.forEach((a) => report.added.push({ id: a.id, issue: HANDOFF.find((h) => h[0] === a.id)[1], path: a.path, sha256: a.sha256.slice(0, 12), size: `${a.width}x${a.height}` }));

// 1a) 202504_vogue：7 封（A–G）
{
  const it = issueById('202504_vogue');
  const ids = ['M1402', 'M1403', 'M1404', 'M1405', 'M1406', 'M1407', 'M1408'];
  it.assets = newAssets.filter((a) => ids.includes(a.id)).concat(it.assets);
  it.variants = ids.map((id, i) => makeVariant(id, `封面 ${String.fromCharCode(65 + i)}（${id}）`, 'print_cover', newAssets.find((a) => a.id === id).sourceUrl, 'BLISSOO 官方新闻独立单封'));
  it.format = 'print_cover';
  it.announcedAt = '2025-03';
  it.peopleScope = 'solo';
  it.summaryZh = 'VOGUE Korea 2025 年 4 月刊：JISOO 登封，Dior 合作；正式印刷版共 7 款独立封面，另有 17 张编辑照与幕后。';
  it.reviewNote = 'VOGUE Korea 2025 年 4 月正式印刷版 7 封（2693×3378，BLISSOO 官方独立单封）；原 M0743–M0759 共 17 张编辑照 / 后台保留，M0760 为集合预览、未拆裁替代封面。';
  it.sourceLinks = ['https://www.blissoo.co.kr/news/view/?lang=ko&name=jisoo-dior-vogue-apr2025', 'https://www.vogue.co.kr/2025/03/19/%EC%A7%80%EC%88%98-%ED%94%84%EB%A6%B0%EC%84%B8%EC%8A%A4-%EB%94%94%EC%98%AC/'];
  recalc(it);
}
// 1b) 202302_gq：3 封（A–C）
{
  const it = issueById('202302_gq');
  const ids = ['M1409', 'M1410', 'M1411'];
  it.assets = newAssets.filter((a) => ids.includes(a.id)).concat(it.assets);
  it.variants = ids.map((id, i) => makeVariant(id, `封面 ${String.fromCharCode(65 + i)}（${id}）`, 'print_cover', newAssets.find((a) => a.id === id).sourceUrl, 'GQ Korea 官方刊期封面'));
  it.format = 'print_cover';
  it.announcedAt = '2023-01';
  it.peopleScope = 'solo';
  it.summaryZh = 'GQ Korea 2023 年 2 月刊：JISOO 单人封面与个人专访（刊内页 124–135），正式印刷版 3 款封面，另收 9 张编辑照。';
  it.reviewNote = 'GQ Korea 2023 年 2 月正式印刷版 3 封（1000×1382，官方刊期页 2023-01-18 公开）；原 M0429–M0437 共 9 张编辑照保留。';
  it.sourceLinks = ['https://www.gqkorea.co.kr/2023/01/18/%EC%A7%80%ED%81%90-2%EC%9B%94%ED%98%B8-%EB%B8%94%EB%9E%99%ED%95%91%ED%81%AC-%EC%A7%80%EC%88%98-%EC%BB%A4%EB%B2%84-%EB%B0%8F-%EB%AA%A9%EC%B0%A8-%EA%B3%B5%EA%B0%9Cgq-korea-2023-february-issue/'];
  recalc(it);
}
// 1c) 202701_elle-japan：正式印刷封 M1412 置前；M1151 标为数字封面
{
  const it = issueById('202701_elle-japan');
  const print = newAssets.find((a) => a.id === 'M1412');
  const old = it.assets.find((a) => a.id === 'M1151');
  old.role = 'cover_variant'; old.roleLabel = '数字封面'; old.roleReview = ''; old.section = 'cover';
  old.sourceLabel = '微博公开帖（@Perisoo_小球 / @逻辑画像 等整理）· 数字封面';
  it.assets = [print].concat(it.assets);
  it.variants = [
    makeVariant('M1412', '正式印刷封面（M1412）', 'print_cover', print.sourceUrl, 'ELLE Japan 出版方正式新闻稿', 'cover'),
    makeVariant('M1151', '数字封面（M1151）', 'digital_cover', old.sourceUrl, '微博公开帖整理（数字封）', 'cover_variant')
  ];
  it.format = 'print_cover';
  it.announcedAt = '2026-11';
  it.peopleScope = 'solo';
  it.summaryZh = 'ELLE Japan 2027 年 1 月刊：JISOO 单人封面，Dior 合作。正式印刷封面与数字封面（M1151）区分收录；与 ELLE Indonesia 2027.01、ELLE Hong Kong 2027.01 同组拍摄，各地区正式封面独立。';
  it.reviewNote = 'ELLE Japan 2027 年 1 月刊：正式印刷版封面（1240×1648，出版方 PR TIMES 新闻稿）与数字封（M1151，原微博来源）区分标注；M1150、M1152–M1157 共 7 张编辑素材原样保留。';
  it.sourceLinks = ['https://prtimes.jp/main/html/rd/p/000000945.000008128.html', 'https://weibo.com/1705737562/5370004465518695'];
  it.relatedIssues = ['202701_elle-indonesia'];
  recalc(it);
}
// 1d) 202602_elle-hongkong：追加 C、D 两封（原 A=M1018、B=M1019 保留）
{
  const it = issueById('202602_elle-hongkong');
  const c = newAssets.find((a) => a.id === 'M1413'), d = newAssets.find((a) => a.id === 'M1414');
  it.assets = it.assets.concat([c, d]);
  it.variants = it.variants.concat([
    makeVariant('M1413', '封面 C（M1413）', 'print_cover', c.sourceUrl, '第三方转载单封；版次对照出版社官方商品页确认为 C（绿色裙郁金香）'),
    makeVariant('M1414', '封面 D（M1414）', 'print_cover', d.sourceUrl, '第三方转载单封；版次对照出版社官方商品页确认为 D（黑帽深蓝）')
  ]);
  it.peopleScope = 'solo';
  it.reviewNote = 'ELLE Hong Kong 2026 年 2 月刊：A（M1018）、B（M1019）原封面保留，增补 C（M1413）、D（M1414）两封（各 900×1125，第三方完整单封，版次对照出版社官方商品页确认）；另有 11 张编辑内页。';
  it.sourceLinks = ['https://weibo.com/3580137505/5257846407038895', 'https://www.elle.com.hk/celebrity/blackpink-jisoo-elle-cover-interview', 'https://shop.cosmart.hk/elle-magazine-2026-02-main'];
  recalc(it);
}

// ---------- 2) ELLE 2026-01 四地区分刊（M1270–M1273 原图原路径，不复制） ----------
const ELLE_SPLIT = [
  ['202601_elle-malaysia', '马来西亚', 'M1270', 'ELLE Malaysia 2026 年 1 月刊', 'ELLE Malaysia 2026 年 1 月刊（ISO #17）', 'https://elle.my/istimewa/pendirian-jisoo/'],
  ['202601_elle-thailand', '泰国', 'M1271', 'ELLE Thailand 2026 年 1 月刊', 'ELLE Thailand 2026 年 1 月刊', 'https://ellethailand.com/jisoo-dior-cover-january-2026/'],
  ['202601_elle-indonesia', '印度尼西亚', 'M1272', 'ELLE Indonesia 2026 年 1 月刊', 'ELLE Indonesia 2026 年 1 月刊', 'https://www.elle.co.id/life/-jisoo-mengungkap-sisi-diri-terdalam-di-balik-kiprah-panggung-dan-keseharian-sederhana'],
  ['202601_elle-singapore', '新加坡', 'M1273', 'ELLE Singapore 2026 年 1 月刊', 'ELLE Singapore 2026 年 1 月刊', 'https://elle.com.sg/life-culture/jisoo-january-cover-2026/'],
];
{
  const rev = issueById('202601_elle_editions_review');
  const srcAssets = {}; (rev.assets || []).forEach((a) => { srcAssets[a.id] = a; });
  const newIssues = ELLE_SPLIT.map(([issueId, region, mid, title, note, url]) => {
    const a = JSON.parse(JSON.stringify(srcAssets[mid]));
    a.role = 'cover'; a.roleLabel = '封面'; a.roleReview = ''; a.section = 'cover';
    a.sourceUrl = url; a.sourceType = 'publisher'; a.sourceLabel = '杂志官方专题';
    a.credit = `ELLE ${region} 官方专题`;
    return {
      issueId, publication: 'ELLE', editionRegion: region, issueYear: 2026, issueMonth: 1, issueSeason: null, volumeOrNumber: '',
      issueLabel: title, displayTitle: title, yearLabel: null, announcedAt: '2025-12', aliases: [title],
      format: 'print_cover', appendixOnly: false, peopleScope: 'solo', scopeCandidate: 'solo（单人封面）', editorialId: issueId,
      relatedIssues: ['202512_elle'].concat(ELLE_SPLIT.map((x) => x[0]).filter((x) => x !== issueId)),
      status: 'needs_review',
      summaryZh: `${title}：JISOO 单人封面，Dior 合作；与 ELLE Korea 2025.12 及 ELLE Thailand / Indonesia / Singapore 2026.01 同组拍摄，各地区刊期独立，同组内页共享、不重复储存。`,
      reviewNote: `${note}；封面 M${mid.slice(1)} 沿用原图原路径，不重复复制；同组内页见 ELLE Korea 2025.12（202512_elle）。`,
      counts: null,
      variants: [makeVariant(mid, `封面（${mid}）`, 'print_cover', url, `ELLE ${region} 官方专题`)],
      assets: [a], interviews: [], sourceLinks: [url], legacyIds: [], legacyLabels: [], legacyTitles: []
    };
  });
  newIssues.forEach(recalc);
  const idx = D.issues.indexOf(rev);
  D.issues.splice(idx, 1, ...newIssues);
  report.split.push({ removedIssue: '202601_elle_editions_review', created: ELLE_SPLIT.map((x) => ({ issueId: x[0], image: x[2], source: x[5] })) });
  // 韩国 2025.12 关联
  const kr = issueById('202512_elle');
  const rel = new Set([].concat(kr.relatedIssues || [], ['202602_elle-hongkong']).concat(ELLE_SPLIT.map((x) => x[0])));
  kr.relatedIssues = Array.from(rel);
  kr.peopleScope = 'solo';
  kr.reviewNote = 'ELLE Korea 2025 年 12 月刊：JISOO 单人封面（5 封保留），Dior 合作；与 ELLE Malaysia / Thailand / Indonesia / Singapore 2026.01 及 ELLE Hong Kong 2026.02 同组拍摄，各地区刊期独立。M0974 为编辑图，不升级为封面。';
}

// ---------- 3) 新建 202701_elle-indonesia（印刷封 1 张；内页与日本版同组，不重复储存） ----------
{
  const a = newAssets.find((x) => x.id === 'M1401');
  const it = {
    issueId: '202701_elle-indonesia', publication: 'ELLE', editionRegion: '印度尼西亚', issueYear: 2027, issueMonth: 1, issueSeason: null, volumeOrNumber: '',
    issueLabel: 'ELLE Indonesia 2027 年 1 月刊', displayTitle: 'ELLE Indonesia 2027 年 1 月刊', yearLabel: null, announcedAt: '2026-12',
    aliases: ['ELLE Indonesia 2027 年 1 月刊'], format: 'print_cover', appendixOnly: false, peopleScope: 'solo', scopeCandidate: 'solo（单人封面）',
    editorialId: '202701_elle-indonesia', relatedIssues: ['202701_elle-japan'], status: 'needs_review',
    summaryZh: 'ELLE Indonesia 2027 年 1 月刊：JISOO 单人封面；与 ELLE Japan 2027.01、ELLE Hong Kong 2027.01 同组拍摄，各地区正式封面独立，内页按照片去重（见 ELLE Japan 2027.01 内页，不重复储存）。',
    reviewNote: 'ELLE Indonesia 2027 年 1 月刊（官方社媒 2026-12-18 发布、12-21 起售）：印刷版封面 2720×3504，取自官方 Instagram 帖公开镜像（原帖未直读）；同组内页见 ELLE Japan 2027.01。',
    counts: null,
    variants: [makeVariant('M1401', '封面（M1401）', 'print_cover', a.sourceUrl, 'ELLE Indonesia 官方 Instagram 帖（公开镜像）')],
    assets: [a], interviews: [], sourceLinks: ['https://www.instagram.com/p/DhE8YSLyHCh/', 'https://picmany.com/p/DhE8YSLyHCh'], legacyIds: [], legacyLabels: [], legacyTitles: []
  };
  recalc(it);
  const jpIdx = D.issues.indexOf(issueById('202701_elle-japan'));
  D.issues.splice(jpIdx + 1, 0, it);
  report.newIssues.push({ issueId: it.issueId, assets: ['M1401'] });
}

// ---------- 4) 隐藏：明确团体 / 双人照片（移入 hiddenAssets，保留内部出处） ----------
const hiddenSet = new Set(Object.keys(HIDE));
D.issues.forEach((it) => {
  const keep = [], hid = it.hiddenAssets || [];
  (it.assets || []).forEach((a) => {
    if (hiddenSet.has(a.id)) {
      hid.push(Object.assign({}, a, { hiddenReason: HIDE[a.id], hiddenAt: V }));
      report.hidden.push({ id: a.id, issue: it.issueId, reason: HIDE[a.id], path: a.path });
    } else keep.push(a);
  });
  it.assets = keep;
  it.variants = (it.variants || []).filter((v) => keep.some((a) => a.id === v.imageId));
  if (hid.length) it.hiddenAssets = hid;
  recalc(it);
  if (!it.assets.length) {
    it.hidden = true;
    it.hiddenReason = '该刊仅含团体 / 双人照片，无 JISOO 个人独照；前台隐藏，原始文件与出处保留在 hiddenAssets';
    report.notes.push({ issueHidden: it.issueId });
  } else if (!it.appendixOnly && !(it.variants || []).length && ['print_cover', 'digital_cover', 'supplement', 'special'].includes(it.format)) {
    it.format = 'editorial_only';
    report.notes.push({ formatToEditorialOnly: it.issueId });
  }
});

// ---------- 5) 专题范围：真实个人独照刊 → solo ----------
[...SOLO, ...MIXED_TO_SOLO].forEach((id) => {
  const it = issueById(id);
  if (!it || it.hidden) return;
  if (it.peopleScope !== 'solo') {
    report.reclassified.push({ issueId: id, from: it.peopleScope, to: 'solo' });
    it.peopleScope = 'solo';
    it.scopeCandidate = 'solo（已核个人独照）';
  }
});

// ---------- 6) 内部备查（不上前台）：香港 ELLE 2027.01 官方商品图 ----------
D.referenceBackup = (D.referenceBackup || []).concat([Object.assign({}, BACKUP, { origin: 'supplemental', originLabel: 'z111 交接备查（不计入 14 张推荐）', verificationStatus: 'needs_review', addedAt: V })]);
report.backup.push({ id: BACKUP.id, issue: BACKUP.issueId, path: BACKUP.path, displayed: false, note: BACKUP.note });

// ---------- 7) 交接中「不新增图、只纠正」的说明（写入内部备注字段，不改前台标题） ----------
const NOTES = {
  '202601_elle-australia-digital': 'ELLE Australia 2026 年 1 月官方数字专题（个人专题）与实体刊内个人专题；原 M1009 / M1010 为书店整页拍照（反光、夹带其他刊物），仅作附录，不是正式数字封面文件；纸本封面人物为 Maggie O’Farrell，不误标为 JISOO 封面。与 ELLE Korea 2025.12 同组拍摄。',
  '2023_elle-hongkong-digital': 'ELLE Hong Kong 官方数字封面专题（官方发布 2023-08-29）；原 15 张 M0503–M0517 为 ELLE 水印编辑照，不凭水印改称纸本封面。',
  '202504_bazaar-hk-supplement': '原标签不精确：M0713–M0720 实为 Tommy Hilfiger 品牌册现场拍摄（封面无 BAZAAR 刊名、末页 tommy.com），仅作附录保留；香港 BAZAAR 2025-03-10 已确认数字封面专题（见来源），韩国 BAZAAR 春季正式别册属韩国，不混作香港纸封。'
};
Object.entries(NOTES).forEach(([id, note]) => { const it = issueById(id); if (it) { it.reviewNote = note; report.notes.push({ issueNote: id }); } });
report.notes.push({ dazedSalomon: 'DAZED × Salomon 2026.10 实体 zine 暂无独立完整正式封面图，不新建刊期、不伪造封面（待补图）。' });

// ---------- 8) 关系（同组拍摄） ----------
const addRel = (a, b, action, imageA, imageB) => D.relations.push({ issueA: a, issueB: b, action, imageA, imageB });
addRel('202701_elle-japan', '202701_elle-indonesia', '同组拍摄（ELLE 2027.01 日本 / 印尼）：各地区正式封面独立，内页按照片去重复用，不重复储存', 'M1412', 'M1401');
ELLE_SPLIT.forEach(([id], i) => { if (i > 0) addRel('202601_elle-malaysia', id, '同组拍摄（ELLE 2026.01 马来西亚 / 泰国 / 印尼 / 新加坡，与 ELLE Korea 2025.12 同组 Dior 拍摄）：各地区刊期独立，共享同组内页', 'M1270', ELLE_SPLIT[i][2]); });
addRel('202701_elle-japan', '202701_elle-hongkong', '同组拍摄（ELLE 2027.01 日本 / 印尼 / 香港）：香港版仅官方商品图备查（M1415，不上前台），不另造封面', 'M1412', 'M1415');

// ---------- 7b) 202511_vogue-japan-ad：页眉 VOGUE HONG KONG PROMOTION 的刊内赞助专题（附录）；不推定发行地区与正式刊期 ----------
{
  const it = issueById('202511_vogue-japan-ad');
  if (it) {
    // 保持 ID / 旧归档时间（issueYear=2025、issueMonth=11）/ 6 张图 / 附录属性不变；仅更正公开标签与说明，不据页眉推断香港 2025 年 11 月刊
    it.publication = 'VOGUE'; it.editionRegion = '';
    it.periodUnknown = true; // 旧归档时间仅作归档记录；前台刊期按「刊期未定」呈现
    it.displayTitle = 'VOGUE · 刊内赞助专题';
    it.issueLabel = it.displayTitle; it.aliases = [it.displayTitle];
    it.appendixOnly = true; it.format = 'editorial_only';
    it.summaryZh = 'VOGUE 刊内赞助专题：刊内页眉为「VOGUE HONG KONG PROMOTION」的 Tommy Hilfiger 赞助专题，作为刊内赞助专题附录收录；发行地区与正式刊期未有刊方证据，以「刊期未定」呈现。';
    it.reviewNote = 'VOGUE 刊内赞助专题：刊内页眉为「VOGUE HONG KONG PROMOTION」，Tommy Hilfiger 赞助的推广内容（6 张，附录），不计正式封面或编辑内页；页眉字样不足以确定发行地区或正式刊期，刊期按「刊期未定」呈现。';
    it.evidenceNote = '内部证据：原标签误作 VOGUE Japan 刊内广告；原刊页眉为 VOGUE HONG KONG PROMOTION，含连续页码与正文摄影署名，属 Tommy Hilfiger 刊内赞助专题（非独立广告图）。旧归档时间 2025-11（issueYear / issueMonth）仅作归档记录保留，不代表正式刊期；发行地区与正式刊期无刊方证据（periodUnknown=true）。';
    (it.assets || []).forEach((a) => { a.role = 'sponsored_feature'; a.roleLabel = '刊内赞助专题'; a.section = 'appendix'; a.roleReview = ''; });
    recalc(it);
    report.notes.push({ correctedIssue: '202511_vogue-japan-ad', to: it.displayTitle, periodUnknown: true });
  }
}

// ---------- 7c) 前台隐藏 9 个非个人杂志刊期 / 无刊期记录（保留原文件与内部数据） ----------
const HIDE_ISSUES = {
  '202510_wwd-ad': 'WWD 刊内广告（非个人杂志画报）',
  '202509_madame-figaro-ad': 'Madame Figaro 刊内广告（非个人杂志画报）',
  '202506_elle-china': 'ELLE 中国刊内广告（非个人杂志画报）',
  '202504_bazaar-hk-supplement': 'Tommy Hilfiger 品牌册现场拍摄（非杂志刊期；香港 BAZAAR 2025.03 数字专题仅保留证据，不另建刊）',
  '202501_elle-japan-back-ad': 'ELLE Japan 刊内封底广告（非个人杂志画报）',
  '2025_dior-magazine-spring': 'Dior Magazine 品牌刊物（非杂志刊期）',
  '2024_cartier-yearbook': 'Cartier 年刊（品牌刊物，非杂志刊期）',
  'review_japan-2025-ad': '日本杂志刊内广告合集（无刊期）',
  'review_bts_unassigned': '未归属刊期的拍摄花絮（无刊期记录）'
};
Object.entries(HIDE_ISSUES).forEach(([id, reason]) => {
  const it = issueById(id);
  if (!it) return;
  it.hidden = true; it.hiddenReason = reason; it.hiddenAt = V;
  report.notes.push({ issueHidden: id, reason, images: (it.assets || []).length });
});

// ---------- 7d) 公开文案改写（面向粉丝、简洁；技术明细保留在内部字段） ----------
const PUBLIC = {
  '202504_vogue': ['VOGUE Korea 2025 年 4 月刊：JISOO 单人封面，Dior 合作；7 款正式印刷封面，另收录 17 张编辑照与幕后花絮。', 'VOGUE Korea 2025 年 4 月正式印刷版，7 款独立封面（BLISSOO 官方发布），另收录 17 张编辑照与幕后花絮。'],
  '202302_gq': ['GQ Korea 2023 年 2 月刊：JISOO 单人封面与个人专访（刊内页 124–135）；3 款正式印刷封面，另收录 9 张编辑照。', 'GQ Korea 2023 年 2 月正式印刷版，3 款封面（GQ Korea 官方 2023-01-18 公开），另收录 9 张编辑照。'],
  '202701_elle-japan': ['ELLE Japan 2027 年 1 月刊：JISOO 单人封面，Dior 合作；正式印刷封面与数字封面两版收录，另有 7 张编辑内页。', 'ELLE Japan 2027 年 1 月刊：正式印刷封面与数字封面两版区分收录，另有 7 张编辑内页；与 ELLE Indonesia、ELLE Hong Kong 2027 年 1 月刊同组拍摄，各地区封面独立。'],
  '202701_elle-indonesia': ['ELLE Indonesia 2027 年 1 月刊：JISOO 单人封面；与 ELLE Japan、ELLE Hong Kong 2027 年 1 月刊同组拍摄，各地区正式封面独立，同组内页见 ELLE Japan 版。', 'ELLE Indonesia 2027 年 1 月刊，JISOO 单人封面；官方社媒 2026 年 12 月发布，同组内页见 ELLE Japan 2027 年 1 月刊。'],
  '202602_elle-hongkong': ['ELLE Hong Kong 2026 年 2 月刊：JISOO 单人封面，A、B、C、D 四款封面，另收录 11 张编辑内页。', 'ELLE Hong Kong 2026 年 2 月刊，A、B、C、D 四款封面（C、D 版次对照出版社官方商品页确认），另收录 11 张编辑内页。'],
  '202601_elle-malaysia': ['ELLE Malaysia 2026 年 1 月刊：JISOO 单人封面，Dior 合作；与 ELLE Korea 2025 年 12 月刊及 ELLE Thailand、Indonesia、Singapore 2026 年 1 月刊同组拍摄。', 'ELLE Malaysia 2026 年 1 月刊（ISO #17），JISOO 单人封面；同组内页见 ELLE Korea 2025 年 12 月刊。'],
  '202601_elle-thailand': ['ELLE Thailand 2026 年 1 月刊：JISOO 单人封面，Dior 合作；与 ELLE Korea 2025 年 12 月刊及 ELLE Malaysia、Indonesia、Singapore 2026 年 1 月刊同组拍摄。', 'ELLE Thailand 2026 年 1 月刊，JISOO 单人封面；同组内页见 ELLE Korea 2025 年 12 月刊。'],
  '202601_elle-indonesia': ['ELLE Indonesia 2026 年 1 月刊：JISOO 单人封面，Dior 合作；与 ELLE Korea 2025 年 12 月刊及 ELLE Malaysia、Thailand、Singapore 2026 年 1 月刊同组拍摄。', 'ELLE Indonesia 2026 年 1 月刊，JISOO 单人封面；同组内页见 ELLE Korea 2025 年 12 月刊。'],
  '202601_elle-singapore': ['ELLE Singapore 2026 年 1 月刊：JISOO 单人封面，Dior 合作；与 ELLE Korea 2025 年 12 月刊及 ELLE Malaysia、Thailand、Indonesia 2026 年 1 月刊同组拍摄。', 'ELLE Singapore 2026 年 1 月刊，JISOO 单人封面；同组内页见 ELLE Korea 2025 年 12 月刊。'],
  '202512_elle': ['ELLE Korea 2025 年 12 月刊：JISOO 单人封面（5 款），Dior 合作；与 ELLE Malaysia、Thailand、Indonesia、Singapore 2026 年 1 月刊及 ELLE Hong Kong 2026 年 2 月刊同组拍摄。', 'ELLE Korea 2025 年 12 月刊，JISOO 单人封面（5 款），Dior 合作；各地区 ELLE 2026 年 1 月刊同组内页共享。'],
  '202601_elle-australia-digital': ['ELLE Australia 2026 年 1 月官方数字专题（个人专题），并见于 2026 年 1 月实体刊个人专题；现收录 2 张为书店整页实拍（仅作附录），非正式数字封面；纸本封面人物为 Maggie O’Farrell。', 'ELLE Australia 2026 年 1 月官方数字专题（个人专题）；2 张附录为书店整页实拍，非正式数字封面。'],
  '2023_elle-hongkong-digital': ['ELLE Hong Kong 官方数字封面专题（2023-08-29 发布），收录 15 张 ELLE 水印编辑照；不属纸本封面。', 'ELLE Hong Kong 官方数字封面专题（2023-08-29 发布），15 张编辑照。'],
  'review_bazaar-korea-special': ["Harper's BAZAAR Korea 特别版：JISOO 单人封面，2 款封面。", "Harper's BAZAAR Korea 特别版，JISOO 单人封面，2 款；具体刊期待原刊确认。"]
};
Object.entries(PUBLIC).forEach(([id, [summaryZh, reviewNote]]) => { const it = issueById(id); if (it) { it.summaryZh = summaryZh; it.reviewNote = reviewNote; } });
// 内部证据字段（不参与前台展示）
{ const it = issueById('202701_elle-indonesia'); if (it) { it.evidenceNote = '内部证据：封面取自 ELLE Indonesia 官方 Instagram 帖（https://www.instagram.com/p/DhE8YSLyHCh/）的公开镜像，原帖未直读；图像 2720×3504，SHA256 005c70bc…；官方帖 2026-12-18 发布、12-21 起售。'; const a = (it.assets || [])[0]; if (a) { a.credit = 'ELLE Indonesia 官方 Instagram 帖'; a.sourceLabel = 'ELLE Indonesia 官方 Instagram 帖'; } const v = (it.variants || [])[0]; if (v) v.credit = 'ELLE Indonesia 官方 Instagram 帖'; } }
{ const it = issueById('202602_elle-hongkong'); if (it) it.evidenceNote = '内部证据：C/D 封为第三方完整单封（900×1125），版次对照 shop.cosmart.hk 官方商品页确认；第三方图像权利未独立核实。'; }
{ const it = issueById('202504_vogue'); if (it) it.evidenceNote = '内部证据：7 封 2693×3378，BLISSOO 官方独立单封，SHA256 与交接清单一致；M0743–M0759 为 17 张编辑照 / 后台，M0760 为集合预览不拆裁。'; }
{ const it = issueById('202302_gq'); if (it) it.evidenceNote = '内部证据：3 封 1000×1382，GQ Korea 官方刊期页 2023-01-18；原 M0429–M0437 共 9 张编辑照。'; }
{ const it = issueById('202701_elle-japan'); if (it) it.evidenceNote = '内部证据：印刷封 M1412（1240×1648，PR TIMES 出版方新闻稿）；数字封 M1151（原微博来源）；M1150、M1152–M1157 共 7 张编辑素材。'; }
{ const it = issueById('202601_elle-malaysia'); if (it) it.evidenceNote = '内部证据：M1270–M1273 沿用原图原路径，不重复复制；与 ELLE Korea 2025.12 同组 Dior 拍摄。'; }

// ---------- 8b) 文案归一：前台不再出现「待审核 / 待确认 / 待核验 / 待核实 / 候选」字样（内部状态字段保留） ----------
const TEXT_REPL = [
  [/粉丝索引（待核实）/g, '粉丝整理索引'], [/粉丝索引（未逐项核实）/g, '粉丝整理索引'], [/粉丝索引（待核实）/g, '粉丝整理索引'],
  [/封面版本候选/g, '封面版本'], [/封面候选（/g, '封面（'], [/封面候选/g, '封面'], [/封面或内页候选/g, '封面或内页'], [/内页候选/g, '内页'],
  [/按内页候选处理/g, '按内页处理'], [/图片按候选处理/g, '图片按内页处理'], [/候选图/g, '图片'],
  [/待确认（根据原刊具体专题）/g, '个人专题（按封面核对）'], [/刊期待核验/g, '刊期未定'], [/刊期年份待核验/g, '刊期年份未定'], [/待核验/g, '未定'],
  [/不确认未核实的正式发行时间或地区。?/g, '具体发行时间与地区以原刊为准。'], [/月份待核/g, '月份以原刊为准'], [/刊期待核/g, '刊期未定'],
  [/使用授权待核实/g, '使用授权信息见来源'], [/待核实/g, '见来源'], [/待审核/g, ''], [/待确认/g, ''], [/候选/g, ''], [/待核/g, '未定']
];
const normText = (t) => { if (typeof t !== 'string' || !t) return t; let o = t; TEXT_REPL.forEach(([re, to]) => { o = o.replace(re, to); }); return o; };
const LEGACY_REPL = [
  [/按正式刊期、版本与原刊图片核实后，收录封面与编辑画报；未核实内容暂不显示。?/g, '收录封面与编辑画报。'],
  [/；历史期刊索引收录此期。封面版本数为索引声称，待出版社逐项核实。?/g, '；收录封面与编辑画报。'],
  [/历史期刊索引收录此期。封面版本数为索引声称，待出版社逐项核实。?/g, '收录封面与编辑画报。'],
  [/；历史期刊索引收录此期。尚未确认正式封面，按内页处理。?/g, '；以编辑内页收录。'],
  [/；历史期刊索引收录此期。?/g, '；'],
  [/尚未确认正式封面，按内页处理。?/g, '以编辑内页收录。'],
  [/，待出版社逐项核实。?/g, '。'], [/待出版社逐项核实。?/g, ''], [/不虚构发行日期或刊期。?/g, '具体刊期待原刊确认。'], [/不虚构标题或日期。?/g, '具体刊期待原刊确认。']
];
const normLegacy = (t) => { if (typeof t !== 'string' || !t) return t; let o = t; LEGACY_REPL.forEach(([re, to]) => { o = o.replace(re, to); }); return o; };
D.issues.forEach((it) => {
  ['displayTitle', 'reviewNote', 'summaryZh', 'issueLabel', 'scopeCandidate'].forEach((k) => { if (typeof it[k] === 'string') it[k] = normLegacy(normText(it[k])); });
  (it.aliases || []).forEach((a, i) => { it.aliases[i] = normLegacy(normText(a)); });
  (it.variants || []).forEach((v) => { v.label = normText(v.label); v.credit = normText(v.credit); });
  (it.hiddenAssets || []).forEach((a) => { if (typeof a.sourceLabel === 'string') a.sourceLabel = normText(a.sourceLabel); });
  (it.assets || []).forEach((a) => { if (typeof a.sourceLabel === 'string') a.sourceLabel = normLegacy(normText(a.sourceLabel)); if (typeof a.credit === 'string') a.credit = normLegacy(normText(a.credit)); });
  (it.variants || []).forEach((v) => { if (typeof v.credit === 'string') v.credit = normLegacy(normText(v.credit)); });
});
// 标题层面：去掉与个人刊期不符的括注
{ const it = issueById('202206_rolling-stone'); if (it) { const t = 'Rolling Stone US · 2022 年 6 月刊'; it.aliases = Array.from(new Set([].concat(it.aliases || [], [it.displayTitle]))); it.displayTitle = t; it.issueLabel = t; } }
{ const it = issueById('review_vogue_history'); if (it) { const t = 'VOGUE 历史回顾与封面线索'; it.aliases = Array.from(new Set([].concat(it.aliases || [], [it.displayTitle]))); it.displayTitle = t; it.issueLabel = t; } }

// ---------- 9) 统计与版本 ----------
const visible = D.issues.filter((i) => !i.hidden);
const allAssets = visible.flatMap((i) => i.assets || []);
const roles = {};
allAssets.forEach((a) => { roles[a.role] = (roles[a.role] || 0) + 1; });
const appxRoles = {}; APPENDIX_ROLES.forEach((r) => { appxRoles[r] = roles[r] || 0; });
const appendixImages = APPENDIX_ROLES.reduce((n, r) => n + (roles[r] || 0), 0);
D.stats = Object.assign({}, D.stats, {
  dataVersion: '2027-01-02-z111', galleryTotal: allAssets.length, mainImages: allAssets.length - appendixImages, appendixImages,
  coverOnly: roles.cover || 0, coverVariants: roles.cover_variant || 0, coverCandidates: (roles.cover || 0) + (roles.cover_variant || 0), editorialCandidates: roles.editorial || 0,
  appendixByRole: appxRoles, roles, mainIssues: visible.length,
  appendixOnlyIssues: visible.filter((i) => i.appendixOnly).length,
  unknownIssues: visible.filter((i) => !i.issueYear).length, unknownIssueIds: visible.filter((i) => !i.issueYear).map((i) => i.issueId),
  appendixOnlyIssueIds: visible.filter((i) => i.appendixOnly).map((i) => i.issueId),
  hiddenIssues: D.issues.filter((i) => i.hidden).length, hiddenAssets: report.hidden.length, addedCovers: HANDOFF.length,
  referenceBackup: (D.referenceBackup || []).length, referenceOnly: 202, duplicates: Object.keys(D.duplicateMap || {}).length, excluded: 56,
  uniqueOriginals: allAssets.length, uniqueSha: allAssets.length, thumbnails: allAssets.length,
  scope: { solo: visible.filter((i) => i.peopleScope === 'solo').length, duo: visible.filter((i) => i.peopleScope === 'duo').length, group: visible.filter((i) => i.peopleScope === 'group').length, unknown: visible.filter((i) => i.peopleScope === 'unknown').length },
  format: { print_cover: visible.filter((i) => i.format === 'print_cover').length, digital_cover: visible.filter((i) => i.format === 'digital_cover').length, supplement: visible.filter((i) => i.format === 'supplement').length, special: visible.filter((i) => i.format === 'special').length, editorial_only: visible.filter((i) => i.format === 'editorial_only').length }
});
D.version = '3.1.0-z111';
D.generatedAt = '2027-01-02';
D.statusNote = 'z111（含 00:38 收尾）：按 2027-01-01 交接补录 14 张推荐高清正式封面与 1 张内部备查；四地区 ELLE 2026.01 分刊；明确团体/双人照片与非个人杂志/无刊期记录前台隐藏（保留内部数据与原文件）；M0195、M0014 经复核恢复为个人封面/内页；VOGUE HK 2025.11 刊内赞助专题更正为附录；来源、版次与授权信息保留在数据字段与内部 evidenceNote 中。';

// ---------- 10) 写回 ----------
const S = D.stats;
const header = `/* =========================================================
   JISOO ARCHIVE · 杂志档案规范数据层（V2 图库版 + z111 增量补丁，请勿手改）
   生成脚本：tools/build-magazine-archive.mjs（V2 基线） + tools/patch-magazine-archive-z111.mjs（z111 补丁）
   数据来源：D:/JISOO-Magazine-V2（gallery-data.json + 02/03/04/08 清单）+ 2027-01-01 杂志交接（new-assets.csv）
   生成日期：2027-01-02（z111）
   刊期：前台 ${S.mainIssues} 期（隐藏 ${S.hiddenIssues} 期：纯团体/双人 9 期 + 非个人杂志/无刊期记录 9 期，均保留内部数据）· 附录刊期 ${S.appendixOnlyIssues} 期 · 刊期未定 ${S.unknownIssues} 期
   图片：前台 ${S.galleryTotal} 张（封面 ${S.coverOnly} + 封面版本 ${S.coverVariants} + 内页 ${S.editorialCandidates} + 附录 ${S.appendixImages}）；新增封面 ${S.addedCovers} 张；隐藏 ${S.hiddenAssets} 张（保留在 hiddenAssets）
   备查：referenceOnly 202 张 + z111 内部备查 ${S.referenceBackup} 张不上页面 · 重复映射 ${S.duplicates} 条 · 排除 56 张
   ========================================================= */
window.JISOO_MAGAZINE_ARCHIVE = ${JSON.stringify(D)};
`;
fs.writeFileSync(OUT, header, 'utf8');
report.summary = { issuesVisible: S.mainIssues, issuesHidden: S.hiddenIssues, assetsVisible: S.galleryTotal, added: report.added.length, hidden: report.hidden.length, split: report.split.length ? 4 : 0, newIssues: report.newIssues.length, reclassified: report.reclassified.length, backup: report.backup.length };
fs.writeFileSync(REPORT, JSON.stringify(report, null, 1), 'utf8');
console.log(JSON.stringify(report.summary));
