'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Scale } from 'lucide-react';
import type { NutritionMacros } from '@/lib/types';

export function StepIngredientsList({ ingredients }: { ingredients?: string[] }) {
  const t = useTranslations('MealPrep');

  if (!ingredients || ingredients.length === 0) return null;

  return (
    <div className="space-y-1 rounded-md border border-border/50 bg-muted/40 px-2.5 py-1.5 dark:bg-muted/25">
      <div className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
        <Scale className="h-3 w-3 shrink-0" />
        <span>{t('stepIngredientsLabel')}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {ingredients.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            className="rounded border border-border/60 bg-background/85 px-1.5 py-0.5 text-xs leading-snug text-foreground/90 dark:bg-background/40"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export function StepMacroPill({ macros }: { macros: NutritionMacros }) {
  const t = useTranslations('MealPrep');
  const g = t('macroGramUnit');
  const p = Math.round(macros.protein);
  const c = Math.round(macros.carbs);
  const f = Math.round(macros.fat);
  const kcal = Math.round(macros.calories);

  if (p <= 0 && c <= 0 && f <= 0 && kcal <= 0) return null;

  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 text-[11px] font-medium leading-tight text-muted-foreground tabular-nums dark:bg-muted/30">
      <span className="text-emerald-700 dark:text-emerald-300">
        {t('macroProtein')} {p}{g}
      </span>
      <span aria-hidden="true">·</span>
      <span className="text-amber-700 dark:text-amber-300">
        {t('macroCarbs')} {c}{g}
      </span>
      <span aria-hidden="true">·</span>
      <span>
        {t('macroFat')} {f}{g}
      </span>
      <span aria-hidden="true">·</span>
      <span className="font-semibold text-foreground/85">{kcal} kcal</span>
    </span>
  );
}

export function DayMacroSummary({
  planned,
  consumed,
  target,
}: {
  planned: NutritionMacros;
  consumed: NutritionMacros;
  target?: NutritionMacros;
}) {
  const t = useTranslations('MealPrep');
  const g = t('macroGramUnit');

  if (planned.calories <= 0) return null;

  const items = [
    {
      label: t('macroProtein'),
      val: `${Math.round(consumed.protein)}/${Math.round(planned.protein)}${g}`,
      cls: 'text-emerald-700 dark:text-emerald-300',
    },
    {
      label: t('macroCarbs'),
      val: `${Math.round(consumed.carbs)}/${Math.round(planned.carbs)}${g}`,
      cls: 'text-amber-700 dark:text-amber-300',
    },
    {
      label: t('macroFat'),
      val: `${Math.round(consumed.fat)}/${Math.round(planned.fat)}${g}`,
      cls: 'text-sky-700 dark:text-sky-300',
    },
    {
      label: t('macroCalories'),
      val: `${Math.round(consumed.calories)}/${Math.round(planned.calories)} kcal`,
      cls: 'text-foreground',
    },
  ];

  return (
    <div className="space-y-2 rounded-lg border border-border/70 bg-muted/40 p-2.5 dark:bg-muted/20">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
        <span className="font-medium text-muted-foreground">
          {t('macroDayPlan')} {Math.round(planned.calories)} kcal
          {target && target.calories > 0
            ? ` · ${t('macroTarget')} ${Math.round(target.calories)} kcal`
            : ''}
        </span>
        <span className="font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">
          {t('macroConsumed')} {Math.round(consumed.calories)} / {Math.round(planned.calories)} kcal
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-md border border-border/60 bg-background/80 px-2 py-1.5 text-center"
          >
            <div className="text-[11px] text-muted-foreground">{item.label}</div>
            <div className={`text-xs font-semibold tabular-nums ${item.cls}`}>{item.val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
