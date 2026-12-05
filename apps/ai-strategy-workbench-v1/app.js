import {
  CATEGORIES,
  STATUSES,
  PRIORITIES,
  SYSTEM_PROMPTS,
  QUICK_QUESTIONS,
  LocalWorkbenchAdapter,
  getTodayStr
} from './adapter.js';

const adapter = new LocalWorkbenchAdapter();

const state = {
  items: [],
  memories: [],
  rules: [],
  timeLogs: [],
  models: [],
  ghSignals: null,
  activeTab: 'overview',
  simMode: 'normal', // normal | empty | error | forbidden | quota
  filterStatus: '全部',
  filterCategory: '全部',
  filterPriority: '全部',
  search: '',
  selectedModel: 'local-rule-engine',
  currentRole: 'general',
  chatHistory: [],
  isStreaming: false,
  abortController: null,
  pendingDeleteId: null,
  lastRefreshTime: '--'
};

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showError(msg) {
  $('errorText').textContent = msg;
  $('errorBanner').hidden = false;
}

function hideError() {
  $('errorBanner').hidden = true;
}

function getEffectiveItems() {
  if (state.simMode === 'empty' || state.simMode === 'error' || state.simMode === 'forbidden') {
    return [];
  }
  return state.items;
}

function getFilteredItems() {
  const list = getEffectiveItems();
  const q = state.search.trim().toLowerCase();
  return list.filter((item) => {
    if (state.filterStatus !== '全部' && item.status !== state.filterStatus) return false;
    if (state.filterCategory !== '全部' && item.category !== state.filterCategory) return false;
    if (state.filterPriority !== '全部' && item.priority !== state.filterPriority) return false;
    if (q) {
      const hay = `${item.title} ${item.assignee} ${item.note} ${item.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderGreeting() {
  const now = new Date();
  const h = now.getHours();
  const greet = h < 6 ? '夜深了' : h < 12 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好';
  $('heroGreeting').textContent = `${greet}，当前处于第一步功能验证态`;
  $('heroDate').textContent = `今天是 ${now.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  })} · 数据口径：本地存储样例 + GitHub 只读协作信号`;
}

function renderHeroAndKpis() {
  const list = getEffectiveItems();
  const today = getTodayStr();
  const isBroken = state.simMode === 'error' || state.simMode === 'forbidden';
  const fmt = (n) => (isBroken ? '未知' : String(n));

  const total = list.length;
  const todo = list.filter((x) => x.status === '待处理').length;
  const doing = list.filter((x) => x.status === '进行中').length;
  const done = list.filter((x) => x.status === '已完成').length;
  const high = list.filter((x) => x.priority === '高' && x.status !== '已完成').length;
  const dueToday = list.filter((x) => x.plan_date === today && x.status !== '已完成').length;

  const chips = [
    { label: '全部事项', val: fmt(total), status: '全部' },
    { label: '进行中', val: fmt(doing), status: '进行中' },
    { label: '今日到期', val: fmt(dueToday), status: '全部', todayOnly: true },
    { label: '已完成', val: fmt(done), status: '已完成' }
  ];

  $('heroChips').innerHTML = chips
    .map(
      (c) => `
      <button type="button" class="hero-chip" data-chip-status="${c.status}">
        <span class="hero-chip-label">${escapeHtml(c.label)}</span>
        <span class="hero-chip-val">${escapeHtml(c.val)}</span>
      </button>`
    )
    .join('');

  $('heroChips').querySelectorAll('.hero-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filterStatus = btn.dataset.chipStatus;
      switchTab('board');
      renderAll();
    });
  });

  const kpiDefs = [
    { label: '全部事项', val: fmt(total), sub: '含样例与本地新增', src: 'LocalStorage', rule: '操作即时聚合' },
    { label: '待处理', val: fmt(todo), sub: '尚未启动推进', src: 'LocalStorage', rule: '操作即时聚合' },
    { label: '进行中', val: fmt(doing), sub: '当前在轨推进', src: 'LocalStorage', rule: '操作即时聚合' },
    { label: '已完成', val: fmt(done), sub: total ? `完成率 ${Math.round((done / total) * 100)}%` : '完成率 0%', src: 'LocalStorage', rule: '操作即时聚合' },
    { label: '高优先级未完', val: fmt(high), sub: '需重点盯防', src: 'LocalStorage', rule: '操作即时聚合' },
    { label: '今日到期未完', val: fmt(dueToday), sub: `基准日 ${today}`, src: 'LocalStorage', rule: '操作即时聚合' }
  ];

  $('kpisSection').innerHTML = kpiDefs
    .map(
      (k) => `
      <article class="kpi-card">
        <div class="kpi-label">${escapeHtml(k.label)}</div>
        <div class="kpi-val">${escapeHtml(k.val)}</div>
        <div class="kpi-sub">${escapeHtml(k.sub)}</div>
        <div class="kpi-meta">
          <span>来源：${escapeHtml(k.src)}</span>
          <span>刷新：${escapeHtml(k.rule)} · ${escapeHtml(state.lastRefreshTime)}</span>
        </div>
      </article>`
    )
    .join('');
}

function renderBoardFilters() {
  const list = getEffectiveItems();
  const statusOptions = ['全部', ...STATUSES];
  $('statusTabs').innerHTML = statusOptions
    .map((s) => {
      const count = s === '全部' ? list.length : list.filter((x) => x.status === s).length;
      return `<button type="button" class="seg-tab ${state.filterStatus === s ? 'active' : ''}" data-status="${s}">${escapeHtml(s)} (${count})</button>`;
    })
    .join('');

  $('statusTabs').querySelectorAll('.seg-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filterStatus = btn.dataset.status;
      renderBoardFilters();
      renderCards();
    });
  });

  const dynCats = Array.from(new Set([...CATEGORIES, ...list.map((x) => x.category).filter(Boolean)]));
  $('categoryChips').innerHTML =
    `<span class="chip-label">类别：</span>` +
    ['全部', ...dynCats]
      .map(
        (c) =>
          `<button type="button" class="filter-chip ${state.filterCategory === c ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
      )
      .join('');

  $('categoryChips').querySelectorAll('.filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filterCategory = btn.dataset.cat;
      renderBoardFilters();
      renderCards();
    });
  });

  $('priorityChips').innerHTML =
    `<span class="chip-label">优先级：</span>` +
    ['全部', ...PRIORITIES]
      .map(
        (p) =>
          `<button type="button" class="filter-chip ${state.filterPriority === p ? 'active' : ''}" data-pri="${escapeHtml(p)}">${escapeHtml(p)}</button>`
      )
      .join('');

  $('priorityChips').querySelectorAll('.filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filterPriority = btn.dataset.pri;
      renderBoardFilters();
      renderCards();
    });
  });
}

