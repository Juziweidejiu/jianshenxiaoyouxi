# AGENTS.md · HabitTrove 工程协作总规与 Harness 入口

> 本文件为 AI 协作与多角色研发调度（`agile-orchestrator`）的根入口；架构细则与发版流程同时兼容根目录 [CLAUDE.md](./CLAUDE.md)。

## 1. 项目定位与技术栈
- **项目**：`habittrove`（游戏化习惯追踪 PWA，多用户 + 管理员 + 共享归属 + 金币/心愿单）
- **核心栈**：Next.js 15（App Router / Server Actions）+ React 19 + TypeScript 5 + Jotai + Tailwind CSS 3 + shadcn/ui + NextAuth v5 + `next-intl` + Bun Test
- **关键目录**：`app/`（路由与 Server Actions）、`components/`（业务与 `ui/` 基础组件）、`hooks/`（业务 Hook）、`lib/`（Atoms、类型、校验与服务端工具）、`messages/`（多语言文案）、`data/`（运行时 JSON 数据与备份，严禁误删）

## 2. Engineering Harness 文档索引（按需阅读，禁止无脑全读）
- **权威任务与缺陷台账**：[TODO.md](./TODO.md)（所有功能切片、`FIX-xxx` 缺陷与 `FEEL-xxx` 体验项的唯一状态源）
- **工程基线与红线**：[docs/engineering/HARNESS_AND_BASELINE.md](./docs/engineering/HARNESS_AND_BASELINE.md)（Scope Lock、先复用后新建、数据安全、Windows 编码红线、分层验证）
- **公共模块登记表**：[docs/engineering/CODE_REGISTRY.md](./docs/engineering/CODE_REGISTRY.md)（新建 Hook/工具/通用组件前必须先查表，新增后同步登记）
- **当前迭代接力棒**：[docs/engineering/CURRENT_SPRINT.md](./docs/engineering/CURRENT_SPRINT.md)（硬限 ≤ 100 行，记录本轮目标、切片范围、Dev/QA 交接状态）

## 3. 分层验证命令（先快测，收口再全检）
- **开发期快测（Dev / Fixer 每次改动后必跑）**：
  - 单文件单测：`bun test <path/to/file.test.ts>`
  - 类型检查：`npm run typecheck`
- **收口期全检（QA / 阶段交付前必跑）**：
  - `npm run typecheck`
  - `npm run lint`
  - `npm test`
  - `npm run build`
  - 变更范围核对：`node scripts/check-scope.mjs`（严格模式加 `--strict`）

## 4. 硬性红线（Violation = 立即打回）
1. **Scope Lock（范围锁）**：严格只在任务包 `Allowed Files` 内修改；严禁顺手重构无关文件或格式化未改动代码块。
2. **先复用后新建**：动手前先查 `docs/engineering/CODE_REGISTRY.md`，优先复用既有 `lib/atoms.ts`、`hooks/*`、`components/ui/*`、`lib/utils.ts`。
3. **数据与权限安全**：任何涉及 `/data` 持久化、用户权限或共享归属（`userIds: string[]`）的改动，必须保留权限校验与数据兼容，严禁破坏既有数据格式。
4. **Windows 中文防乱码**：严禁使用 PowerShell `>` 重定向或无 UTF-8 声明的 `Set-Content` 改写含中文文件；统一使用结构化编辑工具（UTF-8 无 BOM）。
5. **多语言同步**：新增或修改用户可见文案时，检查 `messages/*.json` 键名一致性（参见 `docs/translation-guide.md`）。
6. **版本与依赖**：遵循 `CLAUDE.md`（安装依赖需 `npm install --force`；发版按 Conventional Commits 同步更新 `package.json` 与 `CHANGELOG.md`）。
