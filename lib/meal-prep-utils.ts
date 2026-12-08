import { DateTime } from 'luxon';
import type {
  MealDayId,
  MealDayPlan,
  MealPrepData,
  ShoppingItem,
} from '@/lib/types';

export const MEAL_PREP_SHOPPING_REWARD = 15;
export const MEAL_PREP_DAY_REWARD = 20;

const DEFAULT_TIMEZONE = 'Asia/Shanghai';

function resolveDateTime(timezone?: string, now?: DateTime): DateTime<true> {
  const zone = timezone || DEFAULT_TIMEZONE;
  const candidate = (now ?? DateTime.now()).setZone(zone);
  if (candidate.isValid) {
    return candidate;
  }
  const nowInZone = DateTime.now().setZone(zone);
  if (nowInZone.isValid) {
    return nowInZone;
  }
  const shanghaiNow = DateTime.now().setZone(DEFAULT_TIMEZONE);
  return shanghaiNow.isValid ? shanghaiNow : DateTime.now();
}

function advanceCycleId(current: string): string {
  const match = /^(.*?)(\d+)$/.exec(current);
  if (match) {
    return `${match[1]}${Number(match[2]) + 1}`;
  }
  return `${current}-2`;
}

export function getCurrentWeekKey(timezone?: string, now?: DateTime): string {
  const dt = resolveDateTime(timezone, now);
  return `${dt.weekYear}-W${String(dt.weekNumber).padStart(2, '0')}`;
}

export function getTodayDateKey(timezone?: string, now?: DateTime): string {
  return resolveDateTime(timezone, now).toFormat('yyyy-MM-dd');
}

export function getTodayMealDayId(
  days: MealDayPlan[],
  timezone?: string,
  now?: DateTime
): MealDayId {
  const weekday = resolveDateTime(timezone, now).weekday;
  const matched = days.find((day) => day.weekdayNumbers.includes(weekday));
  return matched ? matched.id : 'tue';
}

export function canClaimShoppingReward(
  data: MealPrepData,
  weekKey: string
): boolean {
  const weeklyItems = data.shoppingItems.filter(
    (item) => item.category === 'weekly'
  );
  return (
    weeklyItems.length > 0 &&
    weeklyItems.every((item) => item.checked) &&
    data.shoppingRewardedCycleId !== weekKey
  );
}

export function canClaimDayReward(
  data: MealPrepData,
  dayId: MealDayId,
  todayDateStr: string
): boolean {
  const day = data.days.find((d) => d.id === dayId);
  return Boolean(
    day &&
      day.steps.length > 0 &&
      day.steps.every((step) => step.done) &&
      data.rewardedDates[dayId] !== todayDateStr
  );
}

export function resetShoppingWeeklyRound(data: MealPrepData): MealPrepData {
  return {
    ...data,
    shoppingCycleId: advanceCycleId(data.shoppingCycleId),
    shoppingItems: data.shoppingItems.map((item) =>
      item.category === 'weekly' ? { ...item, checked: false } : item
    ),
  };
}

export function resetWeekMealSteps(data: MealPrepData): MealPrepData {
  return {
    ...data,
    days: data.days.map((day) => ({
      ...day,
      steps: day.steps.map((step) => ({ ...step, done: false })),
    })),
  };
}

export function getWeeklyShoppingProgress(items: ShoppingItem[]): {
  checked: number;
  total: number;
  percent: number;
} {
  const weeklyItems = items.filter((item) => item.category === 'weekly');
  const total = weeklyItems.length;
  const checked = weeklyItems.filter((item) => item.checked).length;
  const percent = total === 0 ? 0 : Math.round((checked / total) * 100);
  return { checked, total, percent };
}
