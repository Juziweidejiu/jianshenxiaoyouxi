'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, Clock, Flame, Utensils, Zap } from 'lucide-react';
import type { EmergencyPlan } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export interface EmergencyTabProps {
  emergencyPlan: EmergencyPlan;
  onUpdateEmergencyPlan?: (next: EmergencyPlan) => void;
}

export function EmergencyTab({ emergencyPlan }: EmergencyTabProps) {
  const t = useTranslations('MealPrep');

  return (
    <div className="space-y-4">
      <Card className="border-amber-300 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/30">
        <CardContent className="flex items-start gap-3 p-4">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
              {t('emergencyHintTitle')}
            </p>
            <p className="text-sm leading-relaxed text-amber-800/90 dark:text-amber-200/85">
              {emergencyPlan.triggerTimeHint}
            </p>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div className="flex items-center gap-2 px-0.5">
          <Zap className="h-4 w-4 text-amber-500" />
          <h3 className="text-sm font-semibold">{t('emergencyQuickTitle')}</h3>
        </div>

        <div className="space-y-3">
          {emergencyPlan.quickRecipes.map((recipe) => (
            <Card key={recipe.id}>
              <CardHeader className="space-y-2 p-4 pb-3">
                <CardTitle className="text-base leading-snug">{recipe.title}</CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="gap-1 bg-emerald-600 text-white hover:bg-emerald-600 dark:bg-emerald-500">
                    <Clock className="h-3 w-3" />
                    {recipe.durationMinutes} {t('minutesUnit')}
                  </Badge>
                  {recipe.cookware && (
                    <Badge
                      variant="outline"
                      className="gap-1 border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                    >
                      <Flame className="h-3 w-3" />
                      {recipe.cookware}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="px-4 pb-4 pt-0">
                <ol className="space-y-2">
                  {recipe.steps.map((step, index) => (
                    <li
                      key={`${recipe.id}-step-${index}`}
                      className="flex items-start gap-2.5 rounded-lg bg-muted/50 px-3 py-2 text-sm leading-relaxed"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1">{step}</span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2 px-0.5">
          <Utensils className="h-4 w-4 text-sky-500" />
          <h3 className="text-sm font-semibold">{t('emergencyDiningTitle')}</h3>
        </div>

        <Card>
          <CardContent className="p-4">
            <ul className="space-y-2.5">
              {emergencyPlan.diningOutRules.map((rule, index) => (
                <li
                  key={`dining-rule-${index}`}
                  className="flex items-start gap-2.5 rounded-lg border bg-background px-3 py-2.5 text-sm leading-relaxed"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-xs font-semibold text-sky-700 dark:text-sky-300">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">{rule}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

export default EmergencyTab;
