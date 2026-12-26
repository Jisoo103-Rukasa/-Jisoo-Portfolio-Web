#!/usr/bin/env bash
# 每 5 分钟把 GitHub Pages 上由 GitHub Actions 自动生成的动态快照同步到本机，
# 保证「云端数据库不可用 → 静态快照」回退通道也是新的。
# 安装位置：/usr/local/bin/jisoo-sync-news.sh，由 /etc/cron.d/jisoo-news-sync 调用。
set -u

FEED_URL="https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web/assets/data/news-live.json"
TARGET="/var/www/jisoo/assets/data/news-live.json"
TMP="/var/www/jisoo/assets/data/.news-live.json.tmp"
LOG="/var/log/jisoo-sync-news.log"

mkdir -p "$(dirname "$TARGET")"

# 下载到临时文件；失败则保留旧文件，不影响站点
if curl -fsSL --compressed --max-time 25 --retry 2 --retry-delay 3 "$FEED_URL" -o "$TMP" 2>>"$LOG"; then
  if grep -q '"items"' "$TMP" && [ "$(wc -c < "$TMP")" -gt 200 ]; then
    mv -f "$TMP" "$TARGET"
    echo "$(date '+%F %T') sync ok $(wc -c < "$TARGET") bytes" >>"$LOG"
  else
    rm -f "$TMP"
    echo "$(date '+%F %T') sync skipped: invalid payload" >>"$LOG"
  fi
else
  rm -f "$TMP"
  echo "$(date '+%F %T') sync failed (kept previous snapshot)" >>"$LOG"
fi

# 日志只保留最近 500 行
if [ -f "$LOG" ]; then
  tail -n 500 "$LOG" > "$LOG.tmp" && mv -f "$LOG.tmp" "$LOG"
fi
