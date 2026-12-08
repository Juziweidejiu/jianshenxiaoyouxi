# HARNESS_AND_BASELINE.md · 工程基线与协作红线

本文档定义 HabitTrove 项目的 AI 协作工程基线，供主控及四角色（`role-designer` / `role-dev` / `role-qa` / `role-fixer`）共同遵守。

## 1. Scope Lock（变更范围锁）
- 每个开发切片必须在派单前明确 `Allowed Files` 与 `Frozen Modules`。
- 单次 `role-dev` 切片原则上**不超过 2~3 个源码文件**，单文件新增/改写不超过 ~350 行；遇到大组件改造，必须拆分为子模块 + 薄外壳装配。
- 严禁顺手重构无关代码、删除无关注释、全文件重新格式化，或擅自改动 `package.json` 依赖与 `.husky` 钩子。
- 提交或验收前可运行 `node scripts/check-scope.mjs`（严格模式 `--strict`）核对 `git diff --stat` 与公共模块登记同步情况。

## 2. 先复用后新建（Reuse Before Create）
- 写新工具函数、Hook、Atom、弹窗或基础 UI 前，**必须先查阅** [CODE_REGISTRY.md](./CODE_REGISTRY.md)。
- 优先复用：
  - 状态管理：`lib/atoms.ts` 与既有派生 Atom，禁止在组件内另起平行全局状态。
  - 业务操作：`hooks/useHabits.tsx`、`hooks/useCoins.tsx`、`hooks/useWishlist.tsx`。
  - UI 基础件：`components/ui/*`、`ConfirmDialog`、`ModalOverlay`、`EmptyState`、`LoadingSpinner`。
  - 校验与工具：`lib/zod.ts`、`lib/utils.ts`、`lib/user-sanitizer.ts`。
- 确需新增可复用源码文件（非测试文件）时，须在同一次切片中同步登记至 [CODE_REGISTRY.md](./CODE_REGISTRY.md)。

## 3. 防回归与业务安全红线
1. **共享归属与单人归属契约**：
   - `Habit` 与 `WishlistItemType` 采用共享归属 `userIds: string[]`（过滤时需校验 `item.userIds?.includes(targetUserId)`）。
   - `CoinTransaction` 采用单人归属 `userId`。
   - 严禁在功能改造中退化为单用户假设。
2. **权限与管理员视图**：
   - 所有数据读写与 Server Actions / API Route 必须校验当前会话与权限（普通用户 vs 管理员）。
   - 管理员用户切换下拉模式遵循 `components/CoinsManager.tsx` 既有模式。
3. **数据持久化安全**：
   - 运行时 JSON 存储位于 `/data`（含 `/backups` 自动备份），涉及数据结构演进时必须兼容既有字段并保证向后可读，禁止静默丢字段。
4. **国际化一致性**：
   - UI 可见文案走 `next-intl`（`messages/*.json`），禁止硬编码破坏多语言切换；新增键名时参考 `docs/translation-guide.md`。
5. **QA 独立红队原则**：
   - `role-qa` 严禁修改业务源码，仅允许补充/运行测试与审计代码，缺陷统一按 `FIX-xxx` 登记至根目录 `TODO.md`。
   - `role-fixer` 遵循「独立复现根因 → 最小化修复 → 2 轮止损熔断」。

## 4. Windows 中文防乱码红线
- Windows 环境下严禁使用 PowerShell 重定向（`>` / `>>`）或未指定 UTF-8 编码的 `Get-Content` / `Set-Content` 写入含中文的文件。
- 统一使用 UTF-8（无 BOM）编码与结构化文件工具（`edit_file` / `write_file`）修改源码与文档。

## 5. 分层验证口径（Verification Gates）

| 阶段 | 执行角色 | 必跑命令 | 预期耗时 | 通过标准 |
| :--- | :--- | :--- | :---: | :--- |
| 开发期快测 | `role-dev` / `role-fixer` | `bun test <相关测试文件>` + `npm run typecheck` | 2~10s | 相关测试全绿、TS 零报错 |
| 阶段收口全检 | `role-qa` / 主控 | `npm run typecheck` + `npm run lint` + `npm test` + `npm run build` + `node scripts/check-scope.mjs` | 20~60s | 全量类型/Lint/单测/构建全绿，无越界改动 |

> 注：本项目安装依赖时需遵循 `CLAUDE.md` 使用 `npm install --force`；`scripts/check-scope.mjs` 默认不绑定 `pre-commit`，避免拖慢小步提交，按需手动或验收时调用。
