#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 Supabase 的 MV 播放量追踪数据导出为本站静态快照 /var/www/jisoo/assets/data/mv-track.json。
服务器每 10 分钟跑一次（/etc/cron.d/jisoo-mv-track），前端优先读这份同源 JSON，读不到再回退 Supabase 直连。
只使用公开的 anon key，只读四张公开表：mv_videos / mv_daily / mv_monthly / mv_snapshots。"""
import json
import os
import sys
import time
import urllib.request

BASE = 'https://gvjfefmgdxfmfcgjarcf.supabase.co/rest/v1'
KEY = 'sb_publishable_ktjV_H_JqlLRk4iW7mg4hA_SS7hZx54'
TARGET = '/var/www/jisoo/assets/data/mv-track.json'
TMP = '/var/www/jisoo/assets/data/.mv-track.json.tmp'

QUERIES = {
    'videos': 'mv_videos?select=*&enabled=eq.true&order=sort',
    'daily': 'mv_daily?select=video_id,date,delta,total,kind,source&order=date.asc',
    'monthly': 'mv_monthly?select=video_id,month,views,kind,source&order=month.asc',
    'snapshots': 'mv_snapshots?select=video_id,captured_at,views,source&order=captured_at.asc',
}


def get(q):
    req = urllib.request.Request(BASE + '/' + q, headers={
        'apikey': KEY,
        'Authorization': 'Bearer ' + KEY,
        'Accept': 'application/json',
        'User-Agent': 'jisoo-mv-track-sync/1.0',
    })
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode('utf-8'))


def main():
    data = {'updated_at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}
    for k, q in QUERIES.items():
        data[k] = get(q)
    if not isinstance(data.get('videos'), list) or not data['videos']:
        print(time.strftime('%F %T'), 'skip: empty videos')
        return 1
    os.makedirs(os.path.dirname(TARGET), exist_ok=True)
    with open(TMP, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    os.chmod(TMP, 0o644)
    os.replace(TMP, TARGET)
    print(time.strftime('%F %T'), 'ok', os.path.getsize(TARGET), 'bytes',
          'videos=%d daily=%d monthly=%d snapshots=%d' % (
              len(data['videos']), len(data['daily']), len(data['monthly']), len(data['snapshots'])))
    return 0


if __name__ == '__main__':
    sys.exit(main())