function renderCards() {
  const container = $('cardList');
  if (state.simMode === 'error') {
    container.innerHTML = `<div class="empty-box"><strong>网络异常态（验收模拟）</strong><span>数据拉取失败，请检查网络连接或点击右上角「刷新」重试。</span></div>`;
    return;
  }
  if (state.simMode === 'forbidden') {
    container.innerHTML = `<div class="empty-box"><strong>无权限态（验收模拟）</strong><span>当前身份未获授权读取该业务数据源，已按边界规则阻断显示。</span></div>`;
    return;
  }

  const filtered = getFilteredItems();
  if (!filtered.length) {
    container.innerHTML = `
      <div class="empty-box">
        <strong>暂无符合条件的事项</strong>
        <span>可清空筛选条件或点击下方按钮新建事项。</span>
        <button type="button" class="btn-primary" id="emptyAddBtn">+ 新建事项</button>
      </div>`;
    $('emptyAddBtn')?.addEventListener('click', () => openModal());
    return;
  }

  container.innerHTML = filtered
    .map((item) => {
      const isDone = item.status === '已完成';
      const statusCls = isDone ? 'status-done' : item.status === '进行中' ? 'status-doing' : 'status-todo';
      const priCls = item.priority === '高' ? 'pri-high' : '';
      return `
        <article class="item-card ${isDone ? 'is-done' : ''}" data-id="${escapeHtml(item.id)}">
          <div class="item-top">
            <h4 class="item-title">${escapeHtml(item.title)}</h4>
            <div class="badges">
              <span class="badge ${statusCls}">${escapeHtml(item.status)}</span>
              <span class="badge ${priCls}">${escapeHtml(item.priority)}优先级</span>
              <span class="badge">${escapeHtml(item.category)}</span>
            </div>
          </div>
          ${item.note ? `<p class="item-note">${escapeHtml(item.note)}</p>` : ''}
          <div class="item-foot">
            <div class="item-meta">
              <span>负责人：${escapeHtml(item.assignee || '未指派')}</span>
              <span>计划日期：${escapeHtml(item.plan_date || '未知')}</span>
            </div>
            <div class="item-actions">
              <button type="button" class="btn-secondary toggle-btn" data-id="${escapeHtml(item.id)}">${isDone ? '重开' : '完成'}</button>
              <button type="button" class="btn-secondary edit-btn" data-id="${escapeHtml(item.id)}">编辑</button>
              <button type="button" class="btn-danger delete-btn" data-id="${escapeHtml(item.id)}">删除</button>
            </div>
          </div>
        </article>`;
    })
    .join('');

  container.querySelectorAll('.toggle-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = state.items.find((x) => x.id === btn.dataset.id);
      if (!item) return;
      await adapter.updateItem(item.id, { status: item.status === '已完成' ? '待处理' : '已完成' });
      await reloadItems();
    });
  });

  container.querySelectorAll('.edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = state.items.find((x) => x.id === btn.dataset.id);
      if (item) openModal(item);
    });
  });

  container.querySelectorAll('.delete-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.pendingDeleteId = btn.dataset.id;
      const item = state.items.find((x) => x.id === btn.dataset.id);
      $('confirmText').textContent = `确定要删除「${item?.title || ''}」吗？此操作仅影响本地存储数据。`;
      $('confirmModal').hidden = false;
    });
  });
}

