'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CheckCircle2, Circle, ChevronDown, ChevronUp, Pencil, Plus, Trash2, RotateCcw, Flame, Coins } from 'lucide-react';
import type { MealDayId, MealDayPlan, MealPrepStep, NutritionMacros } from '@/lib/types';
import { calcCaloriesFromMacros, sumConsumedMacros, sumDayMacros } from '@/lib/meal-prep-utils';
import { DayMacroSummary, StepIngredientsList, StepMacroPill } from '@/components/meal-prep/MacroBadges';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

type MacroField = keyof NutritionMacros;
type MacroInput = Record<MacroField, string>;
type DraftStep = MealPrepStep & { macroInput: MacroInput; ingredientsInput: string };

const toMacroInput = (m?: NutritionMacros): MacroInput => ({
  protein: m ? String(m.protein) : '', carbs: m ? String(m.carbs) : '',
  fat: m ? String(m.fat) : '', calories: m ? String(m.calories) : '',
});

const parseMacroInput = (input: MacroInput): NutritionMacros | undefined => {
  if (!Object.values(input).some((v) => v.trim() !== '')) return undefined;
  const n = (v: string) => { const x = Number(v.trim()); return Number.isFinite(x) && x > 0 ? Math.round(x * 10) / 10 : 0; };
  const [protein, carbs, fat] = [n(input.protein), n(input.carbs), n(input.fat)];
  const calories = input.calories.trim() !== '' ? Math.round(n(input.calories)) : calcCaloriesFromMacros(protein, carbs, fat);
  return { protein, carbs, fat, calories };
};

export interface MealPlanTabProps {
  days: MealDayPlan[];
  todayDayId: MealDayId;
  rewardedDates: Record<string, string>;
  todayDateStr: string;
  onToggleStep: (dayId: MealDayId, stepId: string) => void;
  onUpdateDay: (dayId: MealDayId, patch: { title: string; menuSummary: string; steps: MealPrepStep[] }) => void;
  onResetWeekSteps: () => void;
}

