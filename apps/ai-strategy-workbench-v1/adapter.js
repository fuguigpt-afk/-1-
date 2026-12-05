/**
 * AI 战略工作台 · 数据与接口适配器层（按《设计标本 v1》第 7 节分离设计）
 * 约定：
 * 1. 所有外部数据源均通过 Adapter 抽象，便于后续无缝替换为真实云数据库 / LLM。
 * 2. 未接入真实接口的数据严禁伪造实时性，必须显式标注「样例/测试数据（非实时）」或「未知」。
 * 3. 不包含任何密钥、Token 或客户隐私。
 */

export const CATEGORIES = ['工作', '经营', '客户', '数据', '协作', '产品'];
export const STATUSES = ['待处理', '进行中', '已完成'];
export const PRIORITIES = ['高', '中', '低'];

export const SYSTEM_PROMPTS = {
  general: {
    label: '综合助手',
    desc: '围绕当前工作台事项给出全局梳理与下一步建议。'
  },
  plan: {
    label: '总结规划',
    desc: '按优先级与到期时间输出今日/本周行动排期。'
  },
  research: {
    label: '研究策划',
    desc: '针对重点项目拆解关键假设、风险与验证步骤。'
  },
  review: {
    label: '方案审核',
    desc: '检查当前事项阻塞点、资源冲突与红线边界。'
  },
  data: {
    label: '数据分析',
    desc: '统计各类别分布、完成率与逾期风险指标。'
  }
};

export const QUICK_QUESTIONS = [
  '帮我梳理今日最优先处理的 3 件事',
  '分析当前各状态与类别的分布情况',
  '有哪些高优先级或即将到期的风险事项？'
];

export const DEMO_MODELS = [
  { id: 'local-rule-engine', name: '本地演示引擎（未连接真实 LLM）' },
  { id: 'placeholder-fast', name: '标准推理模型（待接线占位）' },
  { id: 'placeholder-pro', name: '深度规划模型（待接线占位）' }
];

function formatDateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayStr() {
  return formatDateOffset(0);
}

/**
 * 《设计标本 v1》第 9 节标准样例数据（日期动态锚定到今天附近，便于验收「今日到期」与「近 7 日趋势」）
 */
export function buildSampleItems() {
  return [
    {
      id: 'sample-1',
      title: '梳理本周经营重点与目标拆解',
      category: '经营',
      status: '进行中',
      priority: '高',
      assignee: '我',
      plan_date: formatDateOffset(0),
      note: '聚焦核心指标与关键项目推进（样例数据）',
      created_at: new Date().toISOString()
    },
    {
      id: 'sample-2',
      title: '跟进客户 A 的合同签署进度',
      category: '客户',
      status: '已完成',
      priority: '高',
      assignee: '我',
      plan_date: formatDateOffset(0),
      note: '等待对方法务反馈（样例数据）',
      created_at: new Date(Date.now() - 86400000).toISOString()
    },
    {
      id: 'sample-3',
      title: '整理季度数据并输出分析简报',
      category: '数据',
      status: '待处理',
      priority: '中',
      assignee: '小林',
      plan_date: formatDateOffset(1),
      note: '结合近三个月趋势（样例数据）',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString()
    },
    {
      id: 'sample-4',
      title: '团队周会纪要与待办同步',
      category: '协作',
      status: '已完成',
      priority: '中',
      assignee: '我',
      plan_date: formatDateOffset(-1),
      note: '已同步至群公告（样例数据）',
      created_at: new Date(Date.now() - 3 * 86400000).toISOString()
    },
    {
      id: 'sample-5',
      title: '优化产品首页转化率方案',
      category: '产品',
      status: '待处理',
      priority: '中',
      assignee: '阿哲',
      plan_date: formatDateOffset(2),
      note: '下周评审（样例数据）',
      created_at: new Date(Date.now() - 4 * 86400000).toISOString()
    }
  ];
}

export function buildSampleMemories() {
  return [
    {
      id: 'mem-1',
      enabled: true,
      tag: '口径规范',
      title: '未知数据不伪造',
      content: '所有未接入真实接口的指标统一标注「未知」，并附带数据来源与刷新规则。'
    },
    {
      id: 'mem-2',
      enabled: true,
      tag: '红线边界',
      title: '高风险操作须主人确认',
      content: '合并代码、线上发布、资金付款、权限变更严禁自动越权执行。'
    }
  ];
}

