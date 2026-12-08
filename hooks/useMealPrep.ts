'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import { useTranslations } from 'next-intl';
import { addCoins, saveMealPrepData } from '@/app/actions/data';
import { useToast } from '@/hooks/use-toast';
import { coinsAtom, currentUserAtom, settingsAtom } from '@/lib/atoms';
import {
  MEAL_PREP_DAY_REWARD,
  MEAL_PREP_SHOPPING_REWARD,
  canClaimDayReward,
  canClaimShoppingReward,
  getCurrentWeekKey,
  getTodayDateKey,
  getTodayMealDayId,
  resetShoppingWeeklyRound,
  resetWeekMealSteps as resetWeekMealStepsUtil,
} from '@/lib/meal-prep-utils';
import type { EmergencyPlan, MealDayId, MealPrepData, MealPrepStep, ShoppingItem } from '@/lib/types';
import { uuid } from '@/lib/utils';

type DayPlanPatch = { title: string; menuSummary: string; steps: MealPrepStep[] };

export function useMealPrep(initialData: MealPrepData) {
  const t = useTranslations('MealPrep');
  const tCommon = useTranslations('Common');
  const { toast } = useToast();
  const currentUser = useAtomValue(currentUserAtom);
  const settings = useAtomValue(settingsAtom);
  const setCoins = useSetAtom(coinsAtom);

  const [data, setData] = useState<MealPrepData>(initialData);
  const [isSaving, setIsSaving] = useState(false);
  const dataRef = useRef<MealPrepData>(initialData);

  useEffect(() => {
    setData(initialData);
    dataRef.current = initialData;
  }, [initialData]);

  const timezone = settings.system.timezone;
  const weekKey = useMemo(() => getCurrentWeekKey(timezone), [timezone]);
  const todayDateStr = useMemo(() => getTodayDateKey(timezone), [timezone]);
  const todayDayId = useMemo(() => getTodayMealDayId(data.days, timezone), [data.days, timezone]);
  const isShoppingRewardedThisWeek = data.shoppingRewardedCycleId === weekKey;

  const commitChange = useCallback(
    async (
      buildNext: (prev: MealPrepData) => { next: MealPrepData; afterSave?: (userId: string) => Promise<void> }
    ) => {
      if (!currentUser) {
        toast({ title: t('loginRequired'), variant: 'destructive' });
        return;
      }

      const prev = dataRef.current;
      const { next, afterSave } = buildNext(prev);
      dataRef.current = next;
      setData(next);
      setIsSaving(true);

      let saved = false;
      try {
        await saveMealPrepData(next);
        saved = true;
        if (afterSave) await afterSave(currentUser.id);
      } catch (error) {
        dataRef.current = prev;
        setData(prev);
        if (saved) {
          try {
            await saveMealPrepData(prev);
          } catch (rollbackError) {
            console.error('Failed to rollback meal prep data:', rollbackError);
          }
        }
        toast({
          title: tCommon('errorTitle'),
          description: error instanceof Error ? error.message : undefined,
          variant: 'destructive',
        });
      } finally {
        setIsSaving(false);
      }
    },
    [currentUser, t, tCommon, toast]
  );

  const toggleShoppingItem = useCallback(
    async (itemId: string) => {
      await commitChange((prev) => {
        const toggled: MealPrepData = {
          ...prev,
          shoppingItems: prev.shoppingItems.map((item) =>
            item.id === itemId ? { ...item, checked: !item.checked } : item
          ),
        };
        if (!canClaimShoppingReward(toggled, weekKey)) return { next: toggled };
        return {
          next: { ...toggled, shoppingRewardedCycleId: weekKey },
          afterSave: async (userId) => {
            const updatedCoins = await addCoins({
              amount: MEAL_PREP_SHOPPING_REWARD,
              description: '完成本周备菜采购清单',
              type: 'MANUAL_ADJUSTMENT',
              note: `meal-prep:shopping:${weekKey}`,
              userId,
            });
            setCoins(updatedCoins);
            toast({ title: t('rewardShoppingToast') });
          },
        };
      });
    },
    [commitChange, setCoins, t, toast, weekKey]
  );

  const addShoppingItem = useCallback(
    async (item: Omit<ShoppingItem, 'id' | 'checked'>) => {
      await commitChange((prev) => ({
        next: { ...prev, shoppingItems: [...prev.shoppingItems, { ...item, id: uuid(), checked: false }] },
      }));
    },
    [commitChange]
  );

  const updateShoppingItem = useCallback(
    async (itemId: string, patch: Partial<Omit<ShoppingItem, 'id'>>) => {
      await commitChange((prev) => ({
        next: {
          ...prev,
          shoppingItems: prev.shoppingItems.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
        },
      }));
    },
    [commitChange]
  );

  const deleteShoppingItem = useCallback(
    async (itemId: string) => {
      await commitChange((prev) => ({
        next: { ...prev, shoppingItems: prev.shoppingItems.filter((item) => item.id !== itemId) },
      }));
    },
    [commitChange]
  );

  const startNewShoppingRound = useCallback(async () => {
    await commitChange((prev) => ({ next: resetShoppingWeeklyRound(prev) }));
  }, [commitChange]);

  const toggleMealStep = useCallback(
    async (dayId: MealDayId, stepId: string) => {
      await commitChange((prev) => {
        const updated: MealPrepData = {
          ...prev,
          days: prev.days.map((day) =>
            day.id === dayId
              ? { ...day, steps: day.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)) }
              : day
          ),
        };
        if (!canClaimDayReward(updated, dayId, todayDateStr)) return { next: updated };
        const dayLabel = updated.days.find((d) => d.id === dayId)?.label ?? dayId;
        return {
          next: { ...updated, rewardedDates: { ...updated.rewardedDates, [dayId]: todayDateStr } },
          afterSave: async (userId) => {
            const updatedCoins = await addCoins({
              amount: MEAL_PREP_DAY_REWARD,
              description: `完成「${dayLabel}」备菜步骤`,
              type: 'MANUAL_ADJUSTMENT',
              note: `meal-prep:day:${dayId}:${todayDateStr}`,
              userId,
            });
            setCoins(updatedCoins);
            toast({ title: t('rewardDayToast') });
          },
        };
      });
    },
    [commitChange, setCoins, t, toast, todayDateStr]
  );

  const updateDayPlan = useCallback(
    async (dayId: MealDayId, patch: DayPlanPatch) => {
      await commitChange((prev) => ({
        next: {
          ...prev,
          days: prev.days.map((day) =>
            day.id === dayId ? { ...day, title: patch.title, menuSummary: patch.menuSummary, steps: patch.steps } : day
          ),
        },
      }));
    },
    [commitChange]
  );

  const resetWeekMealSteps = useCallback(async () => {
    await commitChange((prev) => ({ next: resetWeekMealStepsUtil(prev) }));
  }, [commitChange]);

  const updateEmergencyPlan = useCallback(
    async (nextPlan: EmergencyPlan) => {
      await commitChange((prev) => ({ next: { ...prev, emergencyPlan: nextPlan } }));
    },
    [commitChange]
  );

  return {
    data, isSaving, todayDayId, todayDateStr, isShoppingRewardedThisWeek,
    toggleShoppingItem, addShoppingItem, updateShoppingItem, deleteShoppingItem,
    startNewShoppingRound, toggleMealStep, updateDayPlan, resetWeekMealSteps, updateEmergencyPlan,
  };
}
