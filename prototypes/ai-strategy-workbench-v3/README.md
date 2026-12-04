# AI 战略工作台 · 原型 v3（真实只读接线 · schema-v3.0）

- **对应任务单**：`https://github.com/fuguigpt-afk/-1-/issues/10`（`STEP4-CODE`）
- **生效基准**：`main@fcbfa7f06a515f80e1b7f7d3d901c5f51c34b686`（`main@fcbfa7f`）
- **口径依赖**：`workbuddy/step4-data@9031ddd` 下的 `docs/SCHEMA_V3.md`（`schema-v3.0`）
- **蓝本来源**：`prototypes/ai-strategy-workbench-v2/index.html`（历史基线未改动）

## 本地一键运行命令

```bash
python3 -m http.server 8768 --directory prototypes/ai-strategy-workbench-v3
```

运行后浏览器访问：`http://127.0.0.1:8768/`

## 真实只读接线范围（GitHub Public REST API）

1. **任务队列（模块 3）**：只读拉取 `fuguigpt-afk/-1-` 的 Issues 与 PRs，展示真实编号、标题、状态与更新时间，并与 A 版 `work_items` 9 字段及 5 条「样例/测试数据（非实时）」严格分区隔离展示。
2. **资产归档（模块 6）**：只读拉取仓库最近 Commits 与 Branches 清单，展示 commit 短号、信息、作者与提交时间。
3. **Agent 状态与额度（模块 2）**：只读拉取 Issue 评论并仅解析首行机器头（`[FROM: ...]`）提取三方 Agent 最近心跳时间；外部平台模型额度无公开只读接口，继续标「未知」。
4. **微信客服（模块 4）与商品知识库（模块 5）**：保留 `TEST_ONLY` 安全声明与白名单占位，未接线指标标「未知」，零客户隐私、零伪造数据。
5. **降级与验收态**：支持手动刷新、8s 超时 / 403 / 429 自动降级错误提示条，以及「正常态 / 空状态 / 错误态」一键切换。
