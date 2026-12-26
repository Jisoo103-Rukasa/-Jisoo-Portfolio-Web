# 阿里云 ECS 部署说明（静态站点镜像）

> 架构：**云服务器只托管静态页面**（HTML / CSS / JS / 图片 / 音频 / 字体）。
> 动态采集系统不做任何迁移：Supabase 数据库 + `collect-news` Edge Function + 每 5 分钟 `pg_cron` + Gemini 翻译仍在 Supabase 云端；GitHub Actions 每 30 分钟更新静态快照；`admin-news.html` 仍直连 Supabase 登录审核。前端浏览器直连 Supabase 读取已发布动态，失败时回退到静态快照（服务器每 5 分钟从 GitHub Pages 同步一次）。

## 目录

| 文件 | 作用 |
| --- | --- |
| `nginx-jisoo.conf` | Nginx 站点配置（80 / 8080，屏蔽仓库与开发目录，静态资源缓存策略） |
| `install.sh` | 在服务器上以 root 执行：装 Nginx → 发布静态文件 → 写配置 → 装快照同步 → 自检 |
| `sync-news.sh` | 每 5 分钟把 GitHub Pages 的 `assets/data/news-live.json` 同步到本机（失败保留旧快照） |

## 部署步骤

1. 本地上传站点文件到服务器 `/tmp/jisoo-site`（只传前台文件：9 个 HTML + `admin-news.html` + `assets/` + `deploy/`）。
2. 服务器上执行：
   ```bash
   cd /tmp/jisoo-site/deploy
   bash install.sh 你的域名 /tmp/jisoo-site
   ```
3. 阿里云安全组放行 `22 / 80 / 8080`；域名添加 A 记录指向服务器公网 IP。
4. 中国大陆服务器绑定域名走 80/443 需要 ICP 备案；备案完成前可用 `http://公网IP:8080` 或 `http://域名:8080` 访问。
5. 备案通过后可申请 HTTPS：
   ```bash
   apt-get install -y certbot python3-certbot-nginx
   certbot --nginx -d 你的域名
   ```

## 更新站点

- 站点有改动时：本地重新打包上传 → 再次执行 `install.sh`（`rsync --delete` 会同步删除旧文件）。
- 日常动态不需要动服务器：云端审核发布后，页面自动从 Supabase 读取；静态快照由服务器 cron 每 5 分钟同步。

## 常用检查

```bash
systemctl status nginx
tail -n 20 /var/log/jisoo-sync-news.log
curl -sI http://127.0.0.1/ | head -3
```
