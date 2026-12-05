# AI 战略工作台 · 专属设计系统规范（DESIGN.md）

> 版本：`v1.0` · 生成依据：`ui-ux-pro-max` 设计智能 + 现有工作台 v4 实机验证 · 适用对象：Antigravity / Codex / WorkBuddy 所有前端与界面开发任务。
> **核心原则：保留既有业务、增量演进、不重复设计、不增加无效装饰、严守真实数据口径。**

---

## 1. 设计定位与风格基调

- **视觉体系**：**Apple Liquid Glass（液态毛玻璃极简决策台）**
- **双模主题**：必须同时支持 **日间模式（Light Glass）** 与 **夜间模式（Obsidian Dark Glass）**，并提供 `自动跟随系统 / 日间 / 夜间` 切换及 `localStorage` 持久化（键名 `ai_wb_theme_pref`）。
- **核心交互原则**：
  - 信息密度高但克制留白，一眼看清“需要我决策什么、Agent 在跑什么、哪些是真实数据、哪些是未知”。
  - 所有装饰必须服务于层级区分（毛玻璃景深、状态灯、语义标签），**禁止纯装饰性霓虹特效、无意义循环动画、炫技渐变背景动效**。
  - **禁止使用 Emoji 充当 UI 图标**，统一使用 `14px ~ 18px` 极简线性 SVG（`stroke-width="2"`, `stroke-linecap="round"`）。

---

## 2. 日间 / 夜间双模配色 Token（直接复用）

所有组件严禁硬编码散落色值，必须引用以下语义 CSS 变量（正文文字对比度均满足 WCAG AA `≥ 4.5:1`）：

```css
/* 日间模式（默认：冰蓝极光 + 高透磨砂白玻璃） */
:root, [data-theme="light"] {
  --bg: #eef3f9;
  --glass: rgba(255, 255, 255, .62);
  --glass-strong: rgba(255, 255, 255, .80);
  --glass-hover: rgba(255, 255, 255, .90);
  --glass-border: rgba(255, 255, 255, .82);
  --glass-shadow: 0 12px 32px rgba(15, 23, 42, .07), inset 0 1px 0 rgba(255, 255, 255, .94);

  --ink: #0f172a;          /* 主标题与核心数值（对比度 > 13:1） */
  --ink-2: #475569;        /* 次级文本（对比度 > 6.5:1） */
  --ink-3: #64748b;        /* 辅助说明/时间戳（对比度 > 4.6:1） */
  --line: rgba(15, 23, 42, .09);

  --brand: #0071e3;        /* 主强调/CTA（苹果蓝） */
  --brand-hover: #005ec2;
  --on-brand: #ffffff;

  --status-ok: #15803d;    /* 正常/在线/只读已通 */
  --status-ok-bg: rgba(22, 163, 74, .13);
  --status-warn: #b45309;  /* 未知/待接线/预警 */
  --status-warn-bg: rgba(245, 158, 11, .15);
  --status-err: #dc2626;   /* 阻断/红线/错误 */
  --status-err-bg: rgba(239, 68, 68, .13);
  --status-info: #0369a1;  /* 信息/PR/本地记录 */
  --status-info-bg: rgba(2, 132, 199, .12);

  --ring: #0071e3;         /* 键盘焦点环 */
  --radius-card: 20px;
  --radius-item: 14px;
  --radius-pill: 980px;
}

/* 夜间模式（深海板岩 + 翡翠状态绿，融合 ui-ux-pro-max 深色控制台） */
[data-theme="dark"] {
  --bg: #09111a;
  --glass: rgba(18, 28, 38, .62);
  --glass-strong: rgba(24, 38, 52, .78);
  --glass-hover: rgba(32, 49, 66, .88);
  --glass-border: rgba(255, 255, 255, .14);
  --glass-shadow: 0 16px 40px rgba(0, 0, 0, .44), inset 0 1px 0 rgba(255, 255, 255, .14);

  --ink: #f1f5f9;          /* 主标题与核心数值 */
  --ink-2: #cbd5e1;        /* 次级文本 */
  --ink-3: #94a3b8;        /* 辅助说明/时间戳 */
  --line: rgba(255, 255, 255, .10);

  --brand: #22c55e;        /* 主强调/CTA（暗夜翡翠绿） */
  --brand-hover: #16a34a;
  --on-brand: #052e16;

  --status-ok: #4ade80;
  --status-ok-bg: rgba(34, 197, 94, .16);
  --status-warn: #fbbf24;
  --status-warn-bg: rgba(245, 158, 11, .16);
  --status-err: #f87171;
  --status-err-bg: rgba(239, 68, 68, .18);
  --status-info: #38bdf8;
  --status-info-bg: rgba(56, 189, 248, .16);

  --ring: #4ade80;
}
```

---

## 3. 字体与排版规范

- **主界面字体栈（离线零延迟、中英混排清晰）**：
  `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang SC", "Helvetica Neue", sans-serif`
