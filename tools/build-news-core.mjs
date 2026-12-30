#!/usr/bin/env node
// ============================================================================
// 由 supabase/functions/collect-news/news-core.mjs 生成浏览器可用版本 assets/js/news-core.js
// （同一份规则源，避免前端与采集端漂移）。用法：
//   node tools/build-news-core.mjs         重新生成
//   node tools/build-news-core.mjs --check 仅校验是否与源文件同步（不一致时退出码 1）
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'supabase', 'functions', 'collect-news', 'news-core.mjs');
const OUT = path.join(ROOT, 'assets', 'js', 'news-core.js');

export function buildBrowserCore() {
  const src = fs.readFileSync(SRC, 'utf8');
  const names = [];
  for (const m of src.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm)) names.push(m[1]);
  const body = src
    .replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\s)/gm, '')
    .replace(/^\/\/ =+\r?\n\/\/ JISOO ARCHIVE V2\.0[\s\S]*?\/\/ =+\r?\n/, '');
  const header = `/* =========================================================
   JISOO ARCHIVE · 动态质量规则（浏览器版，自动生成，请勿手改）
   源文件：supabase/functions/collect-news/news-core.mjs
   生成命令：node tools/build-news-core.mjs
   供首页最新动态 / news.html 做展示层去重合并、重要度排序、来源实名与相关性判断
   ========================================================= */
(function (root) {
  'use strict';
`;
  const footer = `
  root.JISOO_NEWS_CORE = { ${names.join(', ')} };
})(typeof window !== 'undefined' ? window : globalThis);
`;
  return header + body + footer;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const out = buildBrowserCore();
  const check = process.argv.includes('--check');
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (check) {
    if (cur !== out) { console.error('[news-core] assets/js/news-core.js 与 news-core.mjs 不同步，请运行 node tools/build-news-core.mjs'); process.exitCode = 1; }
    else console.log('[news-core] browser copy in sync');
  } else {
    fs.writeFileSync(OUT, out, 'utf8');
    console.log('[news-core] wrote assets/js/news-core.js', out.length, 'bytes');
  }
}