export function buildSampleRules() {
  return [
    {
      id: 'rule-1',
      enabled: true,
      title: '每日晨间经营梳理',
      schedule: '工作日 09:00（本地演示规则）',
      role: 'plan',
      prompt: '汇总今日到期与高优先级事项，生成 3 条行动建议。'
    },
    {
      id: 'rule-2',
      enabled: false,
      title: '周度数据复盘简报',
      schedule: '每周五 17:30（本地演示规则）',
      role: 'data',
      prompt: '统计本周各类别完成率与待办积压情况。'
    }
  ];
}

const STORAGE_KEYS = {
  items: 'ai_wb_v1_work_items',
  memories: 'ai_wb_v1_memories',
  rules: 'ai_wb_v1_rules',
  timeLogs: 'ai_wb_v1_time_logs'
};

export class LocalWorkbenchAdapter {
  constructor() {
    this.modeName = 'LocalStorage 持久化（内置样例数据 · 非实时云端）';
  }

  _readJson(key, fallbackFn) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        const init = fallbackFn();
        localStorage.setItem(key, JSON.stringify(init));
        return init;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallbackFn();
    } catch {
      return fallbackFn();
    }
  }

  _writeJson(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  async getItems() {
    return this._readJson(STORAGE_KEYS.items, buildSampleItems);
  }

  async createItem(payload) {
    const items = await this.getItems();
    const newItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: String(payload.title || '').trim().slice(0, 120),
      category: CATEGORIES.includes(payload.category) ? payload.category : '工作',
      status: STATUSES.includes(payload.status) ? payload.status : '待处理',
      priority: PRIORITIES.includes(payload.priority) ? payload.priority : '中',
      assignee: String(payload.assignee || '').trim().slice(0, 40),
      plan_date: payload.plan_date || '',
      note: String(payload.note || '').trim().slice(0, 200),
      created_at: new Date().toISOString()
    };
    const next = [newItem, ...items];
    this._writeJson(STORAGE_KEYS.items, next);
    return newItem;
  }

  async updateItem(id, patch) {
    const items = await this.getItems();
    const idx = items.findIndex((x) => x.id === id);
    if (idx === -1) throw new Error('未找到目标事项');
    const updated = { ...items[idx], ...patch };
    items[idx] = updated;
    this._writeJson(STORAGE_KEYS.items, items);
    return updated;
  }

  async deleteItem(id) {
    const items = await this.getItems();
    const next = items.filter((x) => x.id !== id);
    this._writeJson(STORAGE_KEYS.items, next);
    return true;
  }

  async resetSample() {
    const sample = buildSampleItems();
    this._writeJson(STORAGE_KEYS.items, sample);
    return sample;
  }

  async replaceAllItems(list) {
    if (!Array.isArray(list)) throw new Error('导入数据必须是数组');
    const normalized = list
      .filter((x) => x && typeof x.title === 'string' && x.title.trim())
      .map((x, idx) => ({
        id: String(x.id || `import-${Date.now()}-${idx}`),
        title: x.title.trim().slice(0, 120),
        category: CATEGORIES.includes(x.category) ? x.category : '工作',
        status: STATUSES.includes(x.status) ? x.status : '待处理',
        priority: PRIORITIES.includes(x.priority) ? x.priority : '中',
        assignee: String(x.assignee || '').trim().slice(0, 40),
        plan_date: typeof x.plan_date === 'string' ? x.plan_date : '',
        note: String(x.note || '').trim().slice(0, 200),
        created_at: x.created_at || new Date().toISOString()
      }));
    this._writeJson(STORAGE_KEYS.items, normalized);
    return normalized;
  }

  async getMemories() {
    return this._readJson(STORAGE_KEYS.memories, buildSampleMemories);
  }

  async saveMemories(list) {
    this._writeJson(STORAGE_KEYS.memories, list);
    return list;
  }

  async getRules() {
    return this._readJson(STORAGE_KEYS.rules, buildSampleRules);
  }

  async saveRules(list) {
    this._writeJson(STORAGE_KEYS.rules, list);
    return list;
  }

  async getTimeLogs() {
    return this._readJson(STORAGE_KEYS.timeLogs, () => []);
  }

  async addTimeLog(entry) {
    const logs = await this.getTimeLogs();
    const next = [{ id: `log-${Date.now()}`, ...entry }, ...logs];
    this._writeJson(STORAGE_KEYS.timeLogs, next);
    return next;
  }

  async getModels() {
    return DEMO_MODELS;
  }

  /**
   * 本地规则引擎模拟流式响应：基于真实 items 数组进行统计与建议，
   * 并显式声明「本地演示，未连接真实大模型」。
   */
  async chatStream({ role, prompt, items, onChunk, signal }) {
    const today = getTodayStr();
    const total = items.length;
    const pending = items.filter((i) => i.status === '待处理');
    const doing = items.filter((i) => i.status === '进行中');
    const done = items.filter((i) => i.status === '已完成');
    const high = items.filter((i) => i.priority === '高' && i.status !== '已完成');
    const dueToday = items.filter((i) => i.plan_date === today && i.status !== '已完成');

    const roleInfo = SYSTEM_PROMPTS[role] || SYSTEM_PROMPTS.general;
    const rate = total ? Math.round((done.length / total) * 100) : 0;

    const lines = [
      `【${roleInfo.label} · 本地演示模式（未连接真实 LLM）】`,
      `针对问题：「${prompt}」`,
      '',
      `1. 当前数据快照（本地存储共 ${total} 条）：`,
      `   - 进行中 ${doing.length} 条 · 待处理 ${pending.length} 条 · 已完成 ${done.length} 条（完成率 ${rate}%）`,
      `   - 未完成高优先级：${high.length} 条；今日到期未完成：${dueToday.length} 条`,
      '',
      '2. 优先行动建议：',
      high.length > 0
        ? `   - 首要推进高优先级事项：${high.slice(0, 3).map((x) => `「${x.title}」`).join('、')}`
        : '   - 当前无未完成高优先级事项，建议推进待处理队列首项。',
      dueToday.length > 0
        ? `   - 今日到期提醒：${dueToday.map((x) => `「${x.title}」`).join('、')}`
        : '   - 今日暂无到期未完成事项。',
      '',
      '3. 边界提示：',
      '   - 以上分析由前端本地规则引擎基于当前事项列表即时计算，未调用云端大模型；接入真实 LLM 时仅需替换 adapter.js 中的 chatStream。'
    ];

    const fullText = lines.join('\n');
    for (let i = 0; i < fullText.length; i += 6) {
      if (signal?.aborted) {
        const err = new Error('已停止生成');
        err.name = 'AbortError';
        throw err;
      }
      onChunk(fullText.slice(0, i + 6));
      await new Promise((r) => setTimeout(r, 14));
    }
    return fullText;
  }

  /**
   * 真实只读拉取 GitHub 仓库协作状态（公开只读，无需密钥）
   */
  async getGitHubSignals(repo = 'fuguigpt-afk/-1-') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const [issuesRes, commitsRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${repo}/issues?state=open&per_page=5`, {
          signal: controller.signal
        }),
        fetch(`https://api.github.com/repos/${repo}/commits?per_page=3`, {
          signal: controller.signal
        })
      ]);
      clearTimeout(timer);
      if (!issuesRes.ok || !commitsRes.ok) {
        return {
          ok: false,
          source: `GitHub API (${repo})`,
          fetchedAt: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
          error: `HTTP ${issuesRes.status}/${commitsRes.status}`,
          issues: [],
          commits: []
        };
      }
      const issues = await issuesRes.json();
      const commits = await commitsRes.json();
      return {
        ok: true,
        source: `GitHub 只读 API (${repo})`,
        fetchedAt: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
        issues: Array.isArray(issues) ? issues.filter((x) => !x.pull_request).slice(0, 5) : [],
        commits: Array.isArray(commits) ? commits.slice(0, 3) : []
      };
    } catch (e) {
      clearTimeout(timer);
      return {
        ok: false,
        source: `GitHub API (${repo})`,
        fetchedAt: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
        error: e?.message || '网络不可达',
        issues: [],
        commits: []
      };
    }
  }
}