- **代码 / Commit SHA / 数值等宽栈**：
  `"SF Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
- **字号与行高梯度**：
  - Hero 主标题：`32px ~ 36px`（移动端 `26px`），字重 `700`，行高 `1.15`，字距 `-0.03em`
  - KPI 大数字：`28px ~ 30px`，字重 `700`，**强制 `font-variant-numeric: tabular-nums`**（防止刷新跳动）
  - 面板标题（`h3`）：`15px`，字重 `700`
  - 正文与列表主项：`13.5px ~ 14px`，行高 `1.48`
  - 辅助说明 / 来源与时间戳：`12px`（**严禁正文字号小于 `11.5px`**，保证长时间阅读不疲劳）

---

## 4. 核心组件规范（统一复用，禁止各写一套）

| 组件 | 规范要求 |
| :--- | :--- |
| **毛玻璃面板（`.glass`）** | `backdrop-filter: blur(22px) saturate(180%)`，`border: 1px solid var(--glass-border)`，圆角 `20px`，禁止多层嵌套超过 2 层造成视觉发糊。 |
| **顶栏（`.nav`）** | `position: sticky; top: 0; height: 60px`，固定包含：品牌标 + 标题 + `⌘K` 全局搜索 + 主题切换（日间/夜间/自动）+ `＋ 录入` 下拉 + 日期与同步时间戳。 |
| **分类胶囊栏（`.cat-bar`）** | 顶栏下方单行玻璃胶囊条：左为业务域分类（全部总览 / 核心决策 / 任务与复盘 / 内容与增长 / Agent 与客服 / 资产与知识库），右为验收态切换（正常态 / 空状态 / 错误态）+ 手动刷新。 |
| **KPI 卡片（`.kpi`）** | 6 列等宽网格；必须包含「指标名 + 语义标签 + 数值 + 来源与时间」。未接线指标统一用 `--status-warn` 显示 **「未知」**；预警卡使用 `.is-alert`（禁止与 `.alert` 提示行撞类名）。 |
| **待决策项（`.todo`）** | 内部浮雕玻璃卡（`border-radius: 14px`），左侧图标框 + 中间标题与标签说明 + 右侧胶囊主按钮，所有高危红线项（发布/付款/改权限）必须清晰标注权限边界。 |
| **按钮与可点击项** | 全部设 `cursor: pointer`，主/次按钮最小高度 `36px`（移动端不小于 `40px` 触控区），过渡 `150ms ~ 220ms`，**必须保留 `:focus-visible` 2px 清晰焦点环**。 |
| **底部总调度命令栏（`.cmdbar`）** | `position: fixed; bottom: 0`，居中最大宽 `820px` 胶囊玻璃输入框，支持自然语言本地调度与快捷检索，不遮挡底部最后一张卡片（`body` 预留 `padding-bottom: 112px`）。 |
| **空状态 / 错误态** | 独立居中玻璃提示卡，明确说明原因与恢复按钮；接口失败或未接线时**严禁填充伪造实时数字**。 |

---

## 5. 布局与响应式断点规范

- **最大容器宽度**：`max-width: 1420px`，居中，桌面左右内边距 `24px`。
- **四档实测断点**（遵循 `ui-ux-pro-max` 检查项：375px / 768px / 1024px / 1440px 零横向溢出）：
  1. **桌面宽屏（`> 1240px`）**：KPI `6 列`；主区三栏黄金比例 `1fr 1.52fr 1fr`（所有 `.col` 与弹性文本容器必须设 `min-width: 0` 防止长 commit 撑破布局）。
  2. **平板 / 小屏笔记本（`821px ~ 1240px`）**：隐藏顶栏副标；KPI `3 列`；主区 `2 列`，第 3 列自动折行横向并排。
  3. **移动端（`≤ 820px`）**：容器内边距 `16px`；搜索框占满一整行；KPI `2 列`；主区单列且**「核心决策（中栏）」自动置顶（`order: 1`）**；待决策按钮拉宽至 `100%` 方便拇指点击。
  4. **小屏手机（`≤ 420px`）**：Hero 标题缩至 `24px`，分类胶囊横向可滑动不撑破视口宽度。

---

## 6. 无障碍、性能与硬性禁令

1. **减少动态效果**：必须支持 `@media (prefers-reduced-motion: reduce)`，关闭所有 `transform` 位移和过渡动画。
2. **数据口径视觉一致性**：
   - 真实只读数据 → 绿色/蓝色语义标签 + 真实来源 + 拉取时间；
   - 样例/测试数据 → 显式标 `样例（非实时）`；
   - 未接线指标 → 橙色语义标 **「未知」** + 目标来源。
3. **开发禁令**：
   - 禁止另起炉灶重复设计新一套风格或配色；
   - 禁止添加无关背景粒子、浮动动画、花哨发光特效等无效装饰；
   - 禁止在前端硬编码任何 Token、密钥或真实客户隐私。
