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
  canClaimDayReward,
  canClaimShoppingReward,
  getCurrentWeekKey,
  getTodayDateKey,
  getTodayMealDayId,
  getWeeklyShoppingProgress,
  resetShoppingWeeklyRound,
  resetWeekMealSteps,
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
});
