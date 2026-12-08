# CODE_REGISTRY.md · 公共模块与复用资产登记表

> 新建 Hook、工具模块、Atom 或通用 UI 组件前，**先检索本表确认是否已有同类实现**。  
> 新增非测试源码文件后，须同步补充登记（可用 `node scripts/check-scope.mjs --strict` 核验）。

## 1. 状态管理与核心领域模块（`lib/`）
| 路径 | 职责与核心资产 | 备注 / 复用指引 |
| :--- | :--- | :--- |
| `lib/atoms.ts` | Jotai 核心与派生 Atoms（`habitsAtom`、`coinsAtom`、`wishlistAtom`、`usersAtom` 等） | 所有全局状态统一收口于此 |
| `lib/types.ts` | 核心领域 TypeScript 类型定义 | 优先复用或扩展，避免散落重复接口 |
| `lib/zod.ts` | Zod 数据校验 Schema | 表单与 Action/API 入参校验复用 |
| `lib/constants.ts` | 全局常量配置 | 避免魔法数字/字符串硬编码 |
| `lib/utils.ts` | 通用工具函数（含 `utils.test.ts`） | 新增通用纯函数优先评估归入此类目录 |
| `lib/utils/` | 细分工具子模块目录 | 按领域拆分的纯工具集合 |
| `lib/server-helpers.ts` | 服务端通用辅助方法 | Server Actions / API Route 复用 |
| `lib/env.server.ts` | 服务端环境变量读取与校验 | 严禁在客户端组件导入 |
| `lib/backup.ts` | `/data` 自动备份与恢复能力 | 涉及数据安全操作时复用 |
| `lib/scheduler.ts` | 定时任务调度（`node-cron`） | 定时逻辑统一由此管理 |
| `lib/startup-checks.ts` | 启动自检逻辑（含 `startup-checks.test.ts`） | 应用初始化校验 |
| `lib/user-sanitizer.ts` | 用户敏感字段脱敏 | 向前端返回用户数据时必经 |
| `lib/avatar.ts` | 头像路径与处理工具 | 头像相关逻辑复用 |
| `lib/exceptions.ts` | 统一异常类型定义 | 错误处理复用 |
| `lib/i18n/locale-format.ts` | 日期/Luxon/date-fns locale 映射、`formatRRuleLocalized` 本地化规则格式化与 `mapFrequencyErrorKey` 错误键映射 | 国际化格式化与校验提示复用 |
| `lib/i18n/recurrence-model.ts` | 图形化重复规则双向模型（`parseRRuleToConfig` / `buildRRuleFromConfig`）、中文自然重复短语与中文日期解析 | 重复规则解析与构建复用（含 `recurrence-model.test.ts`） |
| `lib/meal-prep-defaults.ts` | 周备菜/采购默认初始化数据（4 渠道 + 5 天主线 + 应急逃生舱） | 备菜默认数据初始化复用 |
| `lib/meal-prep-utils.ts` | 周/日周期键、防刷金币判定、重置纯函数（含 `meal-prep-utils.test.ts`） | 备菜周期计算与防刷判定复用 |

## 2. 业务逻辑 Hooks（`hooks/`）
| 路径 | 职责 | 备注 / 复用指引 |
| :--- | :--- | :--- |
| `hooks/useHabits.tsx` | 习惯增删改查、打卡与共享归属过滤 | 支持 `{ selectedUser?: string }` |
| `hooks/useCoins.tsx` | 金币余额计算与流水操作 | 单用户归属（`userId`） |
| `hooks/useWishlist.tsx` | 心愿单管理与兑换逻辑 | 共享归属（`userIds: string[]`） |
| `hooks/use-toast.ts` | Toast 通知触发 Hook | 全局反馈提示统一入口 |
| `hooks/useMealPrep.ts` | 备菜与采购状态管理、持久化及金币联动 Hook | 备菜与采购模块状态统一入口 |

