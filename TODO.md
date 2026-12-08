# TODO.md · HabitTrove 权威任务与缺陷台账

> 状态标识：`[ ]` 待办 · `[/]` 进行中 · `[x]` 已验收关闭 · `[-]` 取消/延后  
> ID 约定：`FEAT-xxx` 功能需求 · `FIX-xxx` 缺陷/QA 验收打回 · `FEEL-xxx` 体验微调 · `CHORE-xxx` 工程维护

## P0 · 阻塞缺陷 / 紧急修复（优先处理）
| ID | 状态 | 标题 / 现象 | 涉及范围 | 验证口径 | 备注 |
| :--- | :---: | :--- | :--- | :--- | :--- |
| `FIX-001` | `[x]` | `RRule.fromText` 对任意无效文本静默返回 `YEARLY`，导致 `formatRRuleLocalized` / `parseRRuleToConfig` 未按预期兜底原串 | `lib/i18n/locale-format.ts`, `lib/i18n/recurrence-model.ts`, `lib/i18n/recurrence-model.test.ts` | `recurrence-model.test.ts` 13/13 全绿 + `typecheck` 通过 | 已修复 |
| `FIX-002` | `[x]` | `app/layout.tsx` 中 `<Suspense fallback={<LoadingSpinner />}>` 位于 `NextIntlClientProvider` 之外，导致 SSR 首屏触发 `useTranslations` 缺上下文 500 报错 | `app/layout.tsx` | 浏览器实测 `http://localhost:3000` 200 OK 且 0 Issues | 实机启动预览发现并已修复 |
| `FIX-003` | `[x]` | `npm test`（`bun test`）与 `lib/meal-prep-utils.test.ts` 因引入 `bun:test` 在本机无 Bun 环境下均失败（exit 1） | `lib/meal-prep-utils.test.ts` | `node --experimental-strip-types --test lib/meal-prep-utils.test.ts` 4/4 全绿（exit 0） | 已迁移至 `node:test` 并验收通过（注：`package.json` `npm test` 仍保留 `bun test` 待后续工程化迁移） |
| `FIX-004` | `[x]` | `node scripts/check-scope.mjs --strict` 失败（exit 1），`npm run build` 报 `/favicon.ico` Invariant 失败（exit 1），且 `localhost:3000/meal-prep` 返回 HTTP 500 | `.next` 清理、`npm run build`、本地 dev 服务、`docs/engineering/CODE_REGISTRY.md` | 干净 `npm run build` exit 0；`/` 与 `/meal-prep` 实机均返回 HTTP 200 且无 SSR 500 | 已清 `.next` 重建并拉起 dev 实测通过（注：`check-scope` 因 `docs/engineering/` 未 `git add` 折叠目录） |
| `FIX-005` | `[x]` | `hooks/useMealPrep.ts` 在 `addCoins` 失败时未回滚已落盘防刷标记；`saveData` 吞异常导致写盘失败不触发客户端回滚 | `hooks/useMealPrep.ts`, `app/actions/data.ts` | `saveMealPrepData` 写盘异常直接抛出（不改既有 `saveData`）；`afterSave` 失败回滚状态并调用 `saveMealPrepData(prev)` + 弹错提示 | 独立 QA 代码审计复测通过 |

## P1 · 当前迭代任务（Sprint-02 · 周备菜/采购清单与金币联动 FEAT-002 · 已验收）
> 已拍板决策：新增 `/meal-prep` 与 6 入口底栏（`grid-cols-6`）；持久化至 `data/meal-prep.json`（`DATA_DEFAULTS['meal-prep']`）；3 个轻 Tab（采购清单 / 周备菜与主线食谱 / 紧急逃生舱）；金币联动复用 `addCoins({ type: 'MANUAL_ADJUSTMENT' })` 且不传 `relatedItemId`，以 `shoppingRewardedCycleId`（周维度防刷 +15）与 `rewardedDates`（日维度防刷 +20）防止重置刷币。

