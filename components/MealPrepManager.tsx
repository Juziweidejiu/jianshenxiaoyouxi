'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CalendarCheck2, LifeBuoy, Loader2, ShoppingCart } from 'lucide-react';
import EmergencyTab from '@/components/meal-prep/EmergencyTab';
import MealPlanTab from '@/components/meal-prep/MealPlanTab';
import ShoppingListTab from '@/components/meal-prep/ShoppingListTab';
import { useMealPrep } from '@/hooks/useMealPrep';
import type { MealPrepData } from '@/lib/types';
import { cn } from '@/lib/utils';

type MealPrepTab = 'shopping' | 'mealPlan' | 'emergency';

export interface MealPrepManagerProps {
  initialData: MealPrepData;
}

export function MealPrepManager({ initialData }: MealPrepManagerProps) {
  const t = useTranslations('MealPrep');
  const [activeTab, setActiveTab] = useState<MealPrepTab>('shopping');

  const {
    data,
    isSaving,
    todayDayId,
    todayDateStr,
    isShoppingRewardedThisWeek,
    toggleShoppingItem,
    addShoppingItem,
    updateShoppingItem,
    deleteShoppingItem,
    startNewShoppingRound,
    toggleMealStep,
    updateDayPlan,
    resetWeekMealSteps,
    updateEmergencyPlan,
  } = useMealPrep(initialData);

  const tabs: Array<{
    id: MealPrepTab;
    label: string;
    Icon: typeof ShoppingCart;
  }> = [
    { id: 'shopping', label: t('tabShopping'), Icon: ShoppingCart },
    { id: 'mealPlan', label: t('tabMealPlan'), Icon: CalendarCheck2 },
    { id: 'emergency', label: t('tabEmergency'), Icon: LifeBuoy },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            {t('title')}
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {t('subtitle')}
          </p>
        </div>

        {isSaving && (
          <div className="inline-flex items-center gap-1.5 self-start rounded-full border bg-muted/60 px-2.5 py-1 text-xs text-muted-foreground sm:self-auto">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>{t('saving')}</span>
          </div>
        )}
      </header>

      <div
        role="tablist"
        aria-label={t('title')}
        className="grid grid-cols-3 gap-1.5 rounded-xl border bg-muted/50 p-1"
      >
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(id)}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors sm:text-sm',
                isActive
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'shopping' && (
        <ShoppingListTab
          items={data.shoppingItems}
          isCycleRewarded={isShoppingRewardedThisWeek}
          onToggleItem={toggleShoppingItem}
          onAddItem={addShoppingItem}
          onUpdateItem={updateShoppingItem}
          onDeleteItem={deleteShoppingItem}
          onStartNewRound={startNewShoppingRound}
        />
      )}

      {activeTab === 'mealPlan' && (
        <MealPlanTab
          days={data.days}
          todayDayId={todayDayId}
          rewardedDates={data.rewardedDates}
          todayDateStr={todayDateStr}
          onToggleStep={toggleMealStep}
          onUpdateDay={updateDayPlan}
          onResetWeekSteps={resetWeekMealSteps}
        />
      )}

      {activeTab === 'emergency' && (
        <EmergencyTab
          emergencyPlan={data.emergencyPlan}
          onUpdateEmergencyPlan={updateEmergencyPlan}
        />
      )}
    </div>
  );
}

export default MealPrepManager;
