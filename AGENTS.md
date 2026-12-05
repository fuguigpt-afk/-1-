# Project Instructions

- Read `team.md`, `PROTOCOL.md`, and `DESIGN.md` before starting any work.
- All UI/frontend changes must strictly reuse the tokens, typography, components, dark/light themes, and responsive rules in `DESIGN.md` (no redundant redesigns, no decorative bloat, no emoji icons).
- **Antigravity** is the sole coordinator (task creation, dispatch, review, and final summary). Muse is retired from this workflow to prevent dual-command conflicts.
- **Codex** implements code changes on dedicated branches (`codex/<task-id>`) and opens Pull Requests with Chinese summaries.
- **WorkBuddy** provides specimen specs, schema versions, sample data, and read-only data verification (`workbuddy/<task-id>`).
- Never commit or print secrets, tokens, passwords, API keys, or customer PII.
- All Issue/PR comments must start with the single-line machine routing header defined in `PROTOCOL.md` and end with `已处理至 comment_id=<N>`.
- Never fabricate real-time metrics; mark unwired metrics as `未知` with source, refresh rule, and timestamp.
- Do not bypass platform mandatory security/payment/account approvals.