| ID | 状态 | 标题 / 目标 | 涉及范围 | 验证口径 | 备注 |
| :--- | :---: | :--- | :--- | :--- | :--- |
| `SLICE-MP-01` | `[x]` | 定义 MealPrep 领域类型、默认初始化数据与 `DATA_DEFAULTS['meal-prep']` | `lib/meal-prep-defaults.ts`, `lib/types.ts` | `npm run typecheck` 0 错，默认含 4 渠道/5 天食谱/逃生舱 | Wave 1 · 已验收 |
| `SLICE-MP-02` | `[x]` | 新增 `Navigation.mealPrep` 与 `MealPrep` 中文/英文 i18n 键 | `messages/zh.json`, `messages/en.json` | JSON 合法且 `zh`/`en` 键 100% 对齐、零 BOM | Wave 1 · 已验收 |
| `SLICE-MP-03` | `[x]` | 导航扩充至 6 入口，移动端底栏改为 `grid-cols-6` 适配 iOS | `components/Navigation.tsx`, `components/MobileNavDisplay.tsx` | `npm run typecheck` + `npm run lint` 0 错 | Wave 1 · 已验收 |
| `SLICE-MP-04` | `[x]` | 新增 `loadMealPrepData`/`saveMealPrepData` 与防刷纯逻辑+单测 | `app/actions/data.ts`, `lib/meal-prep-utils.ts`, `lib/meal-prep-utils.test.ts` | `node --experimental-strip-types --test lib/meal-prep-utils.test.ts` 4/4 全绿 + `typecheck` 0 错 | Wave 2 · 已验收 |
| `SLICE-MP-05` | `[x]` | 实现 Tab 1「采购清单」子组件（4 渠道分组/weekly vs pantry/筛选/CRUD/新一轮） | `components/meal-prep/ShoppingListTab.tsx` | `npm run typecheck` 0 错，文件 ≤ 350 行 | Wave 2 · 已验收 |
| `SLICE-MP-06` | `[x]` | 实现 Tab 2「周备菜与主线食谱」与 Tab 3「紧急逃生舱」子组件 | `components/meal-prep/MealPlanTab.tsx`, `components/meal-prep/EmergencyTab.tsx` | `npm run typecheck` 0 错，单文件均 ≤ 350 行 | Wave 2 · 已验收 |
| `SLICE-MP-07` | `[x]` | 新增 `useMealPrep` Hook、薄外壳 `MealPrepManager` 与 `/meal-prep` 页面 | `hooks/useMealPrep.ts`, `components/MealPrepManager.tsx`, `app/meal-prep/page.tsx` | `typecheck` + `lint` + `build` + HTTP 200 实测全绿，防刷与异常回滚就绪 | Wave 3 · 已验收 |
| `SLICE-MP-08` | `[x]` | 同步其余 7 门语言兜底键并登记 `CODE_REGISTRY.md` | `messages/{ca,de,es,fr,ja,ko,ru}.json`, `docs/engineering/CODE_REGISTRY.md` | 9 语种 `missing === 0`（零 BOM）+ `CODE_REGISTRY.md` 已登记 | Wave 3 · 已验收 |

## P2 · Backlog（暂不打断当前迭代的想法与优化）
- [ ] （Out of Scope）`app/debug/*` 调试页、`ChangelogModal`、底层 API 原始报错国际化

## 已归档（最近完成）
- [x] `FEEL-001` 周备菜食谱碳蛋脂与热量克重量化（按顿标注、按日实时统计、可编辑与老数据无损回填）
- [x] `FEEL-002` 周备菜食谱每步原材料生重/用量明细（明确单份/两份生重、卡片高亮展示、按行编辑与老数据无损回填）
- [x] `FEAT-002` 周备菜/采购清单与金币联动（Wave 1–3 共 8 切片 `SLICE-MP-01`..`08` + `FIX-003`/`FIX-004`/`FIX-005`，独立 `role-qa` 复测 **PASS**）
- [x] `FEAT-001` HabitTrove 全面汉化 + 档位 B 图形化重复规则构建器（Wave 1–3 共 11 切片 + `FIX-001`，独立 `role-qa` 验收 **PASS**）
- [x] `CHORE-001` 初始化 Engineering Harness（Full 完整档 + `scripts/check-scope.mjs`）
