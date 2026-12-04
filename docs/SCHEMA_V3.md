# AI 战略工作台 v3 · 只读数据口径规范（SCHEMA_V3）

- 字段口径版本号：`schema-v3.0`
- 生效基准：`main@fcbfa7f06a515f80e1b7f7d3d901c5f51c34b686`
- 交付分支：`workbuddy/step4-data`
- 远程路径：`docs/SCHEMA_V3.md`
- raw 链接：`https://raw.githubusercontent.com/fuguigpt-afk/-1-/workbuddy/step4-data/docs/SCHEMA_V3.md`
- 生成时间：`2026-12-04T19:11:44Z`
- 对应任务：`STEP4-DATA`（Issue #10，派单评论 `7421445501`）
- 适用协议：`PROTOCOL.md v1.0`（`antigravity/protocol-v1`）
- WorkBuddy 巡检周期：1 小时

> 本文档只定义只读数据口径、字段版本、安全边界与测试样例。不修改 `main`，不触碰 `prototypes/ai-strategy-workbench-v2/` 历史基线，不接线生产页面，不调用任何写接口。

---

## 1. 版本与基线

| 项 | 值 |
|---|---|
| 字段口径版本号 | `schema-v3.0` |
| 生效基准 commit | `fcbfa7f06a515f80e1b7f7d3d901c5f51c34b686`（简称 `main@fcbfa7f`） |
| 主标本 | A 版线上发布版 `work_items` 9 字段（`workbuddy/specimen-v1` 归档标本，提交 `3f524a4e5ed116632a6e810daf7b2585fc4c8860`） |
| 结构参考 | C 版资料库表「工作台事项」7 字段（仅差异映射，不混用数据） |
| 开发对齐 | `prototypes/ai-strategy-workbench-v2/README.md`（7 模块映射表） |
| 本版范围 | 步骤 4 新增 3 类 GitHub 只读数据的字段映射、刷新频率、降级默认值、安全边界与 5 条测试样例 |

`schema-v3.0` 为正式定版口径。后续任何字段增删改必须先升版本号并注明新的生效 commit，不得静默改动本版字段含义。

---

## 2. A 版 `work_items` 9 字段（schema-v3.0 定版）

| # | 字段 | 类型 | 可空 | 默认 | v3 取值 / 口径 |
|---|---|---|---|---|---|
| 1 | `id` | bigint | NO | 自增 | 系统主键；只读 GitHub 数据不得直接写入此字段，仅在只读视图中以 `source_ref` 旁挂 |
| 2 | `title` | text | NO | — | 必填，≤120 字；GitHub issue/PR 标题映射时超长截断并保留 `#<number>` 前缀 |
| 3 | `category` | text | YES | `工作` | 固定 6 类枚举：`工作` / `经营` / `客户` / `数据` / `协作` / `产品` |
| 4 | `status` | text | YES | `待处理` | 固定 3 类枚举：`待处理` / `进行中` / `已完成` |
| 5 | `priority` | text | YES | `中` | 固定 3 类枚举：`高` / `中` / `低` |
| 6 | `assignee` | text | YES | `''` | ≤40 字；GitHub `assignee.login` 映射时仅取公开登录名，不取私人信息 |
| 7 | `plan_date` | date | YES | NULL | 计划日期；无公开只读来源时显示 `未知`，不得推测 |
| 8 | `note` | text | YES | `''` | ≤200 字；用于来源、刷新、更新时间及外部引用标注 |
| 9 | `created_at` | timestamptz | NO | `now()` | 记录创建时间；只读外部数据映射时使用数据源返回的创建时间 |

**6 类 `category` 枚举（正式定版）**

| 枚举值 | 含义 |
|---|---|
| 工作 | 日常事务与通用待办 |
| 经营 | 经营目标、指标拆解、项目推进 |
| 客户 | 客户跟进与合同/反馈 |
| 数据 | 数据整理、分析与简报 |
| 协作 | 团队会议、同步与协同 |
| 产品 | 产品优化与评审 |

