import { DateTime } from 'luxon';
import type {
  MealDayId,
  MealDayPlan,
  MealPrepData,
  MealPrepStep,
  NutritionMacros,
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

export function calcCaloriesFromMacros(
  protein: number,
  carbs: number,
  fat: number
): number {
  return Math.round(protein * 4 + carbs * 4 + fat * 9);
}

function sumMacrosList(steps: MealPrepStep[]): NutritionMacros {
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let calories = 0;

  for (const step of steps) {
    if (!step.macros) continue;
    protein += step.macros.protein;
    carbs += step.macros.carbs;
    fat += step.macros.fat;
    calories += step.macros.calories;
  }

  return {
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
    calories: Math.round(calories),
  };
}

export function sumDayMacros(steps: MealPrepStep[]): NutritionMacros {
  return sumMacrosList(steps);
}

export function sumConsumedMacros(steps: MealPrepStep[]): NutritionMacros {
  return sumMacrosList(steps.filter((step) => step.done));
}

export function backfillDefaultMacros(
  days: MealDayPlan[],
  defaultDays: MealDayPlan[]
): MealDayPlan[] {
  const defaultDayMap = new Map(defaultDays.map((day) => [day.id, day]));

  return days.map((day) => {
    const defaultDay = defaultDayMap.get(day.id);
    if (!defaultDay) return day;

    const defaultStepMap = new Map(
      defaultDay.steps.map((step) => [step.id, step])
    );

    const steps = day.steps.map((step) => {
      const defaultStep = defaultStepMap.get(step.id);
      if (!defaultStep) return step;

      const needsMacros = !step.macros && Boolean(defaultStep.macros);
      const needsIngredients =
        (!step.ingredients || step.ingredients.length === 0) &&
        Boolean(defaultStep.ingredients && defaultStep.ingredients.length > 0);

      if (!needsMacros && !needsIngredients) return step;

      return {
        ...step,
        ...(needsMacros && defaultStep.macros
          ? { macros: { ...defaultStep.macros } }
          : {}),
        ...(needsIngredients && defaultStep.ingredients
          ? { ingredients: [...defaultStep.ingredients] }
          : {}),
      };
    });

    const targetMacros =
      day.targetMacros ??
      (defaultDay.targetMacros ? { ...defaultDay.targetMacros } : undefined);

    return targetMacros
      ? { ...day, targetMacros, steps }
      : { ...day, steps };
  });
}
