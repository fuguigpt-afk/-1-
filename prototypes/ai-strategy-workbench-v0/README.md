# AI 战略工作台 · 原型 v0

对应共享任务单：`https://github.com/fuguigpt-afk/-1-/issues/3`

## 本地一键运行命令

```bash
cd /Users/fugui/.gemini/antigravity/scratch/ai-strategy-workbench-v0 && python3 -m http.server 8765
```

运行后在浏览器打开：`http://127.0.0.1:8765/`

## 7 大模块清单（按 Issue #3 信息架构）

1. **总览**：核心指标卡 + 7 大模块接线与验收地图
2. **Agent状态与额度**：Muse / WorkBuddy / Antigravity / ChatGPT Work 状态与配额口径
3. **任务队列**：支持真实只读拉取 GitHub Issue #3 状态与评论数 + 阶段清单
4. **微信客服**：TEST_ONLY 边界占位、会话监控与隐私保护口径
5. **商品知识库**：SKU / FAQ / 话术命中率指标与数据结构规范
6. **资产归档**：标本、原型、Skill 与复盘文档归档口径
7. **待决策**：合并代码、线上发布、资金付款、权限变更主人审批红线队列

## 口径与验收保障

- 未知数据一律标 **「未知」**，绝不伪造实时数据。
- 每项指标均明确标注 **数据来源 + 刷新规则 + 更新时间**。
- 顶部内置 **正常态 / 空状态 / 错误态** 切换按钮，方便验收测试。
- 支持桌面端与移动端响应式自适应，零外部依赖。
