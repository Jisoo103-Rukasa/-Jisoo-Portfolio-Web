# 腾讯云香港轻量服务器部署说明（静态站点镜像）

> 架构：**云服务器只托管静态页面**（HTML / CSS / JS / 图片 / 音频 / 字体）。
> 动态采集系统不做任何迁移：Supabase 数据库 + `collect-news` Edge Function + 每 5 分钟 `pg_cron` + Gemini 翻译仍在 Supabase 云端；GitHub Actions 每 30 分钟更新静态快照；`admin-news.html` 仍直连 Supabase 登录审核。前端浏览器直连 Supabase 读取已发布动态，失败时回退到静态快照（服务器每 5 分钟从 GitHub Pages 同步一次）。
>
> 2026-12-27 起从阿里云大陆 ECS 迁移到 **腾讯云香港轻量应用服务器**（`43.132.151.203`，Ubuntu 26.04，登录用户 `ubuntu`），香港服务器不需要域名 ICP 备案。

## 当前线上状态

- 主域名：`https://jisooforever.click/`、`https://www.jisooforever.click/`（Let's Encrypt 证书，到期 2027-03-27，certbot 自动续期）
- HTTP 80 → HTTPS 301 跳转
- 站点目录：`/var/www/jisoo`（222MB）
- 动态快照同步：`/etc/cron.d/jisoo-news-sync` 每 5 分钟执行 `/usr/local/bin/jisoo-sync-news.sh`，日志 `/var/log/jisoo-sync-news.log`
- GitHub Pages 同步保留：`https://jisoo103-rukasa.github.io/-Jisoo-Portfolio-Web/`

## 目录

| 文件 | 作用 |
| --- | --- |
| `nginx-jisoo.conf` | Nginx 站点配置（80；屏蔽仓库与开发目录，静态资源缓存策略） |
| `install.sh` | 在服务器上以 root 执行：装 Nginx → 发布静态文件 → 写配置 → 装快照同步 → 自检 |
| `sync-news.sh` | 每 5 分钟把 GitHub Pages 的 `assets/data/news-live.json` 同步到本机（失败保留旧快照） |

## 首次部署步骤（新服务器）

1. 腾讯云轻量应用服务器防火墙放行入站：`Linux 登录 (22)`、`HTTP (80)`、`HTTPS (443)`（注意「防火墙模板」需应用到实例）。
2. 本地打包并上传站点文件到服务器 `/tmp/jisoo-site`（只传前台文件：根目录 HTML + `assets/` + `robots.txt` + `sitemap.xml` + `deploy/`）。
3. 服务器上执行：
   ```bash
   cd /tmp/jisoo-site/deploy
   sudo bash install.sh jisooforever.click /tmp/jisoo-site
   ```
4. 域名 `@` 与 `www` 的 A 记录指向服务器公网 IP，然后申请 HTTPS（会写入 443 配置并自动把 80 跳转到 HTTPS）：
   ```bash
   sudo certbot --nginx -d jisooforever.click -d www.jisooforever.click --redirect
   sudo certbot renew --dry-run
   ```

## 更新站点

- 站点有改动时：本地重新打包上传 → 解压覆盖 `/tmp/jisoo-site` → 再次执行 `install.sh`（`rsync --delete` 会同步删除旧文件）。注意 `install.sh` 会重写 `/etc/nginx/sites-available/jisoo.conf`（**会覆盖 certbot 添加的 443/证书配置**），更新后需要重新执行一次 `sudo certbot --nginx -d jisooforever.click -d www.jisooforever.click --redirect`；或者只覆盖 `/var/www/jisoo` 里的文件，不动 Nginx 配置。
- 日常动态不需要动服务器：云端审核发布后，页面自动从 Supabase 读取；静态快照由服务器 cron 每 5 分钟同步。

## 常用检查

```bash
systemctl status nginx
tail -n 20 /var/log/jisoo-sync-news.log
curl -sI https://jisooforever.click/ | head -3
sudo certbot certificates
```