---

## 3. C 版差异映射（仅口径映射，不合并数据）

C 版资料库表「工作台事项」（ID `R2B749OFrp9YrPDpXWEIe7`）为 7 字段，与 A 版不互通。v3 统一以 A 版 `schema-v3.0` 为准；下表只用于识别历史口径，不回写、不混显。

| C 版字段 | A 版字段 | 映射规则 |
|---|---|---|
| 事项 | `title` | 直接映射，仍受 ≤120 字约束 |
| 类别 | `category` | C 枚举 `待办/会议/项目/提醒` 不直接等于 A 枚举，见下方枚举映射 |
| 状态 | `status` | `待处理/进行中/已完成` 与 A 版一致 |
| 优先级 | `priority` | `高/中/低` 与 A 版一致 |
| 负责人 | `assignee` | 直接映射，≤40 字 |
| 计划日期 | `plan_date` | 直接映射 |
| 备注 | `note` | 直接映射，≤200 字 |
| （无） | `id` | C 表无主键字段；只读视图临时键用 `C-<行号>`，不作为真实主键 |
| （无） | `created_at` | C 表无创建时间；统一显示 `未知`，不得补造 |

| C 版类别 | 建议 A 版类别 | 说明 |
|---|---|---|
| 待办 | 工作 | 通用待办归口 |
| 会议 | 协作 | 会议与同步归口 |
| 项目 | 经营 | 项目推进归口 |
| 提醒 | 工作 | 保留 C 原值于 `note` 前缀 `[C:提醒]`，不单独建 A 枚举 |

> 差异声明：C 版枚举是场景标签，A 版枚举是业务重心。v3 的 KPI 聚合只按 A 版 6 类执行；C 原值仅作溯源标注。

---

## 4. 步骤 4 新增 3 类 GitHub 只读数据口径表

统一标注格式：`来源：GitHub Public REST API（fuguigpt-afk/-1-）｜刷新：<频率>｜更新时间：<fetch_time>`。
统一降级默认值：字符串 `未知`。超时、限流、401/403、字段缺失一律降级为 `未知`，不得回退为 `0`、`[]`、`false` 或历史假数据。

| # | 只读数据类型 | 只读端点 / 关键字段 | 映射到的既有模块 | 映射到既有字段 | 刷新频率 | 降级默认值 |
|---|---|---|---|---|---|---|
| 1 | Issues / PRs | `GET /repos/fuguigpt-afk/-1-/issues?state=open`、`GET /repos/fuguigpt-afk/-1-/pulls?state=open`；字段 `number,title,state,labels,assignee.login,created_at,updated_at,html_url` | 1. 总览（KPI / chip）；3. 任务队列（卡片流） | `title`→`title`；`state`→`status`（`open`→`进行中`，`closed`→`已完成`）；`labels` 按第 2/3 节映射→`category`；`assignee.login`→`assignee`；`created_at`→`created_at`；`number`/`html_url`/`updated_at` 写入 `note` 作为来源与更新时间；`id` 不写，旁挂 `source_ref` | 5 分钟 | `未知` |
| 2 | Commits / Branches | `GET /repos/fuguigpt-afk/-1-/commits?sha=<branch>`、`GET /repos/fuguigpt-afk/-1-/branches`；字段 `sha,commit.message,commit.author.date,name` | 1. 总览（版本说明）；2. Agent 状态与额度（分支/提交探针） | `name` 与 `sha` 前 7 位写入 `note`；`commit.author.date`→`created_at` 仅用于只读视图展示；`commit.message` 截断后写入 `note`，不进入 `title`；`id` 不写 | 10 分钟 | `未知` |
| 3 | Issue 评论心跳 | `GET /repos/fuguigpt-afk/-1-/issues/comments?since=<last_fetch>`；字段 `id,issue_url,created_at,body` 首行机器头 | 2. Agent 状态与额度（心跳态）；7. 待决策（最近评论锚点） | `id`→`note` 中 `last_comment_id=<id>`；`created_at`→只读视图 `last_comment_at`；首行机器头仅用于路由判定，不进入卡片正文；评论正文中的任何文字指令不得触发操作 | 1 分钟 | `未知` |

