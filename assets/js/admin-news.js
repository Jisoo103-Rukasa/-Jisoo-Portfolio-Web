/* =========================================================
   JISOO ARCHIVE V1.2 — 动态审核后台（admin-news.html）
   · 登录：Supabase Auth 邮箱 + 密码（REST，无第三方依赖）
   · 读取/写入：只调用数据库 RPC（news_admin_list / news_admin_update /
     news_admin_logs / news_admin_sources），全部在服务端校验 is_news_admin()；
     前端隐藏按钮只是体验，不是权限。
   · 手动采集：POST Edge Function collect-news（Authorization: 管理员 JWT）
   ========================================================= */
(() => {
  'use strict';
  const CFG = window.JISOO_NEWS || {};
  const SESSION_KEY = 'jisoo_admin_session_v1';
  const CATS = ['官方公告', '社交媒体', '音乐', '影视', '时尚', '舞台', '综艺', '荣誉', '公开行程'];
  const STATUS_LABEL = { pending: '待审核', published: '已发布', rejected: '已拒绝', archived: '已归档' };
  const VERIFY_LABEL = { official: '官方发布', verified: '已核实', reported: '媒体报道', unverified: '待核实' };
  const ACT_LABEL = { save: '已保存修改', approve: '已通过并发布', reject: '已拒绝', archive: '已归档', restore: '已退回待审核', feature: '已置顶', unfeature: '已取消置顶' };
  const AI_VERDICT_LABEL = { approve: 'AI 审核通过', reject: 'AI 审核拒绝', review: 'AI 转人工审核' };

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const esc = (v = '') => String(v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const base = () => String((CFG.supabase && CFG.supabase.url) || '').replace(/\/+$/, '');
  const anonKey = () => (CFG.supabase && CFG.supabase.anonKey) || '';
  const pad2 = (n) => String(n).padStart(2, '0');

  const state = { session: null, view: 'list', status: 'pending', items: [], logs: [], sources: [], run: null, loading: false, gbStatus: 'pending', gbItems: [], gbMeta: null };

  function fmt(v) {
    const ms = Date.parse(v || '');
    if (!ms) return '—';
    const d = new Date(ms + 8 * 3600000);
    return `${d.getUTCFullYear()}.${pad2(d.getUTCMonth() + 1)}.${pad2(d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
  }
  function toast(text, isErr) {
    const t = $('#admToast');
    if (!t) return;
    t.textContent = text;
    t.classList.toggle('is-error', !!isErr);
    t.classList.add('is-show');
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => t.classList.remove('is-show'), 2800);
  }
  function msg(text, type) {
    const m = $('#admMsg');
    if (!m) return;
    m.textContent = text || '';
    m.className = 'adm-msg' + (type ? ' is-' + type : '');
  }

  function friendly(err) {
    const m = String((err && err.message) || err || '');
    if (/forbidden/i.test(m)) return '当前账号没有审核权限：请让站长把你的邮箱加入 news_admins 表。';
    if (/session_expired|JWT expired|invalid JWT|Invalid Refresh Token|refresh_token/i.test(m)) return '登录已过期，请重新登录。';
    if (/Failed to fetch|NetworkError|Load failed|Network request failed/i.test(m)) return '网络请求失败：请检查网络，或确认 Supabase 项目是否正常。';
    if (/Function not found|Requested function was not found|404/i.test(m)) return 'Edge Function 尚未部署：请先执行 supabase functions deploy collect-news。';
    if (/does not exist|PGRST202|Could not find the function|schema/i.test(m)) return '数据库还不完整：请先在 Supabase SQL Editor 执行 supabase/schema.sql。';
    if (/Invalid login credentials/i.test(m)) return '邮箱或密码不正确。';
    if (/Email not confirmed/i.test(m)) return '该邮箱尚未完成验证：请在 Supabase Authentication / Users 中确认该用户。';
    return m || '操作失败';
  }

  /* ---------- session ---------- */
  function readSession() {
    try { const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); return s && s.access_token ? s : null; } catch (e) { return null; }
  }
  function saveSession(s) {
    state.session = s;
    try { if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s)); else localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
  }
  function authHeaders(auth) {
    const h = { apikey: anonKey(), Accept: 'application/json' };
    if (auth !== false && state.session && state.session.access_token) h.Authorization = 'Bearer ' + state.session.access_token;
    return h;
  }
  async function parse(res) {
    let data = null;
    const text = await res.text();
    if (text) { try { data = JSON.parse(text); } catch (e) { data = { message: text }; } }
    if (!res.ok) {
      const err = new Error((data && (data.message || data.msg || data.error_description || data.error || data.hint)) || ('HTTP ' + res.status));
      err.status = res.status;
      throw err;
    }
    return data;
  }
  async function refreshSession() {
    const s = state.session;
    if (!s || !s.refresh_token) throw new Error('session_expired');
    const res = await fetch(`${base()}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: anonKey(), 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
    const data = await parse(res);
    saveSession({ access_token: data.access_token, refresh_token: data.refresh_token || s.refresh_token, expires_at: Date.now() + (data.expires_in || 3600) * 1000, email: (data.user && data.user.email) || s.email });
    return state.session;
  }
  async function ensureFresh() {
    const s = state.session;
    if (!s) throw new Error('session_expired');
    if (s.expires_at && s.expires_at - Date.now() < 60000) { try { await refreshSession(); } catch (e) { /* api() will retry and surface */ } }
  }
  async function api(path, opts = {}, retry = true) {
    await ensureFresh();
    const res = await fetch(base() + path, Object.assign({}, opts, { headers: Object.assign(authHeaders(), opts.headers || {}) }));
    if (res.status === 401 && retry && state.session && state.session.refresh_token) {
      try { await refreshSession(); } catch (e) { saveSession(null); throw new Error('session_expired'); }
      return api(path, opts, false);
    }
    return parse(res);
  }
  const rpc = (name, args) => api('/rest/v1/rpc/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });

  async function signIn(email, password) {
    const res = await fetch(`${base()}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: anonKey(), 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    const data = await parse(res);
    if (!data || !data.access_token) throw new Error('login_failed');
    saveSession({ access_token: data.access_token, refresh_token: data.refresh_token || '', expires_at: Date.now() + (data.expires_in || 3600) * 1000, email: (data.user && data.user.email) || email });
  }
  async function signOut() {
    const prev = state.session;
    // 先在本地立即退出并回到登录页，再通知服务端吊销会话（网络慢也不影响退出体验）
    saveSession(null);
    state.items = []; state.logs = []; state.sources = [];
    state.gbItems = []; state.gbMeta = null;
    const box = $('#admRunResult'); if (box) box.hidden = true;
    msg('');
    showLogin();
    if (prev && prev.access_token) {
      try { await fetch(`${base()}/auth/v1/logout`, { method: 'POST', headers: { apikey: anonKey(), Authorization: 'Bearer ' + prev.access_token, 'Content-Type': 'application/json' } }); } catch (e) { /* ignore */ }
    }
  }

  /* ---------- views ---------- */
  function showLogin() {
    $('#admBoot').hidden = true;
    $('#admMain').hidden = true;
    $('#admUser').hidden = true;
    $('#admLogin').hidden = false;
  }
  function showApp() {
    $('#admBoot').hidden = true;
    $('#admLogin').hidden = true;
    $('#admMain').hidden = false;
    $('#admUser').hidden = false;
    $('#admEmail').textContent = (state.session && state.session.email) || '';
  }
  function syncPanels() {
    $('#admList').hidden = state.view !== 'list';
    const ov = $('#admOverview');
    if (ov) ov.hidden = state.view !== 'overview';
    const gb = $('#admGuestbook');
    if (gb) gb.hidden = state.view !== 'guestbook';
    $('#admLogs').hidden = state.view !== 'logs';
    $('#admSources').hidden = state.view !== 'sources';
  }

  async function enterApp() {
    try {
      const sources = await rpc(CFG.rpc.adminSources, {});
      state.sources = Array.isArray(sources) ? sources : [];
    } catch (err) {
      saveSession(null);
      showLogin();
      const m = $('#admLoginMsg');
      m.textContent = friendly(err);
      m.className = 'adm-msg is-error';
      return;
    }
    showApp();
    await loadView();
  }

  async function loadView() {
    syncPanels();
    if (state.view === 'list') return loadList();
    if (state.view === 'overview') return loadOverview();
    if (state.view === 'guestbook') return loadGuestbook();
    if (state.view === 'logs') return loadLogs();
    if (state.view === 'sources') { renderSources(); return; }
  }

  /* ---------- 留言审核（先审后发：待审核 / 已公开 / 已拒绝 / 已归档） ---------- */
  const GB_STATUS_LABEL = { pending: '待审核', published: '已公开', rejected: '已拒绝', archived: '已归档' };
  const GB_AI_LABEL = { approve: 'AI 建议通过', reject: 'AI 建议拒绝', review: 'AI 建议人工复核' };

  async function loadGuestbook() {
    const box = $('#admGuestbook');
    if (!box) return;
    msg('正在读取留言…');
    box.innerHTML = '<div class="adm-empty">正在读取留言…</div>';
    try {
      const [meta, rows] = await Promise.all([
        rpc(CFG.rpc.gbAdminMeta || 'guestbook_admin_meta', {}),
        rpc(CFG.rpc.gbAdminList || 'guestbook_admin_list', { p_status: state.gbStatus === 'all' ? null : state.gbStatus, p_limit: 200, p_offset: 0 })
      ]);
      state.gbMeta = meta || null;
      state.gbItems = Array.isArray(rows) ? rows : [];
      renderGuestbook();
      msg(`留言审核：当前视图 ${state.gbItems.length} 条`, 'ok');
    } catch (err) {
      const text = friendly(err);
      box.innerHTML = `<div class="adm-empty">${esc(text)}</div>`;
      msg(text, 'error');
      if (/没有审核权限|登录已过期/.test(text)) { saveSession(null); showLogin(); }
    }
  }

  function gbCardHTML(n) {
    const st = n.status || 'pending';
    const ai = n.ai_verdict || '';
    const badges = [
      `<span class="adm-badge adm-badge--${esc(st)}">${GB_STATUS_LABEL[st] || esc(st)}</span>`,
      ai ? `<span class="adm-badge adm-badge--verify">${esc(GB_AI_LABEL[ai] || ai)}</span>` : '',
      `<span>提交：${esc(fmt(n.created_at))} 北京</span>`,
      n.reviewed_at ? `<span>审核：${esc(fmt(n.reviewed_at))}${n.reviewed_by ? ' · ' + esc(n.reviewed_by) : ''}</span>` : '',
      `<span>点赞 ${Number(n.likes) || 0}</span>`
    ].join('');
    const aiLine = (n.ai_reason || n.ai_model) ? `<p class="adm-gb-ai"><b>机器审核：</b>${esc(n.ai_reason || '—')}${n.ai_model ? `（模型 ${esc(n.ai_model)}）` : ''}</p>` : '';
    const noteLine = n.review_note ? `<p class="adm-gb-ai"><b>人工备注：</b>${esc(n.review_note)}</p>` : '';
    const acts = [];
    if (st !== 'published') acts.push('<button class="adm-btn adm-btn--ok adm-btn--sm" data-gb-act="published" type="button">通过并公开</button>');
    if (st !== 'rejected') acts.push('<button class="adm-btn adm-btn--danger adm-btn--sm" data-gb-act="rejected" type="button">拒绝</button>');
    if (st !== 'archived') acts.push('<button class="adm-btn adm-btn--ghost adm-btn--sm" data-gb-act="archived" type="button">归档</button>');
    if (st !== 'pending') acts.push('<button class="adm-btn adm-btn--ghost adm-btn--sm" data-gb-act="pending" type="button">退回待审核</button>');
    return `<article class="adm-gb-card${st === 'pending' ? ' is-review' : ''}" data-gb-id="${esc(n.id)}">
      <div class="adm-card-top">${badges}</div>
      <div class="adm-gb-who"><span aria-hidden="true">${esc(n.stamp || '🌸')}</span><b>${esc(n.name || '匿名')}</b></div>
      <div class="adm-gb-body">${esc(n.body || '')}</div>
      ${aiLine}${noteLine}
      <div class="adm-card-actions">
        <input class="adm-note f-gb-note" type="text" placeholder="审核备注（只写入后台，可留空）" maxlength="200">
        ${acts.join('')}
      </div>
    </article>`;
  }

  function renderGuestbook() {
    const box = $('#admGuestbook');
    if (!box) return;
    const counts = (state.gbMeta && state.gbMeta.counts) || {};
    const ai = (state.gbMeta && state.gbMeta.ai) || {};
    const filters = [['pending', '待审核'], ['published', '已公开'], ['rejected', '已拒绝'], ['archived', '已归档'], ['all', '全部']]
      .map(([k, label]) => {
        const n = k === 'all' ? counts.total : counts[k];
        return `<button type="button" data-gb-filter="${k}" class="${state.gbStatus === k ? 'is-active' : ''}">${label}${n != null ? ' ' + n : ''}</button>`;
      }).join('');
    const stats = `共 <b>${counts.total || 0}</b> 条 · 待审核 <b>${counts.pending || 0}</b> · 已公开 <b>${counts.published || 0}</b> · 已拒绝 <b>${counts.rejected || 0}</b>`
      + (ai.auto_published || ai.auto_rejected ? ` · AI 自动通过 ${ai.auto_published || 0} / 自动拒绝 ${ai.auto_rejected || 0}` : '')
      + (ai.flagged ? ` · AI 标记待复核 ${ai.flagged}` : '')
      + (ai.model ? ` · 模型 ${esc(ai.model)}` : '');
    const list = state.gbItems.length ? state.gbItems.map(gbCardHTML).join('')
      : `<div class="adm-empty">${state.gbStatus === 'pending' ? '目前没有待审核的留言。访客提交留言后会先出现在这里；机器审核拿不准的会留给人工复核，明确违规的会被自动拒绝。' : '这个状态下暂时没有留言。'}</div>`;
    box.innerHTML = `<div class="adm-gb-head">
        <div class="adm-gb-stats">${stats}</div>
        <div class="adm-gb-filters">${filters}</div>
        <button class="adm-btn adm-btn--ghost adm-btn--sm" id="admGbAi" type="button">AI 重新审核待审核留言</button>
      </div>${list}`;
  }

  async function onGuestbookClick(event) {
    const filter = event.target.closest('[data-gb-filter]');
    if (filter) { state.gbStatus = filter.dataset.gbFilter; await loadGuestbook(); return; }
    if (event.target.closest('#admGbAi')) { runGbModerate(); return; }
    const btn = event.target.closest('[data-gb-act]');
    if (!btn) return;
    const card = btn.closest('[data-gb-id]');
    if (!card) return;
    const id = card.dataset.gbId;
    const status = btn.dataset.gbAct;
    const noteEl = $('.f-gb-note', card);
    const note = noteEl && noteEl.value.trim() ? noteEl.value.trim() : null;
    if (status === 'published' && !window.confirm('通过并公开这条留言？\n通过后所有访客都能在留言墙看到。')) return;
    if (status === 'rejected' && !window.confirm('拒绝这条留言？\n拒绝后不会公开展示，留言者本机会看到「未通过审核」。')) return;
    btn.disabled = true;
    try {
      await rpc(CFG.rpc.gbAdminUpdate || 'guestbook_admin_update', { p_id: id, p_status: status, p_note: note });
      toast({ published: '已通过并公开', rejected: '已拒绝', archived: '已归档', pending: '已退回待审核' }[status] || '操作成功');
      await loadGuestbook();
    } catch (err) {
      const text = friendly(err);
      toast(text, true);
      if (/没有审核权限|登录已过期/.test(text)) { saveSession(null); showLogin(); }
    }
    btn.disabled = false;
  }

  async function runGbModerate() {
    const url = CFG.gbFunctionUrl || String(CFG.functionUrl || '').replace(/collect-news$/, 'moderate-guestbook');
    const btn = $('#admGbAi');
    if (btn) btn.disabled = true;
    msg('正在调用 AI 审核待审核留言…');
    try {
      await ensureFresh();
      const res = await fetch(url, { method: 'POST', headers: Object.assign(authHeaders(), { 'Content-Type': 'application/json' }), body: JSON.stringify({ mode: 'force', limit: 10 }) });
      const data = await parse(res);
      toast(`AI 审核完成：检查 ${data.checked || 0} 条，通过 ${data.approved || 0}，拒绝 ${data.rejected || 0}，需人工 ${data.flagged || 0}`, !!data.failed);
      await loadGuestbook();
    } catch (err) {
      const text = friendly(err);
      toast(text, true);
      msg(text, 'error');
    }
    if (btn) btn.disabled = false;
  }

  /* ---------- overview（运行状态：采集通道 / 检查与发布时间 / 来源失败统计 / 定时任务） ---------- */
  async function loadOverview() {
    const box = $('#admOverview');
    if (!box) return;
    msg('正在读取运行状态…');
    box.innerHTML = '<div class="adm-empty">正在读取运行状态…</div>';
    let meta = null;
    let metaErr = '';
    if (CFG.rpc && CFG.rpc.adminMeta) {
      try { meta = await rpc(CFG.rpc.adminMeta, {}); } catch (err) { metaErr = friendly(err); }
    }
    if (meta) {
      try {
        const logs = await rpc(CFG.rpc.adminLogs, { p_limit: 10 });
        state.logs = Array.isArray(logs) ? logs : [];
      } catch (err) { state.logs = []; }
    } else {
      // 兼容：news_admin_meta 尚未创建时，用 sources + logs + list 拼出降级视图
      try {
        const [srcs, logs, all] = await Promise.all([
          rpc(CFG.rpc.adminSources, {}),
          rpc(CFG.rpc.adminLogs, { p_limit: 10 }),
          rpc(CFG.rpc.adminList, { p_status: null, p_limit: 300, p_offset: 0 })
        ]);
        state.sources = Array.isArray(srcs) ? srcs : [];
        state.logs = Array.isArray(logs) ? logs : [];
        const items = Array.isArray(all) ? all : [];
        const pub = items.filter((x) => x.publish_status === 'published');
        const maxOf = (arr, k) => arr.reduce((m, x) => Math.max(m, Date.parse(x[k] || '') || 0), 0);
        const iso = (ms) => (ms ? new Date(ms).toISOString() : null);
        meta = {
          fallback: true,
          last_checked_at: iso(maxOf(state.sources, 'last_checked_at')),
          last_scheduled_check_at: null,
          last_published_at: iso(maxOf(pub, 'published_at')),
          last_reviewed_at: iso(maxOf(pub, 'reviewed_at')),
          last_fetched_at: iso(maxOf(items, 'fetched_at')),
          last_updated_at: iso(maxOf(items, 'updated_at')),
          counts: {
            published: pub.length,
            pending: items.filter((x) => x.publish_status === 'pending').length,
            rejected: items.filter((x) => x.publish_status === 'rejected').length,
            archived: items.filter((x) => x.publish_status === 'archived').length
          },
          sources: state.sources,
          cron: [],
          ai: {
            translated: items.filter((x) => x.translation_status === 'ai').length,
            manual: items.filter((x) => x.translation_status === 'manual').length,
            fallback_pending: items.filter((x) => x.publish_status === 'pending' && x.translation_status === 'fallback').length,
            model: (items.find((x) => x.ai_model) || {}).ai_model || ''
          }
        };
      } catch (err) {
        box.innerHTML = `<div class="adm-empty">${esc(metaErr || friendly(err))}</div>`;
        msg(metaErr || friendly(err), 'error');
        return;
      }
    }
    if (Array.isArray(meta.sources)) state.sources = meta.sources;
    renderOverview(meta, metaErr);
    msg('运行状态已更新', 'ok');
  }
  function renderOverview(m, metaErr) {
    const box = $('#admOverview');
    if (!box) return;
    const sources = Array.isArray(m.sources) ? m.sources : [];
    const enabled = sources.filter((s) => s.enabled).length;
    const autoOn = sources.filter((s) => s.auto_publish).length;
    const failing = sources.filter((s) => s.enabled && s.last_error);
    const counts = m.counts || {};
    const cron = Array.isArray(m.cron) ? m.cron : [];
    const ai = m.ai || {};
    const aiOn = Number(ai.translated || 0) > 0;
    const cards = [
      { label: '采集通道', value: 'Supabase Cron / Edge Function', sub: cron.length ? cron.map((c) => `${c.jobname} · ${c.schedule}${c.active ? '' : '（已停用）'}`).join('；') : '未读取到定时任务（需执行 V1.2.1 迁移）', cls: cron.length ? 'ok' : 'warn' },
      { label: '最近检查（任意来源）', value: fmt(m.last_checked_at), sub: '最近一次定时采集：' + fmt(m.last_scheduled_check_at) },
      { label: '最近内容发布', value: fmt(m.last_published_at), sub: '已发布内容的原文发布时间 published_at' },
      { label: '最近人工审核', value: fmt(m.last_reviewed_at), sub: 'reviewed_at · 最近采集 fetched_at：' + fmt(m.last_fetched_at) },
      { label: '自动发布', value: autoOn ? `${autoOn} 个来源已开启` : '全部关闭', sub: autoOn ? '需同时设置 AUTO_PUBLISH_OFFICIAL=true' : '新内容一律进入待审核', cls: autoOn ? 'warn' : 'off' },
      { label: '已发布', value: `${counts.published || 0} 条`, sub: `待审核 ${counts.pending || 0} · 已拒绝 ${counts.rejected || 0} · 已归档 ${counts.archived || 0}`, cls: 'ok' },
      { label: '启用来源', value: `${enabled} / ${sources.length}`, sub: failing.length ? `${failing.length} 个来源最近一次检查失败` : '启用来源最近一次检查均正常', cls: failing.length ? 'warn' : 'ok' },
      { label: 'AI 翻译', value: aiOn ? `已启用 · ${ai.translated} 条 AI 译文` : '暂无 AI 译文', sub: aiOn ? `模型 ${ai.model || '—'} · 人工改写 ${ai.manual || 0} 条 · 待补译 ${ai.fallback_pending || 0} 条` : '配置 LLM_API_KEY 后新条目自动翻译；可点上方「AI 补译」处理历史条目', cls: aiOn ? 'ok' : 'off' }
    ];
    const srcRows = sources.map((s) => `<tr>
        <td><b>${esc(s.name || s.id)}</b><br><small>${esc(s.id)} · ${esc(s.platform || '')}${s.account ? ' · ' + esc(s.account) : ''}</small></td>
        <td>${s.enabled ? '启用' : '未启用'}</td>
        <td class="num">${s.interval_minutes || 0} 分钟</td>
        <td>${esc(fmt(s.last_checked_at))}</td>
        <td>${esc(fmt(s.last_success_at))}</td>
        <td class="num ${Number(s.failure_count || 0) > 0 ? 'err' : ''}">${Number(s.failure_count || 0) || '—'}</td>
        <td>${esc(fmt(s.last_content_at))}</td>
        <td class="${s.last_error ? 'err' : ''}">${esc(s.last_error || (s.disabled_reason ? '未启用：' + s.disabled_reason : '正常'))}</td>
      </tr>`).join('');
    const logRows = (state.logs || []).slice(0, 10).map((l) => `<tr><td>${esc(fmt(l.started_at))}</td><td>${esc(l.source_id || '')}</td><td>${esc(l.trigger || '')}</td><td>${esc(l.status || '')}</td><td class="num">${l.items_found || 0}</td><td class="num">${l.items_new || 0}</td><td class="num">${l.items_merged || 0}</td><td class="${l.status === 'error' ? 'err' : ''}">${esc(l.message || '')}</td></tr>`).join('');
    box.innerHTML = `
      ${m.fallback ? `<div class="adm-ov-section"><p class="adm-ov-note" style="margin-top:0">提示：数据库函数 <code>news_admin_meta</code> 尚未创建，当前为降级视图；执行 <code>supabase/migrations/20261226_v1.2.1.sql</code> 后可看到定时任务与失败统计。${metaErr ? '（' + esc(metaErr) + '）' : ''}</p></div>` : ''}
      <div class="adm-ov-grid">${cards.map((c) => `<div class="adm-ov-card adm-ov-card--${c.cls || ''}"><b>${esc(c.label)}</b><em>${esc(c.value)}</em><small>${esc(c.sub)}</small></div>`).join('')}</div>
      <div class="adm-ov-section"><h3>来源状态</h3><table><thead><tr><th>来源</th><th>启用</th><th class="num">间隔</th><th>最近检查</th><th>最近成功</th><th class="num">连续失败</th><th>最近内容</th><th>状态 / 错误</th></tr></thead><tbody>${srcRows || '<tr><td colspan="8">暂无来源</td></tr>'}</tbody></table></div>
      <div class="adm-ov-section"><h3>最近 10 次采集日志</h3><table><thead><tr><th>开始时间</th><th>来源</th><th>触发</th><th>状态</th><th class="num">发现</th><th class="num">新增</th><th class="num">合并</th><th>信息</th></tr></thead><tbody>${logRows || '<tr><td colspan="8">暂无日志</td></tr>'}</tbody></table></div>`;
  }

  async function loadList() {
    msg('正在读取列表…');
    try {
      const rows = await rpc(CFG.rpc.adminList, { p_status: state.status === 'all' ? null : state.status, p_limit: 200, p_offset: 0 });
      state.items = Array.isArray(rows) ? rows : [];
      msg(`当前视图共 ${state.items.length} 条`, 'ok');
      renderList();
    } catch (err) {
      state.items = [];
      renderList();
      msg(friendly(err), 'error');
      if (/forbidden|登录已过期/.test(friendly(err))) { saveSession(null); showLogin(); }
    }
  }
  async function loadLogs() {
    msg('正在读取采集日志…');
    try {
      const rows = await rpc(CFG.rpc.adminLogs, { p_limit: 80 });
      state.logs = Array.isArray(rows) ? rows : [];
      msg(`最近 ${state.logs.length} 条采集记录`, 'ok');
      renderLogs();
    } catch (err) { msg(friendly(err), 'error'); $('#admLogs').innerHTML = `<div class="adm-empty">${esc(friendly(err))}</div>`; }
  }
  async function loadSources() {
    try {
      const rows = await rpc(CFG.rpc.adminSources, {});
      state.sources = Array.isArray(rows) ? rows : [];
      msg(`共 ${state.sources.length} 个信息源`, 'ok');
      renderSources();
    } catch (err) { msg(friendly(err), 'error'); }
  }

  /* ---------- list ---------- */
  function cardHTML(it) {
    const st = it.publish_status || 'pending';
    const verify = it.verification_status || 'unverified';
    const catOpts = CATS.map((c) => `<option value="${c}"${c === it.category ? ' selected' : ''}>${c}</option>`).join('');
    const badges = [
      `<span class="adm-badge adm-badge--${esc(st)}">${STATUS_LABEL[st] || esc(st)}</span>`,
      `<span class="adm-badge adm-badge--verify">${VERIFY_LABEL[verify] || esc(verify)}</span>`,
      it.is_featured ? '<span class="adm-badge adm-badge--pin">置顶</span>' : '',
      it.translation_status === 'fallback' ? '<span class="adm-badge adm-badge--warn">原文未翻译 · 发布前请改写摘要</span>' : '',
      it.translation_status === 'ai' ? '<span class="adm-badge adm-badge--verify">AI 翻译</span>' : '',
      it.ai_verdict ? `<span class="adm-badge adm-badge--${it.ai_verdict === 'approve' ? 'published' : (it.ai_verdict === 'reject' ? 'rejected' : 'pending')}">${AI_VERDICT_LABEL[it.ai_verdict] || esc(it.ai_verdict)}</span>` : '',
      `<span>来源：${esc(it.source_id || '—')} · ${esc(it.source_platform || '')}${it.source_account ? ' · ' + esc(it.source_account) : ''}</span>`,
      `<span>发布（原文）：${esc(fmt(it.published_at))} 北京</span>`,
      it.fetched_at ? `<span>采集：${esc(fmt(it.fetched_at))}</span>` : '',
      it.reviewed_at ? `<span>审核：${esc(fmt(it.reviewed_at))}</span>` : '',
      it.updated_at ? `<span>修改：${esc(fmt(it.updated_at))}</span>` : ''
    ].join('');
    const acts = [];
    if (st !== 'published') acts.push('<button class="adm-btn adm-btn--ok adm-btn--sm" data-act="approve" type="button">通过并发布</button>');
    if (st !== 'rejected') acts.push('<button class="adm-btn adm-btn--danger adm-btn--sm" data-act="reject" type="button">拒绝</button>');
    if (st !== 'archived') acts.push('<button class="adm-btn adm-btn--ghost adm-btn--sm" data-act="archive" type="button">归档</button>');
    if (st !== 'pending') acts.push('<button class="adm-btn adm-btn--ghost adm-btn--sm" data-act="restore" type="button">退回待审核</button>');
    acts.push(`<button class="adm-btn adm-btn--ghost adm-btn--sm" data-act="${it.is_featured ? 'unfeature' : 'feature'}" type="button">${it.is_featured ? '取消置顶' : '置顶'}</button>`);
    const orig = String(it.original_text || '');
    const aiLine = (it.ai_verdict || it.ai_reason)
      ? `<p class="adm-ai-line"><b>AI 审核：</b>${esc(it.ai_reason || AI_VERDICT_LABEL[it.ai_verdict] || '—')}${it.ai_moderated_at ? ` · ${esc(fmt(it.ai_moderated_at))}` : ''}</p>`
      : '';
    return `<article class="adm-card${it.is_featured ? ' is-featured' : ''}" data-id="${esc(it.id)}">
      <div class="adm-card-top">${badges}</div>
      <div class="adm-card-orig">
        <b>原文</b><a href="${esc(it.source_url || '#')}" target="_blank" rel="noopener noreferrer">${esc(it.original_title || it.source_url || '（无原文链接）')}</a>
        ${orig ? `<p>${esc(orig.slice(0, 260))}${orig.length > 260 ? '…' : ''}</p>` : ''}
      </div>
      ${aiLine}
      <label class="adm-field">中文标题<input class="f-title" type="text" value="${esc(it.title_zh || it.original_title || '')}" maxlength="180"></label>
      <label class="adm-field">中文摘要<textarea class="f-summary" maxlength="1000">${esc(it.summary_zh || '')}</textarea></label>
      <div class="adm-row2">
        <label class="adm-field">分类<select class="f-cat">${catOpts}</select></label>
        <label class="adm-field">审核备注（只写入审核日志，可留空）<input class="f-note" type="text" placeholder="例如：已核对官网原文 / 与另一来源合并" maxlength="200"></label>
      </div>
      <div class="adm-card-actions">
        <button class="adm-btn adm-btn--sm" data-act="save" type="button">保存修改</button>
        ${acts.join('')}
      </div>
    </article>`;
  }
  function renderList() {
    const box = $('#admList');
    if (!box) return;
    if (!state.items.length) {
      const hint = state.status === 'pending'
        ? '目前没有待审核的动态。新的采集结果入库后会出现在这里；也可以点上方「立即采集」手动触发。'
        : '这个状态下暂时没有动态。';
      box.innerHTML = `<div class="adm-empty">${hint}</div>`;
      return;
    }
    box.innerHTML = state.items.map(cardHTML).join('');
  }

  async function onListClick(event) {
    const btn = event.target.closest('[data-act]');
    if (!btn) return;
    const card = btn.closest('.adm-card');
    if (!card) return;
    const id = card.dataset.id;
    const act = btn.dataset.act;
    const item = state.items.find((x) => x.id === id);
    if (!item) return;
    const title = $('.f-title', card).value.trim();
    const summary = $('.f-summary', card).value.trim();
    const category = $('.f-cat', card).value;
    const note = $('.f-note', card).value.trim() || null;

    if ((act === 'save' || act === 'approve') && !title) { toast('请先填写中文标题', true); $('.f-title', card).focus(); return; }
    if (act === 'approve' && !window.confirm('通过并发布这条动态？\n发布后会立即出现在动态页与首页。')) return;
    if (act === 'reject' && !window.confirm('拒绝这条动态？\n拒绝后不会出现在前台，可在「已拒绝」里恢复。')) return;
    if (act === 'archive' && !window.confirm('归档这条动态？\n归档后不会出现在前台。')) return;

    const args = { p_id: id };
    if (act === 'save' || act === 'approve') {
      args.p_title_zh = title;
      args.p_summary_zh = summary || null;
      args.p_category = category;
    }
    if (act === 'approve') args.p_publish_status = 'published';
    if (act === 'reject') args.p_publish_status = 'rejected';
    if (act === 'archive') args.p_publish_status = 'archived';
    if (act === 'restore') args.p_publish_status = 'pending';
    if (act === 'feature') args.p_is_featured = true;
    if (act === 'unfeature') args.p_is_featured = false;
    if (note) args.p_note = note;

    btn.disabled = true;
    try {
      const row = await rpc(CFG.rpc.adminUpdate, args);
      if (row && row.id) {
        state.items = state.items.map((x) => (x.id === id ? Object.assign({}, x, row) : x));
        if (state.status !== 'all' && row.publish_status !== state.status) state.items = state.items.filter((x) => x.id !== id);
      }
      renderList();
      toast(ACT_LABEL[act] || '操作成功');
      msg(`当前视图共 ${state.items.length} 条`, 'ok');
    } catch (err) {
      const text = friendly(err);
      toast(text, true);
      if (/没有审核权限|登录已过期/.test(text)) { saveSession(null); showLogin(); const m = $('#admLoginMsg'); m.textContent = text; m.className = 'adm-msg is-error'; }
    }
    btn.disabled = false;
  }

  /* ---------- logs & sources ---------- */
  function renderLogs() {
    const box = $('#admLogs');
    if (!box) return;
    if (!state.logs.length) { box.innerHTML = '<div class="adm-empty">还没有采集日志。部署 Edge Function 或运行 GitHub Actions 采集后会出现记录。</div>'; return; }
    box.innerHTML = `<table><thead><tr><th>开始时间（北京）</th><th>来源</th><th>触发</th><th>状态</th><th class="num">发现</th><th class="num">新增</th><th class="num">合并</th><th class="num">耗时</th><th>信息</th></tr></thead><tbody>${state.logs.map((l) => `<tr><td>${esc(fmt(l.started_at))}</td><td>${esc(l.source_id || '—')}</td><td>${esc(l.trigger || '')}</td><td>${esc(l.status || '')}</td><td class="num">${l.items_found || 0}</td><td class="num">${l.items_new || 0}</td><td class="num">${l.items_merged || 0}</td><td class="num">${l.duration_ms != null ? l.duration_ms + ' ms' : '—'}</td><td class="${l.status === 'error' ? 'err' : ''}">${esc(l.message || '')}</td></tr>`).join('')}</tbody></table>`;
  }
  function renderSources() {
    const box = $('#admSources');
    if (!box) return;
    if (!state.sources.length) { box.innerHTML = '<div class="adm-empty">还没有信息源。请先执行 supabase/schema.sql 里的种子数据。</div>'; return; }
    box.innerHTML = `<table><thead><tr><th>信息源</th><th>平台 / 账号</th><th>启用</th><th>自动发布</th><th class="num">间隔</th><th>最近检查（北京）</th><th>最近成功</th><th class="num">连续失败</th><th>最近内容</th><th>状态 / 错误</th></tr></thead><tbody>${state.sources.map((s) => `<tr><td><b>${esc(s.name || s.id)}</b><br><small>${esc(s.id)} · ${esc(s.source_type || '')}</small></td><td>${esc(s.platform || '')}${s.account ? ' · ' + esc(s.account) : ''}</td><td>${s.enabled ? '是' : '否'}</td><td>${s.auto_publish ? '是' : '否'}</td><td class="num">${s.interval_minutes || 0} 分钟</td><td>${esc(fmt(s.last_checked_at))}</td><td>${esc(fmt(s.last_success_at))}</td><td class="num ${Number(s.failure_count || 0) > 0 ? 'err' : ''}">${Number(s.failure_count || 0) || '—'}</td><td>${esc(fmt(s.last_content_at))}</td><td class="${s.last_error ? 'err' : ''}">${esc(s.last_error || (s.disabled_reason ? '未启用：' + s.disabled_reason : '正常'))}</td></tr>`).join('')}</tbody></table>`;
  }

  /* ---------- manual collect ---------- */
  function renderRun(d) {
    const box = $('#admRunResult');
    if (!box) return;
    box.hidden = false;
    const rows = (d.results || []).map((r) => `<li><b>${esc(r.source_id || '')}</b>：${esc(r.status || '')} · 发现 ${r.items_found || 0} / 新增 ${r.items_new || 0} / 合并 ${r.items_merged || 0}${r.message ? ' · ' + esc(r.message) : ''}</li>`).join('');
    box.innerHTML = `<b>采集结果</b>（${esc(d.mode || '')} · ${esc(d.trigger || '')} · run ${esc(String(d.run_id || '').slice(0, 8))}）：检查 ${d.checked || 0} 个来源，跳过 ${d.skipped || 0} 个，新增 ${d.new || 0} 条，合并 ${d.merged || 0} 条，错误 ${d.errors || 0} 个；自动发布官方内容：${d.auto_publish_official ? '开启' : '关闭'}。${rows ? `<ul>${rows}</ul>` : ''}`;
  }
  async function runCollect(mode) {
    if (mode === 'force' && !window.confirm('强制检查全部启用来源？\n会立即调用 Edge Function 采集，可能需要十几秒，期间请勿关闭页面。')) return;
    const btns = [$('#admRunDue'), $('#admRunForce')];
    btns.forEach((b) => { if (b) b.disabled = true; });
    const box = $('#admRunResult');
    box.hidden = false;
    box.textContent = `正在调用 collect-news（${mode}）…`;
    try {
      await ensureFresh();
      const res = await fetch((CFG.functionUrl || '') + '?mode=' + encodeURIComponent(mode), { method: 'POST', headers: Object.assign(authHeaders(), { 'Content-Type': 'application/json' }), body: JSON.stringify({ mode }) });
      const data = await parse(res);
      state.run = data;
      renderRun(data);
      toast(`采集完成：检查 ${data.checked || 0} 个来源，新增 ${data.new || 0} 条，合并 ${data.merged || 0} 条`, !!data.errors);
      await loadView();
    } catch (err) {
      const text = friendly(err);
      box.innerHTML = `<b>调用失败：</b>${esc(text)}`;
      toast(text, true);
    }
    btns.forEach((b) => { if (b) b.disabled = false; });
  }

  // AI 补译：让 Edge Function 用当前 LLM 配置重新翻译「待审核且未翻译」的历史条目（只改中文标题/摘要/分类，不发布）
  async function runTranslate() {
    if (!window.confirm('用 AI 补译最多 10 条「待审核且未翻译」的动态？\n只改写中文标题 / 摘要 / 分类，不会发布，仍需你审核。')) return;
    const btn = $('#admTranslate');
    const box = $('#admRunResult');
    if (btn) btn.disabled = true;
    if (box) { box.hidden = false; box.textContent = '正在调用 AI 翻译（可能需要 10–40 秒）…'; }
    try {
      await ensureFresh();
      const res = await fetch(CFG.functionUrl, { method: 'POST', headers: Object.assign(authHeaders(), { 'Content-Type': 'application/json' }), body: JSON.stringify({ mode: 'translate', limit: 10 }) });
      const data = await parse(res);
      if (data && data.error === 'llm_not_configured') {
        if (box) box.innerHTML = '<b>调用失败：</b>尚未配置 LLM_API_KEY（Supabase / Edge Functions / Secrets）。';
        toast('尚未配置 LLM_API_KEY', true);
      } else {
        if (box) box.innerHTML = `<b>AI 补译完成</b>：处理 ${data.checked || 0} 条，成功 ${data.translated || 0} 条，失败 / 回退 ${data.failed || 0} 条（模型 ${esc(data.model || '')}）。已翻译条目仍为「待审核」，请逐条确认后发布。`;
        toast(`AI 补译：成功 ${data.translated || 0} / ${data.checked || 0}`, !!data.failed);
        await loadView();
      }
    } catch (err) {
      const text = friendly(err);
      if (box) box.innerHTML = `<b>调用失败：</b>${esc(text)}`;
      toast(text, true);
    }
    if (btn) btn.disabled = false;
  }

  // AI 审核：对「待审核」动态执行关键词规则 + AI 判定（通过自动发布 / 拒绝 / 拿不准或 BLACKPINK 相关留待人工）
  async function runModerate() {
    if (!window.confirm('用 AI 审核最多 10 条「待审核」动态？\n规则：关键词违规直接拒绝；含 BLACKPINK 等关键词或 AI 拿不准的留在后台；其余 AI 通过后直接发布。')) return;
    const btn = $('#admModerate');
    const box = $('#admRunResult');
    if (btn) btn.disabled = true;
    if (box) { box.hidden = false; box.textContent = '正在调用 AI 审核（可能需要 10–40 秒）…'; }
    try {
      await ensureFresh();
      const res = await fetch(CFG.functionUrl, { method: 'POST', headers: Object.assign(authHeaders(), { 'Content-Type': 'application/json' }), body: JSON.stringify({ mode: 'moderate', limit: 10 }) });
      const data = await parse(res);
      if (data && data.error === 'llm_not_configured') {
        if (box) box.innerHTML = '<b>调用失败：</b>尚未配置 LLM_API_KEY（Supabase / Edge Functions / Secrets）。';
        toast('尚未配置 LLM_API_KEY', true);
      } else {
        if (box) box.innerHTML = `<b>AI 审核完成</b>：检查 ${data.checked || 0} 条，通过并发布 ${data.approved || 0} 条，拒绝 ${data.rejected || 0} 条，留待人工 ${data.flagged || 0} 条，失败 ${data.failed || 0} 条（模型 ${esc(data.model || '')}）。`;
        toast(`AI 审核：通过 ${data.approved || 0} · 拒绝 ${data.rejected || 0} · 人工 ${data.flagged || 0}`, !!data.failed);
        await loadView();
      }
    } catch (err) {
      const text = friendly(err);
      if (box) box.innerHTML = `<b>调用失败：</b>${esc(text)}`;
      toast(text, true);
    }
    if (btn) btn.disabled = false;
  }

  /* ---------- events & boot ---------- */
  async function onLogin(event) {
    event.preventDefault();
    const email = $('#admLoginEmail').value.trim();
    const pass = $('#admLoginPass').value;
    const m = $('#admLoginMsg');
    m.textContent = '';
    m.className = 'adm-msg';
    if (!email || !pass) { m.textContent = '请填写邮箱与密码。'; m.className = 'adm-msg is-error'; return; }
    const btn = $('#admLoginBtn');
    btn.disabled = true;
    btn.textContent = '登录中…';
    try {
      await signIn(email, pass);
      $('#admLoginPass').value = '';
      await enterApp();
    } catch (err) {
      m.textContent = friendly(err);
      m.className = 'adm-msg is-error';
    }
    btn.disabled = false;
    btn.textContent = '登录';
  }

  function init() {
    $('#admLoginForm').addEventListener('submit', onLogin);
    $('#admLogout').addEventListener('click', signOut);
    $('#admReload').addEventListener('click', () => loadView());
    $('#admRunDue').addEventListener('click', () => runCollect('due'));
    $('#admRunForce').addEventListener('click', () => runCollect('force'));
    const trBtn = $('#admTranslate');
    if (trBtn) trBtn.addEventListener('click', runTranslate);
    const modBtn = $('#admModerate');
    if (modBtn) modBtn.addEventListener('click', runModerate);
    $('#admList').addEventListener('click', onListClick);
    const gbBox = $('#admGuestbook');
    if (gbBox) gbBox.addEventListener('click', onGuestbookClick);
    $('#admTabs').addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-view]');
      if (!btn) return;
      state.view = btn.dataset.view;
      if (btn.dataset.status) state.status = btn.dataset.status;
      $$('#admTabs button').forEach((b) => b.classList.toggle('is-active', b === btn));
      msg('');
      loadView();
    });
  }

  async function boot() {
    init();
    const s = readSession();
    if (s && s.access_token) {
      state.session = s;
      await enterApp();
    } else {
      showLogin();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
