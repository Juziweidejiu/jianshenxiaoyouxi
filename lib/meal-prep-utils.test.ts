import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';
import { DateTime } from 'luxon';
import type * as MealPrepDefaultsModule from './meal-prep-defaults';
import type * as MealPrepUtilsModule from './meal-prep-utils';

const loadTsModule = createRequire(import.meta.url);
const { getDefaultMealPrepData } = loadTsModule('./meal-prep-defaults.ts') as typeof MealPrepDefaultsModule;
const {
  MEAL_PREP_DAY_REWARD,
  MEAL_PREP_SHOPPING_REWARD,
  backfillDefaultMacros,
  calcCaloriesFromMacros,
  canClaimDayReward,
  canClaimShoppingReward,
  getCurrentWeekKey,
  getTodayDateKey,
  getTodayMealDayId,
  getWeeklyShoppingProgress,
  resetShoppingWeeklyRound,
  resetWeekMealSteps,
  sumConsumedMacros,
  sumDayMacros,
} = loadTsModule('./meal-prep-utils.ts') as typeof MealPrepUtilsModule;

describe('meal-prep defaults & utils', () => {
  it('validates default data integrity (4 channels, 5 days, no microwave)', () => {
    const data = getDefaultMealPrepData();
    const channels = new Set(data.shoppingItems.map((item) => item.channel));
    assert.deepEqual(channels, new Set(['jiajiayue', 'stall', 'jd', 'taobao']));
    assert.deepEqual(data.days.map((d) => d.id), ['tue', 'wed', 'thu', 'fri', 'weekend']);
    assert.equal(JSON.stringify(data).includes('微波炉'), false);
    assert.equal(MEAL_PREP_SHOPPING_REWARD, 15);
    assert.equal(MEAL_PREP_DAY_REWARD, 20);
  });

  it('formats weekKey, dateKey and maps weekday including Monday fallback & weekend', () => {
    const data = getDefaultMealPrepData();
    const mon = DateTime.fromISO('2026-12-07T09:00:00', { zone: 'Asia/Shanghai' });
    const wed = DateTime.fromISO('2026-12-09T12:00:00', { zone: 'Asia/Shanghai' });
    const sat = DateTime.fromISO('2026-12-12T10:00:00', { zone: 'Asia/Shanghai' });
    const sun = DateTime.fromISO('2026-12-13T18:00:00', { zone: 'Asia/Shanghai' });

    assert.equal(getCurrentWeekKey('Asia/Shanghai', mon), '2026-W50');
    assert.equal(getTodayDateKey('Asia/Shanghai', wed), '2026-12-09');
    assert.equal(getTodayMealDayId(data.days, 'Asia/Shanghai', mon), 'tue');
    assert.equal(getTodayMealDayId(data.days, 'Asia/Shanghai', wed), 'wed');
    assert.equal(getTodayMealDayId(data.days, 'Asia/Shanghai', sat), 'weekend');
    assert.equal(getTodayMealDayId(data.days, 'Asia/Shanghai', sun), 'weekend');
  });

  it('prevents shopping reward farming on same-week reset & preserves pantry state', () => {
    const base = getDefaultMealPrepData();
    const week1 = '2026-W50';
    const week2 = '2026-W51';

    assert.equal(canClaimShoppingReward(base, week1), false);

    const allChecked = {
      ...base,
      shoppingItems: base.shoppingItems.map((item) =>
        item.category === 'weekly' || item.id === 'shop-jjy-6'
          ? { ...item, checked: true }
          : item
      ),
    };
    const progress = getWeeklyShoppingProgress(allChecked.shoppingItems);
    assert.equal(progress.checked, progress.total);
    assert.equal(progress.percent, 100);
    assert.equal(canClaimShoppingReward(allChecked, week1), true);

    const rewarded = { ...allChecked, shoppingRewardedCycleId: week1 };
    const reset = resetShoppingWeeklyRound(rewarded);
    assert.equal(reset.shoppingCycleId, 'cycle-2');
    assert.equal(reset.shoppingRewardedCycleId, week1);
    assert.equal(
      reset.shoppingItems.filter((i) => i.category === 'weekly').every((i) => !i.checked),
      true
    );
    assert.equal(reset.shoppingItems.find((i) => i.id === 'shop-jjy-6')?.checked, true);

    const recheckedSameWeek = {
      ...reset,
      shoppingItems: reset.shoppingItems.map((i) =>
        i.category === 'weekly' ? { ...i, checked: true } : i
      ),
    };
    assert.equal(canClaimShoppingReward(recheckedSameWeek, week1), false);
    assert.equal(canClaimShoppingReward(recheckedSameWeek, week2), true);
  });

  it('prevents day reward farming on same-day reset and unlocks next day', () => {
    const base = getDefaultMealPrepData();
    const today = '2026-12-09';
    const tomorrow = '2026-12-10';

    assert.equal(canClaimDayReward(base, 'wed', today), false);

    const wedDone = {
      ...base,
      days: base.days.map((d) =>
        d.id === 'wed'
          ? { ...d, steps: d.steps.map((s) => ({ ...s, done: true })) }
          : d
      ),
    };
    assert.equal(canClaimDayReward(wedDone, 'wed', today), true);

    const rewarded = { ...wedDone, rewardedDates: { ...wedDone.rewardedDates, wed: today } };
    const reset = resetWeekMealSteps(rewarded);
    assert.equal(reset.rewardedDates.wed, today);
    assert.equal(reset.days.every((d) => d.steps.every((s) => !s.done)), true);

    const wedRedoneSameDay = {
      ...reset,
      days: reset.days.map((d) =>
        d.id === 'wed'
          ? { ...d, steps: d.steps.map((s) => ({ ...s, done: true })) }
          : d
      ),
    };
    assert.equal(canClaimDayReward(wedRedoneSameDay, 'wed', today), false);
    assert.equal(canClaimDayReward(wedRedoneSameDay, 'wed', tomorrow), true);
  });

  it('calculates calories from macros with rounding', () => {
    assert.equal(calcCaloriesFromMacros(0, 0, 0), 0);
    assert.equal(calcCaloriesFromMacros(130, 200, 55), 1815);
    assert.equal(calcCaloriesFromMacros(12.3, 20.1, 5.2), 176);
  });

  it('sums day & consumed macros accurately and keeps wed/thu/fri defaults in target range', () => {
    assert.deepEqual(
      sumDayMacros([
        { id: 's-none', text: '无营养数据步骤', done: true },
      ]),
      { protein: 0, carbs: 0, fat: 0, calories: 0 }
    );

    const fractionalSteps = [
      {
        id: 's1',
        text: 'step 1',
        done: true,
        macros: { protein: 10.4, carbs: 20.4, fat: 5.4, calories: 171.8 },
      },
      {
        id: 's2',
        text: 'step 2',
        done: false,
        macros: { protein: 15.2, carbs: 30.2, fat: 4.2, calories: 219.4 },
      },
      {
        id: 's3',
        text: 'step 3',
        done: true,
      },
    ];

    assert.deepEqual(sumDayMacros(fractionalSteps), {
      protein: 26,
      carbs: 51,
      fat: 10,
      calories: 391,
    });
    assert.deepEqual(sumConsumedMacros(fractionalSteps), {
      protein: 10,
      carbs: 20,
      fat: 5,
      calories: 172,
    });

    const data = getDefaultMealPrepData();
    for (const dayId of ['wed', 'thu', 'fri'] as const) {
      const day = data.days.find((d) => d.id === dayId);
      assert.ok(day, `missing default day: ${dayId}`);
      const totals = sumDayMacros(day.steps);
      assert.ok(
        totals.protein >= 120 && totals.protein <= 145,
        `${dayId} protein ${totals.protein} out of [120, 145]`
      );
      assert.ok(
        totals.carbs >= 170 && totals.carbs <= 225,
        `${dayId} carbs ${totals.carbs} out of [170, 225]`
      );
    }
  });

  it('backfills missing targetMacros and step macros without overwriting user edits', () => {
    const defaults = getDefaultMealPrepData();
    const wedDefault = defaults.days.find((d) => d.id === 'wed');
    assert.ok(wedDefault);

    const legacyDays = defaults.days.map((day) => {
      if (day.id === 'wed') {
        const { targetMacros: _omitTarget, ...dayWithoutTarget } = day;
        return {
          ...dayWithoutTarget,
          steps: day.steps.map((step) => {
            if (step.id === 'wed-1') {
              return {
                ...step,
                text: '用户自定义练前餐',
                done: true,
                macros: { protein: 8, carbs: 30, fat: 2, calories: 170 },
              };
            }
            if (step.id === 'wed-2') {
              const { macros: _omitMacros, ...stepWithoutMacros } = step;
              return { ...stepWithoutMacros, done: true };
            }
            const { macros: _omitMacros, ...stepWithoutMacros } = step;
            return stepWithoutMacros;
          }),
        };
      }
      if (day.id === 'thu') {
        return {
          ...day,
          targetMacros: { protein: 140, carbs: 190, fat: 50, calories: 1770 },
        };
      }
      return day;
    });

    const backfilled = backfillDefaultMacros(legacyDays, defaults.days);
    const wedResult = backfilled.find((d) => d.id === 'wed');
    const thuResult = backfilled.find((d) => d.id === 'thu');
    assert.ok(wedResult);
    assert.ok(thuResult);

    assert.deepEqual(wedResult.targetMacros, wedDefault.targetMacros);
    assert.deepEqual(thuResult.targetMacros, {
      protein: 140,
      carbs: 190,
      fat: 50,
      calories: 1770,
    });

    const wed1 = wedResult.steps.find((s) => s.id === 'wed-1');
    const wed2 = wedResult.steps.find((s) => s.id === 'wed-2');
    const wed2Default = wedDefault.steps.find((s) => s.id === 'wed-2');
    assert.equal(wed1?.text, '用户自定义练前餐');
    assert.equal(wed1?.done, true);
    assert.deepEqual(wed1?.macros, { protein: 8, carbs: 30, fat: 2, calories: 170 });

    assert.equal(wed2?.done, true);
    assert.deepEqual(wed2?.macros, wed2Default?.macros);
  });

  it('provides non-empty ingredients for every wed/thu/fri meal step with macros', () => {
    const data = getDefaultMealPrepData();
    for (const dayId of ['wed', 'thu', 'fri'] as const) {
      const day = data.days.find((d) => d.id === dayId);
      assert.ok(day, `missing default day: ${dayId}`);
      const mealSteps = day.steps.filter((s) => Boolean(s.macros));
      assert.ok(mealSteps.length > 0, `no meal steps with macros on ${dayId}`);
      for (const step of mealSteps) {
        assert.ok(
          Array.isArray(step.ingredients) && step.ingredients.length > 0,
          `${dayId}:${step.id} missing non-empty ingredients`
        );
      }
    }
  });

  it('backfills missing or empty ingredients without overwriting custom user ingredients', () => {
    const defaults = getDefaultMealPrepData();
    const wedDefault = defaults.days.find((d) => d.id === 'wed');
    assert.ok(wedDefault);

    const legacyDays = defaults.days.map((day) => {
      if (day.id !== 'wed') return day;
      return {
        ...day,
        steps: day.steps.map((step) => {
          if (step.id === 'wed-1') {
            return {
              ...step,
              ingredients: ['自定义黑咖啡 200ml', '全麦吐司 1片(35g)'],
            };
          }
          if (step.id === 'wed-2') {
            const { ingredients: _omitIngredients, ...stepWithoutIngredients } = step;
            return stepWithoutIngredients;
          }
          if (step.id === 'wed-4') {
            return {
              ...step,
              ingredients: [],
            };
          }
          return step;
        }),
      };
    });

    const backfilled = backfillDefaultMacros(legacyDays, defaults.days);
    const wedResult = backfilled.find((d) => d.id === 'wed');
    assert.ok(wedResult);

    const wed1 = wedResult.steps.find((s) => s.id === 'wed-1');
    const wed2 = wedResult.steps.find((s) => s.id === 'wed-2');
    const wed4 = wedResult.steps.find((s) => s.id === 'wed-4');
    const wed2Default = wedDefault.steps.find((s) => s.id === 'wed-2');
    const wed4Default = wedDefault.steps.find((s) => s.id === 'wed-4');

    assert.deepEqual(wed1?.ingredients, ['自定义黑咖啡 200ml', '全麦吐司 1片(35g)']);
    assert.deepEqual(wed2?.ingredients, wed2Default?.ingredients);
    assert.deepEqual(wed4?.ingredients, wed4Default?.ingredients);
  });
});