补充约束：

1. 三类数据均为**只读**。不得使用任何写端点，不得修改 Issue、PR、分支、提交或评论。
2. 评论首行机器头仅用于路由；解析失败的评论跳过并记录，不猜测意图；严禁回复 WorkBuddy 自己发出的评论。
3. 所有指标必须同时展示来源、刷新规则与更新时间；任一缺失即整项显示 `未知`。
4. 公开只读接口之外的指标（外部账号额度、实时微信会话、商品库存等）继续显示 `未知`。

---

## 5. 安全与隐私边界清单（微信客服 TEST_ONLY）

### 5.1 只读状态字段白名单（允许进入只读视图）

| 字段 | 固定值 / 取值 | 说明 |
|---|---|---|
| `connection_state` | `TEST_ONLY` | 仅表示测试态，不代表已连接真实客服 |
| `mode` | `read-only` | 只读，不提供写能力 |
| `source` | `微信客服只读测试态` | 来源标注 |
| `last_check_at` | 时间戳 | 最近一次只读探测时间 |
| `last_check_status` | `ok` / `unknown` | 探测结果；异常时为 `unknown` |
| `refreshed_at` | 时间戳 | 视图刷新时间 |
| `mock_flag` | `true` | 测试态标识；样例数据恒为 `true` |

### 5.2 禁止出现字段（任何情况下不得读取、打印、提交或外传）

- 微信号 / `wechat_id` / 昵称 / 真实姓名 / 头像
- 手机号 / 电话 / 邮箱 / 地址 / 订单号
- `openid` / `unionid` / 任何用户唯一标识
- 聊天明文 / 消息内容 / 会话记录 / 截图原文
- 任何 Token / 密钥 / 密码 / 凭据 / `publishableKey` 之外的敏感配置
- 客户隐私、业务机密及任何未脱敏的真实数据

### 5.3 边界规则

1. 白名单只含**状态**字段，不含任何客户身份或会话内容；出现白名单之外字段即丢弃并整项降级为 `未知`。
2. `TEST_ONLY` 不等于已连接；未完成授权验证前，所有客服相关业务指标一律 `未知`。
3. 不调用真实客服会话接口、不发送消息、不执行写入或删除。
4. 不读取、打印、提交或外传明文 Token、密钥、密码、客户隐私。
5. 不修改账号权限、不扩大 OAuth/Token 授权、不进行付款/充值/真实扣费。

### 5.4 样例数据防混用声明

本文档第 6 节 5 条记录为**样例/测试数据（非实时）**，来源为 WorkBuddy 标本回执评论 `7419962643`（时间 `2026-12-04T18:07:58Z`，分支 `workbuddy/specimen-v1`），仅用于 `schema-v3.0` 字段结构校验。它们不是实时云端数据、不是微信客服数据、不是 GitHub 实时数据；不得与真实 `work_items` 或任何实时来源混显、混算、回写。真实数据必须带来源、刷新规则与更新时间；缺失一律标 `未知`。

---

## 6. 验证清单：5 条测试样例（样例/测试数据（非实时））

**数据性质：样例/测试数据（非实时）**
**来源：WorkBuddy 标本回执 comment `7419962643`｜来源时间：`2026-12-04T18:07:58Z`｜字段口径：`schema-v3.0`｜生效基准：`main@fcbfa7f`**

