#!/usr/bin/env bash
# JISOO ARCHIVE · 阿里云 ECS（Ubuntu / Debian）一键部署脚本
# 用法（在服务器上以 root 执行）：
#   bash install.sh <域名或IP> [站点文件目录，默认 /tmp/jisoo-site]
# 只负责静态站点；采集、Supabase、翻译、Actions 均保持在云端不变。
set -euo pipefail

DOMAIN="${1:-}"
SITE_DIR="${2:-/tmp/jisoo-site}"
WEBROOT="/var/www/jisoo"
CONF_DST="/etc/nginx/sites-available/jisoo.conf"
SYNC_BIN="/usr/local/bin/jisoo-sync-news.sh"
CRON_FILE="/etc/cron.d/jisoo-news-sync"

if [ "$(id -u)" -ne 0 ]; then echo "请用 root 运行（sudo -i 后再执行）"; exit 1; fi
if [ -z "$DOMAIN" ]; then echo "用法：bash install.sh <域名或IP> [站点文件目录]"; exit 1; fi
if [ ! -f "$SITE_DIR/index.html" ]; then echo "找不到 $SITE_DIR/index.html（请先上传站点文件）"; exit 1; fi

export DEBIAN_FRONTEND=noninteractive
echo "==> 1/6 安装 Nginx / curl / rsync"
apt-get update -qq
apt-get install -y -qq nginx curl rsync ca-certificates >/dev/null

echo "==> 2/6 复制静态站点到 $WEBROOT"
mkdir -p "$WEBROOT"
# 只发布前台需要的文件；仓库 / 构建源码 / 文档不进入网站目录
rsync -a --delete \
  --exclude '.git' --exclude '.github' --exclude 'node_modules' \
  --exclude 'tools' --exclude 'src' --exclude 'supabase' --exclude 'docs' --exclude 'deploy' \
  --exclude 'README.md' --exclude 'serve.js' --exclude 'news-sources.json' --exclude 'LICENSE' \
  --exclude '.gitignore' --exclude '.nojekyll' \
  "$SITE_DIR"/ "$WEBROOT"/
chown -R www-data:www-data "$WEBROOT"

echo "==> 3/6 写入 Nginx 站点配置（80 / 8080）"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
if [ -f "$SCRIPT_DIR/nginx-jisoo.conf" ]; then
  sed "s/__DOMAIN__/${DOMAIN}/g" "$SCRIPT_DIR/nginx-jisoo.conf" > "$CONF_DST"
else
  echo "缺少 nginx-jisoo.conf（需与 install.sh 同目录）"; exit 1
fi
ln -sf "$CONF_DST" /etc/nginx/sites-enabled/jisoo.conf
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable nginx >/dev/null 2>&1 || true
systemctl restart nginx

echo "==> 4/6 安装动态快照同步脚本（每 5 分钟从 GitHub Pages 拉取）"
if [ -f "$SCRIPT_DIR/sync-news.sh" ]; then
  install -m 755 "$SCRIPT_DIR/sync-news.sh" "$SYNC_BIN"
else
  echo "缺少 sync-news.sh（需与 install.sh 同目录）"; exit 1
fi
cat > "$CRON_FILE" <<'CRON'
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
*/5 * * * * root /usr/local/bin/jisoo-sync-news.sh >/dev/null 2>&1
CRON
chmod 644 "$CRON_FILE"
systemctl enable --now cron >/dev/null 2>&1 || systemctl enable --now crond >/dev/null 2>&1 || true
"$SYNC_BIN" || true

echo "==> 5/6 防火墙（若启用了 ufw）"
if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -q "Status: active"; then
  ufw allow 22/tcp >/dev/null 2>&1 || true
  ufw allow 80/tcp >/dev/null 2>&1 || true
  ufw allow 8080/tcp >/dev/null 2>&1 || true
fi

echo "==> 6/6 自检"
echo "nginx: $(systemctl is-active nginx)"
echo "站点文件: $(find "$WEBROOT" -type f | wc -l) 个文件, $(du -sh "$WEBROOT" | cut -f1)"
echo "首页: $(curl -s -o /dev/null -w '%{http_code}' -H "Host: $DOMAIN" http://127.0.0.1/)"
echo "动态页: $(curl -s -o /dev/null -w '%{http_code}' -H "Host: $DOMAIN" http://127.0.0.1/news.html)"
echo "快照: $(curl -s -o /dev/null -w '%{http_code}' -H "Host: $DOMAIN" http://127.0.0.1/assets/data/news-live.json) ($(wc -c < "$WEBROOT/assets/data/news-live.json" 2>/dev/null || echo 0) bytes)"
echo "完成。接下来：确认安全组放行 22 / 80 / 8080；域名解析 A 记录指向本机公网 IP。"