## 3. 通用工具与类型声明（`utils/`、`types/`）
| 路径 | 职责 | 备注 |
| :--- | :--- | :--- |
| `utils/celebrations.ts` | 打卡/兑换庆祝动效（confetti） | 动效统一入口 |
| `types/next-auth.d.ts` | NextAuth v5 会话与用户类型扩展 | 认证类型单一来源 |

## 4. 可复用基础与通用 UI 组件（`components/`）
| 路径 | 职责 | 备注 |
| :--- | :--- | :--- |
| `components/ui/*` | shadcn/ui 基础组件库（Dialog/Select/Switch/Toast 等） | UI 原语优先从此复用 |
| `components/ConfirmDialog.tsx` | 二次确认弹窗 | 删除/敏感操作复用 |
| `components/ModalOverlay.tsx` | 通用弹窗遮罩层 | 自定义弹窗复用 |
| `components/EmptyState.tsx` | 空态展示组件 | 列表无数据时复用 |
| `components/LoadingSpinner.tsx` | 加载态指示器 | 异步加载态复用 |
| `components/PermissionError.tsx` | 无权限错误提示组件 | 权限拦截复用 |
| `components/PermissionSelector.tsx` | 权限/归属选择器 | 管理员/共享归属复用 |
| `components/EmojiPickerButton.tsx` | Emoji 选择按钮 | 习惯/心愿单图标编辑复用 |
| `components/FormattedNumber.tsx` | 数值格式化展示 | 金币/计数展示复用 |
| `components/DynamicTime.tsx` / `DynamicTimeNoSSR.tsx` | 客户端动态时间展示（防 SSR hydration 报错） | 时间展示优先复用 |
| `components/UserSelectModal.tsx` | 用户选择弹窗 | 多用户/管理员场景复用 |
| `components/linkify.tsx` | 文本自动链接渲染 | 描述类文本复用 |
| `components/jotai-hydrate.tsx` / `jotai-providers.tsx` | Jotai SSR 水合与 Provider | 全局状态容器 |
| `components/RecurrenceBuilder.tsx` | 可视化重复规则构建器组件（支持 6 种模式、结束条件与实时预览，锁定按天间隔为 1 兼容引擎约束） | 习惯/任务重复周期配置复用 |

## 5. 核心业务页面组件索引（供定位，改前先查范围锁）
- 习惯模块：`HabitList.tsx`、`HabitItem.tsx`、`AddEditHabitModal.tsx`、`HabitCalendar.tsx`、`HabitHeatmap.tsx`、`HabitStreak.tsx`、`HabitContextMenuItems.tsx`、`DailyOverview.tsx`、`CompletionCountBadge.tsx`
- 金币模块：`CoinsManager.tsx`（含管理员切换下拉参考模式）、`CoinBalance.tsx`（含单测）、`TodayEarnedCoins.tsx`、`TransactionNoteEditor.tsx`
- 心愿单模块：`WishlistManager.tsx`、`WishlistItem.tsx`、`AddEditWishlistItemModal.tsx`
- 导航与用户：`Dashboard.tsx`、`Layout.tsx`、`Header.tsx`、`HeaderActions.tsx`、`Navigation.tsx`、`DesktopNavDisplay.tsx`、`MobileNavDisplay.tsx`、`Profile.tsx`、`UserForm.tsx`、`NotificationBell.tsx`、`NotificationDropdown.tsx`
- 扩展功能：`PomodoroTimer.tsx`、`DrawingCanvas.tsx`、`DrawingModal.tsx`、`DrawingDisplay.tsx`
- 备菜模块：`components/MealPrepManager.tsx`、`components/meal-prep/ShoppingListTab.tsx`、`components/meal-prep/MealPlanTab.tsx`、`components/meal-prep/EmergencyTab.tsx`、`components/meal-prep/MacroBadges.tsx`（备菜页面薄外壳、3 个子 Tab 组件与营养克重展示组件 `StepMacroPill` / `DayMacroSummary`）