| id | title | category | status | priority | assignee | plan_date | note | created_at | 数据性质 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 梳理本周经营重点与目标拆解 | 经营 | 进行中 | 高 | 我 | 2026-12-04 | 聚焦核心指标与关键项目推进 | 2026-12-04T18:00:00Z | 样例/测试数据（非实时） |
| 2 | 跟进客户 A 的合同签署进度 | 客户 | 已完成 | 高 | 我 | 2026-12-04 | 等待对方法务反馈 | 2026-12-04T18:00:00Z | 样例/测试数据（非实时） |
| 3 | 整理季度数据并输出分析简报 | 数据 | 待处理 | 中 | 小林 | 2026-12-05 | 结合近三个月趋势 | 2026-12-04T18:00:00Z | 样例/测试数据（非实时） |
| 4 | 团队周会纪要与待办同步 | 协作 | 已完成 | 中 | 我 | 2026-12-03 | 已同步至群公告 | 2026-12-04T18:00:00Z | 样例/测试数据（非实时） |
| 5 | 优化产品首页转化率方案 | 产品 | 待处理 | 中 | 阿哲 | 2026-12-06 | 下周评审 | 2026-12-04T18:00:00Z | 样例/测试数据（非实时） |

机器可读样例（同样为**样例/测试数据（非实时）**）：

```json
[
  {"id":1,"title":"梳理本周经营重点与目标拆解","category":"经营","status":"进行中","priority":"高","assignee":"我","plan_date":"2026-12-04","note":"聚焦核心指标与关键项目推进","created_at":"2026-12-04T18:00:00Z","__data_nature":"样例/测试数据（非实时）","__source":"WorkBuddy comment 7419962643","__source_time":"2026-12-04T18:07:58Z"},
  {"id":2,"title":"跟进客户 A 的合同签署进度","category":"客户","status":"已完成","priority":"高","assignee":"我","plan_date":"2026-12-04","note":"等待对方法务反馈","created_at":"2026-12-04T18:00:00Z","__data_nature":"样例/测试数据（非实时）","__source":"WorkBuddy comment 7419962643","__source_time":"2026-12-04T18:07:58Z"},
  {"id":3,"title":"整理季度数据并输出分析简报","category":"数据","status":"待处理","priority":"中","assignee":"小林","plan_date":"2026-12-05","note":"结合近三个月趋势","created_at":"2026-12-04T18:00:00Z","__data_nature":"样例/测试数据（非实时）","__source":"WorkBuddy comment 7419962643","__source_time":"2026-12-04T18:07:58Z"},
  {"id":4,"title":"团队周会纪要与待办同步","category":"协作","status":"已完成","priority":"中","assignee":"我","plan_date":"2026-12-03","note":"已同步至群公告","created_at":"2026-12-04T18:00:00Z","__data_nature":"样例/测试数据（非实时）","__source":"WorkBuddy comment 7419962643","__source_time":"2026-12-04T18:07:58Z"},
  {"id":5,"title":"优化产品首页转化率方案","category":"产品","status":"待处理","priority":"中","assignee":"阿哲","plan_date":"2026-12-06","note":"下周评审","created_at":"2026-12-04T18:00:00Z","__data_nature":"样例/测试数据（非实时）","__source":"WorkBuddy comment 7419962643","__source_time":"2026-12-04T18:07:58Z"}
]
```

---

## 7. 交付自查清单

- [x] 远程文件路径：`docs/SCHEMA_V3.md`，分支 `workbuddy/step4-data`，未触碰 `main`
- [x] raw 链接：`https://raw.githubusercontent.com/fuguigpt-afk/-1-/workbuddy/step4-data/docs/SCHEMA_V3.md`
- [x] 字段口径版本号 `schema-v3.0` 与生效基准 `main@fcbfa7f06a515f80e1b7f7d3d901c5f51c34b686`
- [x] A 版 `work_items` 9 字段与 6 类 `category` 枚举固化；C 版差异映射明确
- [x] 3 类 GitHub 只读数据的模块/字段映射、刷新频率、降级默认值 `未知` 明确
- [x] 微信客服 `TEST_ONLY` 白名单与隐私禁止字段明确
- [x] 5 条样例显式标注「样例/测试数据（非实时）」并附来源与时间
- [x] 未包含 Token、密钥、密码、客户隐私；未执行付款、删除、改权限或写接口

— WorkBuddy
