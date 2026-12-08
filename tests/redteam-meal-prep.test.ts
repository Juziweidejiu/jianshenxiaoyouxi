import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, it } from 'node:test';
import type * as MealPrepDefaultsModule from '../lib/meal-prep-defaults';
import type * as MealPrepUtilsModule from '../lib/meal-prep-utils';

const loadTsModule = createRequire(import.meta.url);
const { getDefaultMealPrepData } = loadTsModule(
  '../lib/meal-prep-defaults.ts'
) as typeof MealPrepDefaultsModule;
const {
  canClaimDayReward,
  canClaimShoppingReward,
  getCurrentWeekKey,
  getTodayDateKey,
  getTodayMealDayId,
  getWeeklyShoppingProgress,
  resetShoppingWeeklyRound,
} = loadTsModule('../lib/meal-prep-utils.ts') as typeof MealPrepUtilsModule;

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, next));
    } else {
      keys.push(next);
    }
  }
  return keys;
}

describe('Red-Team QA: meal-prep boundary & exception paths', () => {
  it('blocks reward farming when weekly items or day steps are empty (zero-division safe)', () => {
    const base = getDefaultMealPrepData();
    const pantryOnly = {
      ...base,
      shoppingItems: base.shoppingItems
        .filter((item) => item.category === 'pantry')
        .map((item) => ({ ...item, checked: true })),
    };
    assert.deepEqual(getWeeklyShoppingProgress(pantryOnly.shoppingItems), {
      checked: 0,
      total: 0,
      percent: 0,
    });
    assert.equal(canClaimShoppingReward(pantryOnly, '2026-W50'), false);

    const emptyStepsDay = {
      ...base,
      days: base.days.map((d) => (d.id === 'tue' ? { ...d, steps: [] } : d)),
    };
    assert.equal(canClaimDayReward(emptyStepsDay, 'tue', '2026-12-08'), false);
  });

  it('handles non-numeric cycleId, invalid timezone, and empty days gracefully', () => {
    const base = getDefaultMealPrepData();
    const cycle1 = resetShoppingWeeklyRound({ ...base, shoppingCycleId: 'custom' });
    const cycle2 = resetShoppingWeeklyRound(cycle1);
    assert.equal(cycle1.shoppingCycleId, 'custom-2');
    assert.equal(cycle2.shoppingCycleId, 'custom-3');

    assert.match(getCurrentWeekKey('Invalid/Timezone'), /^\d{4}-W\d{2}$/);
    assert.match(getTodayDateKey('Invalid/Timezone'), /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(getTodayMealDayId([], 'Asia/Shanghai'), 'tue');
  });

  it('verifies all 9 locale bundles have Navigation.mealPrep and aligned MealPrep keys (no BOM)', () => {
    const messagesDir = path.join(process.cwd(), 'messages');
    const files = fs.readdirSync(messagesDir).filter((f) => f.endsWith('.json')).sort();
    assert.equal(files.length, 9);

    const enJson = JSON.parse(fs.readFileSync(path.join(messagesDir, 'en.json'), 'utf8')) as {
      Navigation?: Record<string, unknown>;
      MealPrep?: Record<string, unknown>;
    };
    const expectedMealPrepKeys = new Set(flattenKeys(enJson.MealPrep ?? {}));
    assert.equal(expectedMealPrepKeys.size > 0, true);

    for (const file of files) {
      const raw = fs.readFileSync(path.join(messagesDir, file));
      assert.equal(raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, false, `${file} has BOM`);
      const parsed = JSON.parse(raw.toString('utf8')) as {
        Navigation?: Record<string, unknown>;
        MealPrep?: Record<string, unknown>;
      };
      assert.equal(typeof parsed.Navigation?.mealPrep, 'string', `${file} missing Navigation.mealPrep`);
      const actualKeys = new Set(flattenKeys(parsed.MealPrep ?? {}));
      const missing = [...expectedMealPrepKeys].filter((k) => !actualKeys.has(k));
      assert.deepEqual(missing, [], `${file} missing MealPrep keys`);
    }
  });
});
