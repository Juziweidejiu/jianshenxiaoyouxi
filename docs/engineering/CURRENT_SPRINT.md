# CURRENT_SPRINT.md · 当前迭代接力棒（硬限 ≤ 100 行）

> 本文件仅保留「当前正在推进的一轮迭代/切片」上下文，阶段验收关闭后及时清空归档。

## 迭代元信息
- **Sprint 名称**：Sprint-02 + FEEL-001 · 已验收闭环（QA PASS）
- **关联需求**：FEAT-002（Wave 1–3 共 8 切片 + `FIX-003`..`005`）与 FEEL-001（周备菜食谱碳蛋脂与热量克重量化）
- **当前阶段**：**已验收闭环（QA PASS · 业务源码零修改）**
- **核心边界（Out of Scope）**：不改 `JotaiHydrate`/`app/layout.tsx`/`prepareDataForHashing`（freshness token）；不改 `TransactionType` 枚举与 `CoinsManager.tsx`；不改 `lib/backup.ts`（已整目录备份 `data/`）。

## QA 验收结论摘要（Red-Team QA 复测销单）
- **FEEL-001 独立红队验收**：
  - 单测：`node --experimental-strip-types --test lib/meal-prep-utils.test.ts tests/redteam-meal-prep.test.ts` **PASS**（12/12：原 7 + 红队 5，含 2 条 FEEL-001 边界用例，exit 0）。
  - 静态门禁：`npm run typecheck` **PASS**（exit 0）；`npm run lint` **PASS**（exit 0，FEEL-001 改动文件 0 报错/0 警告，零 `as any`/`@ts-ignore`）。
  - 9 语种：`messages/*.json` 均 `MealPrep` 57 键、`missing=0`、`extra=0`、无 BOM。
  - 实机核验：`http://localhost:3000/meal-prep` HTTP 200 无 SSR 500，SSR RSC 载荷含 `targetMacros`/`macros`/`macroProtein`/`macroCarbs`；浏览器切换至「周备菜食谱」Tab 实测渲染 `蛋白质 42g · 碳水 58g · 530 kcal`、`本日计划 530 kcal · 目标 550 kcal` 等量化卡片，控制台 0 error。
- **FEAT-002 单测复测（`FIX-003`）**：`node --experimental-strip-types --test lib/meal-prep-utils.test.ts` **PASS**（exit 0）；红队补充边界测试 `tests/redteam-meal-prep.test.ts` **PASS**（exit 0）。注：`package.json` `npm test` 仍保留 `bun test`。
- **静态门禁**：`npm run typecheck` **PASS**（exit 0）；`npm run lint` **PASS**（exit 0，FEAT-002 相关文件 0 报错/0 警告，仅存量 4 条 warning）。
- **代码审计（`FIX-005`）**：`app/actions/data.ts` 中 `saveMealPrepData` 写盘失败直接抛出且未修改既有 `saveData`；`hooks/useMealPrep.ts` 在 `afterSave`（`addCoins`）抛错时恢复本地状态并调用 `saveMealPrepData(prev)` 补偿回滚与弹错提示。
- **实机与构建（`FIX-004`）**：主控干净 `npm run build` exit 0（`ƒ /meal-prep 12.5 kB`）；实机请求 `http://localhost:3000/` 与 `http://localhost:3000/meal-prep` 均返回 **HTTP 200**，`/meal-prep` SSR HTML 含 `周备菜` 与 `家家悦` 且无 500 报错；`CODE_REGISTRY.md` 已完整登记新增模块。

## 关键技术契约摘要
- **存储与水合**：`DATA_DEFAULTS['meal-prep']` 落盘 `data/meal-prep.json`；`app/meal-prep/page.tsx` 服务端直调 `loadMealPrepData()` 传入 `MealPrepManager`；不侵入全局 `JotaiHydrate` 与 freshness 哈希。
- **金币联动**：`hooks/useMealPrep.ts` 复用 `addCoins({ amount, description, type: 'MANUAL_ADJUSTMENT', note, userId })`（来自 `app/actions/data.ts`）并 `setCoins(updatedCoins)` 更新 `coinsAtom`；**严禁传 `relatedItemId`**（防 `CoinsManager` 误跳 `/habits`）。
- **防刷机制**：采购全勾（weekly≥1）当周仅领 1 次 `+15`（`shoppingRewardedCycleId === currentWeekKey` 拦截）；每日备菜全勾当自然日仅领 1 次 `+20`（`rewardedDates[dayId] === todayStr` 拦截）。

## 波次排期与切片清单（3 Wave / 8 Slice）

| Slice ID | Wave & 依赖 | Allowed Files | Frozen Modules | 验收口径 & 模型 |
| :--- | :--- | :--- | :--- | :--- |
| `SLICE-MP-01` | W1（无依赖） | `lib/meal-prep-defaults.ts`, `lib/types.ts` | `lib/atoms.ts`, `lib/utils.ts`, `app/actions/data.ts` | `typecheck` 0 错；单文件 ≤350L（`inherit`） |
| `SLICE-MP-02` | W1（无依赖） | `messages/zh.json`, `messages/en.json` | 其余 7 个语言 JSON, `components/**` | JSON 合法且 `zh`/`en` 键对齐（`flash`） |
| `SLICE-MP-03` | W1（无依赖） | `components/Navigation.tsx`, `components/MobileNavDisplay.tsx` | `components/DesktopNavDisplay.tsx`, `app/layout.tsx` | `grid-cols-6` 适配 iOS；`typecheck`+`lint` 0 错（`flash`） |
| `SLICE-MP-04` | W2（`MP-01`） | `app/actions/data.ts`, `lib/meal-prep-utils.ts`, `lib/meal-prep-utils.test.ts` | `calculateServerFreshnessToken`, `CoinsManager.tsx` | `bun test lib/meal-prep-utils.test.ts` 全绿 + `typecheck` 0 错（`inherit`） |
| `SLICE-MP-05` | W2（`MP-01,02`） | `components/meal-prep/ShoppingListTab.tsx` | `hooks/useMealPrep.ts`, `components/CoinsManager.tsx` | 4 渠道/筛选/CRUD/新一轮；`typecheck` 0 错且 ≤350L（`inherit`） |
| `SLICE-MP-06` | W2（`MP-01,02`） | `components/meal-prep/MealPlanTab.tsx`, `components/meal-prep/EmergencyTab.tsx` | `hooks/useMealPrep.ts`, `app/actions/data.ts` | 周二序章→周末/高亮今天/厨具参数/逃生舱；均 ≤350L（`inherit`） |
| `SLICE-MP-07` | W3（`MP-04,05,06`） | `hooks/useMealPrep.ts`, `components/MealPrepManager.tsx`, `app/meal-prep/page.tsx` | `components/jotai-hydrate.tsx`, `components/CoinsManager.tsx`, `hooks/useCoins.tsx` | `typecheck`+`lint`+`build` 0 错；防刷领奖与 `coinsAtom` 同步（`inherit`） |
| `SLICE-MP-08` | W3（`MP-02,07`） | `messages/{ca,de,es,fr,ja,ko,ru}.json`, `docs/engineering/CODE_REGISTRY.md` | 业务源码、`messages/{zh,en}.json` | 9 语种 `missing=0` + `check-scope --strict` 通过（`flash`） |