export function MealPlanTab({
  days,
  todayDayId,
  rewardedDates,
  todayDateStr,
  onToggleStep,
  onUpdateDay,
  onResetWeekSteps,
}: MealPlanTabProps) {
  const t = useTranslations('MealPrep');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => ({ [todayDayId]: true }));
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [editingDayId, setEditingDayId] = useState<MealDayId | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [draftSteps, setDraftSteps] = useState<DraftStep[]>([]);

  const todayPlan = days.find((d) => d.id === todayDayId);

  const toggleExpand = (dayId: MealDayId) => {
    setExpandedIds((prev) => ({ ...prev, [dayId]: !prev[dayId] }));
  };

  const openEditDialog = (day: MealDayPlan) => {
    setEditingDayId(day.id);
    setDraftTitle(day.title);
    setDraftSummary(day.menuSummary);
    setDraftSteps(day.steps.map((s) => ({
      ...s,
      macroInput: toMacroInput(s.macros),
      ingredientsInput: s.ingredients?.join('\n') ?? '',
    })));
  };

  const handleAddDraftStep = () => {
    const id = `${editingDayId ?? 'day'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setDraftSteps((prev) => [...prev, { id, text: '', cookware: '', done: false, macroInput: toMacroInput(), ingredientsInput: '' }]);
  };
  const handleChangeDraftStep = (index: number, field: 'text' | 'cookware' | 'ingredientsInput', value: string) =>
    setDraftSteps((prev) => prev.map((step, i) => (i === index ? { ...step, [field]: value } : step)));
  const handleChangeDraftMacro = (index: number, field: MacroField, value: string) =>
    setDraftSteps((prev) =>
      prev.map((step, i) => (i === index ? { ...step, macroInput: { ...step.macroInput, [field]: value } } : step))
    );
  const handleRemoveDraftStep = (index: number) =>
    setDraftSteps((prev) => prev.filter((_, i) => i !== index));

  const handleSaveEdit = () => {
    if (!editingDayId) return;
    const cleanedSteps: MealPrepStep[] = draftSteps
      .map(({ macroInput, ingredientsInput, ...s }) => {
        const ingredients = ingredientsInput.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
        return {
          ...s,
          text: s.text.trim(),
          cookware: s.cookware?.trim() || undefined,
          macros: parseMacroInput(macroInput),
          ingredients: ingredients.length > 0 ? ingredients : undefined,
        };
      })
      .filter((s) => s.text.length > 0);
    onUpdateDay(editingDayId, {
      title: draftTitle.trim(),
      menuSummary: draftSummary.trim(),
      steps: cleanedSteps,
    });
    setEditingDayId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 text-sm font-medium">
            {todayPlan ? (
              <>
                <Badge className="bg-emerald-600 text-white hover:bg-emerald-600 dark:bg-emerald-500">
                  {t('todayBadge')}
                </Badge>
                <span className="truncate">{todayPlan.label} · {todayPlan.title}</span>
              </>
            ) : (
              <span>{t('tabMealPlan')}</span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{t('subtitle')}</p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setConfirmResetOpen(true)}
          className="h-10 shrink-0 gap-1.5 self-start sm:self-auto"
        >
          <RotateCcw className="h-4 w-4" />
          {t('resetWeekSteps')}
        </Button>
      </div>

      <div className="space-y-3">
        {days.map((day) => {
          const isToday = day.id === todayDayId;
          const isExpanded = Boolean(expandedIds[day.id]);
          const doneCount = day.steps.filter((s) => s.done).length;
          const isRewardedToday = rewardedDates[day.id] === todayDateStr;
          const planned = sumDayMacros(day.steps);
          const consumed = sumConsumedMacros(day.steps);

          return (
            <Card
              key={day.id}
              className={cn(
                'overflow-hidden transition-colors',
                isToday && 'border-2 border-emerald-500/80 bg-emerald-50/30 dark:border-emerald-500/70 dark:bg-emerald-950/15'
              )}
            >
              <CardHeader className="p-0">
                <button
                  type="button"
                  onClick={() => toggleExpand(day.id)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-start justify-between gap-3 p-4 text-left transition-colors hover:bg-accent/40 active:bg-accent/60"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{day.label}</span>
                      {isToday && (
                        <Badge className="bg-emerald-600 text-white hover:bg-emerald-600 dark:bg-emerald-500">{t('todayBadge')}</Badge>
                      )}
                      <Badge variant="secondary" className="font-mono text-xs">{doneCount}/{day.steps.length}</Badge>
                      {(isToday || isRewardedToday) && (
                        <Badge
                          variant={isRewardedToday ? 'default' : 'outline'}
                          className={cn(
                            'gap-1 text-xs font-normal',
                            isRewardedToday
                              ? 'bg-amber-500 text-white hover:bg-amber-500 dark:bg-amber-600'
                              : 'border-amber-400/70 text-amber-700 dark:border-amber-700 dark:text-amber-300'
                          )}
                        >
                          <Coins className="h-3 w-3" />
                          {isRewardedToday ? t('rewardDayDone') : t('rewardDayHint')}
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-base leading-snug">{day.title}</CardTitle>
                    {planned.calories > 0 && (
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {t('macroProtein')} {Math.round(planned.protein)}{t('macroGramUnit')} · {t('macroCarbs')} {Math.round(planned.carbs)}{t('macroGramUnit')} · {Math.round(planned.calories)} kcal
                      </p>
                    )}
                  </div>
                  <span className="mt-1 shrink-0 rounded-full p-1 text-muted-foreground">
                    {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                  </span>
                </button>
              </CardHeader>

              {isExpanded && (
                <CardContent className="space-y-3 border-t px-4 pb-4 pt-3">
                  {day.menuSummary && (
                    <CardDescription className="rounded-lg bg-muted/60 px-3 py-2 text-xs leading-relaxed text-foreground/85">
                      {day.menuSummary}
                    </CardDescription>
                  )}
                  <DayMacroSummary planned={planned} consumed={consumed} target={day.targetMacros} />

                  <div className="space-y-2">
                    {day.steps.map((step) => (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => onToggleStep(day.id, step.id)}
                        className={cn(
                          'flex min-h-[46px] w-full items-start gap-3 rounded-lg border p-3 text-left transition-all active:scale-[0.99]',
                          step.done
                            ? 'border-border/60 bg-muted/40'
                            : 'border-border bg-background hover:border-emerald-400/60 hover:bg-accent/30'
                        )}
                      >
                        <span className="mt-0.5 shrink-0">
                          {step.done ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Circle className="h-5 w-5 text-muted-foreground" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p className={cn('text-sm leading-relaxed', step.done && 'text-muted-foreground line-through opacity-75')}>
                            {step.text}
                          </p>
                          <StepIngredientsList ingredients={step.ingredients} />
                          {(step.cookware || step.macros) && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {step.cookware && (
                                <Badge variant="outline" className="gap-1 border-amber-300 bg-amber-50 text-[11px] font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                                  <Flame className="h-3 w-3" />
                                  {step.cookware}
                                </Badge>
                              )}
                              {step.macros && <StepMacroPill macros={step.macros} />}
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="flex justify-end pt-1">
                    <Button type="button" variant="edit" size="sm" onClick={() => openEditDialog(day)} className="h-9 gap-1.5">
                      <Pencil className="h-3.5 w-3.5" />
                      {t('editDay')}
                    </Button>
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      <ConfirmDialog
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => { onResetWeekSteps(); setConfirmResetOpen(false); }}
        title={t('resetWeekSteps')}
        message={t('resetWeekStepsConfirm')}
      />

      <Dialog open={editingDayId !== null} onOpenChange={(open) => !open && setEditingDayId(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('editDay')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t('dayTitle')}</label>
              <Input value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t('daySummary')}</label>
              <Textarea rows={2} value={draftSummary} onChange={(e) => setDraftSummary(e.target.value)} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-muted-foreground">{t('daySteps')}</label>
                <Button type="button" variant="outline" size="sm" onClick={handleAddDraftStep}>
                  <Plus className="h-3.5 w-3.5" />
                  {t('addStep')}
                </Button>
              </div>
              <div className="space-y-2.5">
                {draftSteps.map((step, idx) => (
                  <div key={step.id} className="space-y-2 rounded-lg border bg-muted/30 p-2.5">
                    <div className="flex items-start gap-2">
                      <Textarea
                        rows={2}
                        placeholder={t('stepText')}
                        value={step.text}
                        onChange={(e) => handleChangeDraftStep(idx, 'text', e.target.value)}
                        className="flex-1 text-sm"
                      />
                      <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveDraftStep(idx)} className="shrink-0 text-destructive hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <Input
                      placeholder={t('stepCookware')}
                      value={step.cookware ?? ''}
                      onChange={(e) => handleChangeDraftStep(idx, 'cookware', e.target.value)}
                      className="h-8 text-xs"
                    />
                    <label className="block space-y-1">
                      <span className="block text-[10px] font-medium text-muted-foreground">{t('stepIngredientsLabel')}</span>
                      <Textarea
                        rows={2}
                        placeholder={t('stepIngredientsPlaceholder')}
                        value={step.ingredientsInput}
                        onChange={(e) => handleChangeDraftStep(idx, 'ingredientsInput', e.target.value)}
                        className="text-xs"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {([
                        ['protein', `${t('macroProtein')}(${t('macroGramUnit')})`],
                        ['carbs', `${t('macroCarbs')}(${t('macroGramUnit')})`],
                        ['fat', `${t('macroFat')}(${t('macroGramUnit')})`],
                        ['calories', `${t('macroCalories')}(kcal)`],
                      ] as const).map(([field, label]) => (
                        <label key={field} className="space-y-0.5">
                          <span className="block text-[10px] text-muted-foreground">{label}</span>
                          <Input type="number" min={0} step="any" placeholder="0" value={step.macroInput[field]} onChange={(e) => handleChangeDraftMacro(idx, field, e.target.value)} className="h-7 px-2 text-xs tabular-nums" />
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setEditingDayId(null)}>{t('cancel')}</Button>
            <Button type="button" onClick={handleSaveEdit}>{t('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default MealPlanTab;