function renderTodayTasks() {
  const today = getTodayStr();
  const list = getEffectiveItems().filter((x) => x.plan_date === today);
  $('todayCountBadge').textContent = `${list.length} 项`;
  const container = $('todayList');

  if (!list.length) {
    container.innerHTML = `<div class="empty-box" style="padding:16px;">今日（${escapeHtml(today)}）暂无到期任务</div>`;
    return;
  }

  container.innerHTML = list
    .map(
      (item) => `
      <label class="today-row">
        <input type="checkbox" class="task-check" data-id="${escapeHtml(item.id)}" ${item.status === '已完成' ? 'checked' : ''} />
        <span style="flex:1;${item.status === '已完成' ? 'text-decoration:line-through;color:var(--muted);' : ''}">${escapeHtml(item.title)}</span>
        <span class="badge">${escapeHtml(item.priority)}</span>
      </label>`
    )
    .join('');

  container.querySelectorAll('.task-check').forEach((cb) => {
    cb.addEventListener('change', async () => {
      await adapter.updateItem(cb.dataset.id, { status: cb.checked ? '已完成' : '待处理' });
      await reloadItems();
    });
  });
}

function renderTrendAndSignals() {
  const list = getEffectiveItems();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = `${d.getMonth() + 1}/${d.getDate()}`;
    const count = list.filter((x) => x.plan_date === key).length;
    days.push({ key, label, count });
  }

  const maxCount = Math.max(1, ...days.map((d) => d.count));
  const w = 280;
  const h = 76;
  const padX = 14;
  const padY = 12;
  const pts = days
    .map((d, idx) => {
      const x = padX + (idx * (w - padX * 2)) / (days.length - 1);
      const y = h - padY - (d.count / maxCount) * (h - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const weekDone = list.filter((x) => x.status === '已完成').length;
  const rate = list.length ? Math.round((weekDone / list.length) * 100) : 0;

  $('trendWrap').innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="76" role="img" aria-label="近 7 日事项计划分布折线图">
      <polyline fill="none" stroke="#39d98a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
      ${days
        .map((d, idx) => {
          const x = padX + (idx * (w - padX * 2)) / (days.length - 1);
          const y = h - padY - (d.count / maxCount) * (h - padY * 2);
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#39d98a"><title>${d.label}: ${d.count} 项</title></circle>`;
        })
        .join('')}
    </svg>
    <div class="trend-stats">
      <span>近 7 日窗口总计：${list.length} 项</span>
      <span>当前完成率：${rate}%</span>
    </div>`;

  const sig = state.ghSignals;
  if (!sig) {
    $('ghSignalList').innerHTML = `<div class="gh-item"><span>GitHub 协作信号：加载中...</span></div>`;
    return;
  }
  if (!sig.ok) {
    $('ghSignalList').innerHTML = `<div class="gh-item"><span>GitHub 协作信号：未知（${escapeHtml(sig.error)}）</span><span>${escapeHtml(sig.fetchedAt)}</span></div>`;
    return;
  }
  $('ghSignalList').innerHTML = sig.issues
    .slice(0, 3)
    .map(
      (iss) => `
      <div class="gh-item">
        <a href="${escapeHtml(iss.html_url)}" target="_blank" rel="noopener noreferrer">#${iss.number} ${escapeHtml(iss.title)}</a>
        <span style="color:var(--muted);flex-shrink:0;">评论 ${iss.comments}</span>
      </div>`
    )
    .join('');
}

function renderAI() {
  $('modelSelect').innerHTML = state.models
    .map((m) => `<option value="${escapeHtml(m.id)}" ${m.id === state.selectedModel ? 'selected' : ''}>${escapeHtml(m.name)}</option>`)
    .join('');

  $('roleRow').innerHTML = Object.entries(SYSTEM_PROMPTS)
    .map(
      ([k, v]) =>
        `<button type="button" class="filter-chip ${state.currentRole === k ? 'active' : ''}" data-role="${k}">${escapeHtml(v.label)}</button>`
    )
    .join('');

  $('roleRow').querySelectorAll('.filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.currentRole = btn.dataset.role;
      state.chatHistory = [];
      renderAI();
    });
  });

  $('quickQs').innerHTML = QUICK_QUESTIONS.map(
    (q) => `<button type="button" class="quick-q-btn" data-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`
  ).join('');

  $('quickQs').querySelectorAll('.quick-q-btn').forEach((btn) => {
    btn.addEventListener('click', () => sendChat(btn.dataset.q));
  });

  const log = $('chatLog');
  if (!state.chatHistory.length) {
    const roleDesc = SYSTEM_PROMPTS[state.currentRole]?.desc || '';
    log.innerHTML = `<div class="msg assistant">当前角色：${escapeHtml(SYSTEM_PROMPTS[state.currentRole]?.label)} — ${escapeHtml(roleDesc)}\n提示：当前为本地规则引擎演示，未连接真实大模型。</div>`;
  } else {
    log.innerHTML = state.chatHistory
      .map((m) => `<div class="msg ${m.role === 'user' ? 'user' : 'assistant'}">${escapeHtml(m.text)}</div>`)
      .join('');
    log.scrollTop = log.scrollHeight;
  }

  $('aiSendBtn').textContent = state.isStreaming ? '停止' : '发送';
}

async function sendChat(text) {
  const prompt = String(text || '').trim();
  if (!prompt) return;

  if (state.simMode === 'quota') {
    showError('模型额度受限（quota）：当前处于验收模拟态，请稍后重试或切换模型。');
    return;
  }

  if (state.isStreaming && state.abortController) {
    state.abortController.abort();
    return;
  }

  state.chatHistory.push({ role: 'user', text: prompt });
  const replyMsg = { role: 'assistant', text: '正在分析当前工作台数据...' };
  state.chatHistory.push(replyMsg);
  if (state.chatHistory.length > 8) {
    state.chatHistory = state.chatHistory.slice(-8);
  }

  state.isStreaming = true;
  state.abortController = new AbortController();
  renderAI();

  try {
    await adapter.chatStream({
      model: state.selectedModel,
      role: state.currentRole,
      prompt,
      items: getEffectiveItems(),
      signal: state.abortController.signal,
      onChunk: (partial) => {
        replyMsg.text = partial;
        renderAI();
      }
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      replyMsg.text += '\n[已手动停止生成]';
    } else {
      replyMsg.text = `生成失败：${err.message}`;
    }
  } finally {
    state.isStreaming = false;
    state.abortController = null;
    renderAI();
  }
}

function renderExtSection() {
  $('memoryList').innerHTML = state.memories
    .map(
      (m) => `
      <div class="item-card">
        <div class="item-top">
          <strong>${escapeHtml(m.title)}</strong>
          <span class="badge">${escapeHtml(m.tag)}</span>
        </div>
        <p class="item-note">${escapeHtml(m.content)}</p>
      </div>`
    )
    .join('');

  $('ruleList').innerHTML = state.rules
    .map(
      (r) => `
      <div class="item-card">
        <div class="item-top">
          <strong>${escapeHtml(r.title)}</strong>
          <span class="badge ${r.enabled ? 'status-done' : ''}">${r.enabled ? '已启用' : '已停用'}</span>
        </div>
        <p class="item-note">${escapeHtml(r.schedule)} · ${escapeHtml(r.prompt)}</p>
      </div>`
    )
    .join('');

  $('timeLogList').innerHTML = state.timeLogs.length
    ? state.timeLogs
        .map(
          (l) => `
          <div class="item-card">
            <div class="item-top"><strong>${escapeHtml(l.focus)}</strong><span class="badge">${l.minutes} 分钟</span></div>
            <p class="item-note">${escapeHtml(l.date)} · ${escapeHtml(l.note || '无备注')}</p>
          </div>`
        )
        .join('')
    : `<div class="empty-box" style="padding:14px;">暂无专注时间记录，可点击右上角新增</div>`;
}

function renderCloudCard() {
  const dot = $('cloudDot');
  const title = $('cloudTitle');
  const desc = $('cloudDesc');

  if (state.simMode === 'error' || state.simMode === 'forbidden') {
    dot.className = 'dot err';
    title.textContent = state.simMode === 'error' ? '连接异常（模拟）' : '权限受限（模拟）';
    desc.textContent = '已触发降级保护，未捏造数据。';
    return;
  }

  const ghOk = state.ghSignals?.ok;
  dot.className = ghOk ? 'dot' : 'dot warn';
  title.textContent = ghOk ? '本地持久化 + GitHub 只读已通' : '本地持久化模式';
  desc.textContent = `事项：LocalStorage（非实时云库）｜ GitHub：${ghOk ? `已拉取 ${state.ghSignals.issues.length} 条 Issue` : '离线/未知'}`;
}

function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.top-tab').forEach((el) => {
    el.classList.toggle('active', el.dataset.tab === tab);
  });
  document.querySelectorAll('.nav-item[data-nav]').forEach((el) => {
    el.classList.toggle('active', el.dataset.nav === tab);
  });

  const isExt = tab === 'ext';
  $('mainWorkspaceGrid').hidden = isExt;
  $('extSection').hidden = !isExt;

  if (tab === 'board') $('boardPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (tab === 'ai') $('aiPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function populateModalSelects() {
  $('fCategory').innerHTML = CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('');
  $('fStatus').innerHTML = STATUSES.map((s) => `<option value="${s}">${s}</option>`).join('');
  $('fPriority').innerHTML = PRIORITIES.map((p) => `<option value="${p}">${p}</option>`).join('');
}

function openModal(item = null) {
  $('modalTitle').textContent = item ? '编辑事项' : '新建事项';
  $('editItemId').value = item?.id || '';
  $('fTitle').value = item?.title || '';
  $('fCategory').value = item?.category || '工作';
  $('fStatus').value = item?.status || '待处理';
  $('fPriority').value = item?.priority || '中';
  $('fAssignee').value = item?.assignee || '我';
  $('fPlanDate').value = item?.plan_date || getTodayStr();
  $('fNote').value = item?.note || '';
  $('addModal').hidden = false;
  $('fTitle').focus();
}

function closeModal() {
  $('addModal').hidden = true;
}

function renderAll() {
  renderGreeting();
  renderHeroAndKpis();
  renderBoardFilters();
  renderCards();
  renderTodayTasks();
  renderTrendAndSignals();
  renderAI();
  renderExtSection();
  renderCloudCard();
  $('footerSyncInfo').textContent = `最后刷新：${state.lastRefreshTime}`;
}

async function reloadItems() {
  state.items = await adapter.getItems();
  state.memories = await adapter.getMemories();
  state.rules = await adapter.getRules();
  state.timeLogs = await adapter.getTimeLogs();
  state.lastRefreshTime = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  renderAll();
}

async function refreshAll() {
  hideError();
  state.models = await adapter.getModels();
  await reloadItems();
  state.ghSignals = await adapter.getGitHubSignals();
  renderTrendAndSignals();
  renderCloudCard();
}

function bindEvents() {
  document.querySelectorAll('.top-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll('.nav-item[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.nav));
  });

  $('backToMainBtn').addEventListener('click', () => switchTab('overview'));
  $('navAddBtn').addEventListener('click', () => openModal());
  $('addBtn').addEventListener('click', () => openModal());
  $('navTodayBtn').addEventListener('click', () => {
    state.filterStatus = '全部';
    state.filterCategory = '全部';
    state.filterPriority = '全部';
    switchTab('board');
    renderAll();
  });

  $('closeModalBtn').addEventListener('click', closeModal);
  $('cancelModalBtn').addEventListener('click', closeModal);
  $('addModal').addEventListener('click', (e) => {
    if (e.target === $('addModal')) closeModal();
  });

  $('itemForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = $('fTitle').value.trim();
    if (!title) {
      showError('事项标题不能为空');
      return;
    }
    const payload = {
      title,
      category: $('fCategory').value,
      status: $('fStatus').value,
      priority: $('fPriority').value,
      assignee: $('fAssignee').value.trim(),
      plan_date: $('fPlanDate').value,
      note: $('fNote').value.trim()
    };
    const editId = $('editItemId').value;
    if (editId) {
      await adapter.updateItem(editId, payload);
    } else {
      await adapter.createItem(payload);
    }
    closeModal();
    await reloadItems();
  });

  $('cancelConfirmBtn').addEventListener('click', () => {
    state.pendingDeleteId = null;
    $('confirmModal').hidden = true;
  });
  $('okConfirmBtn').addEventListener('click', async () => {
    if (state.pendingDeleteId) {
      await adapter.deleteItem(state.pendingDeleteId);
      state.pendingDeleteId = null;
    }
    $('confirmModal').hidden = true;
    await reloadItems();
  });

  $('searchInput').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderCards();
  });

  $('simStateSelect').addEventListener('change', (e) => {
    state.simMode = e.target.value;
    hideError();
    if (state.simMode === 'error') showError('网络异常态（模拟）：无法连接数据源，已展示降级提示。');
    if (state.simMode === 'forbidden') showError('无权限态（模拟）：当前账号无权查看该数据集。');
    if (state.simMode === 'quota') showError('模型额度受限（模拟）：LLM 调用配额已达上限。');
    renderAll();
  });

  $('refreshBtn').addEventListener('click', refreshAll);
  $('resetSampleBtn').addEventListener('click', async () => {
    await adapter.resetSample();
    state.simMode = 'normal';
    $('simStateSelect').value = 'normal';
    hideError();
    await reloadItems();
  });

  $('exportJsonBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state.items, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `work_items_${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $('importJsonInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await adapter.replaceAllItems(parsed);
      hideError();
      await reloadItems();
    } catch (err) {
      showError(`导入 JSON 失败：${err.message}`);
    } finally {
      e.target.value = '';
    }
  });

  $('identityBtn').addEventListener('click', () => {
    showError('身份边界说明：当前为本地演示身份「我」，未接入企业 SSO；合并/发布/付款/改权限须主人确认。');
  });
  $('dismissErrorBtn').addEventListener('click', hideError);

  $('modelSelect').addEventListener('change', (e) => {
    state.selectedModel = e.target.value;
  });
  $('clearChatBtn').addEventListener('click', () => {
    state.chatHistory = [];
    renderAI();
  });
  $('aiSendBtn').addEventListener('click', () => {
    if (state.isStreaming && state.abortController) {
      state.abortController.abort();
      return;
    }
    const val = $('aiInput').value;
    $('aiInput').value = '';
    sendChat(val);
  });
  $('aiInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const val = $('aiInput').value;
      $('aiInput').value = '';
      sendChat(val);
    }
  });

  $('addMemoryBtn').addEventListener('click', async () => {
    const next = [
      { id: `mem-${Date.now()}`, enabled: true, tag: '新增记忆', title: `策略备忘 ${state.memories.length + 1}`, content: '本地存储示例记忆，待后续上云同步。' },
      ...state.memories
    ];
    await adapter.saveMemories(next);
    await reloadItems();
  });

  $('addRuleBtn').addEventListener('click', async () => {
    const next = [
      { id: `rule-${Date.now()}`, enabled: true, title: `定时巡检规则 ${state.rules.length + 1}`, schedule: '每日 18:00（本地演示）', role: 'review', prompt: '核查未完成高优先级事项。' },
      ...state.rules
    ];
    await adapter.saveRules(next);
    await reloadItems();
  });

  $('addTimeLogBtn').addEventListener('click', async () => {
    await adapter.addTimeLog({
      date: getTodayStr(),
      focus: '工作台功能验收',
      minutes: 25,
      note: '本地记录（未上云）'
    });
    await reloadItems();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      $('confirmModal').hidden = true;
    }
    if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
      e.preventDefault();
      $('searchInput').focus();
    }
  });
}

populateModalSelects();
bindEvents();
refreshAll();
