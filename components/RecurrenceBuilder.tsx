'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatRRuleLocalized, getDateFnsLocale } from '@/lib/i18n/locale-format';
import {
  buildRRuleFromConfig,
  normalizeLocalizedRecurrenceInput,
  parseRRuleToConfig,
  type RecurrenceConfig,
  type RecurrenceEndType,
  type RecurrenceMode,
  type WeekdayCode,
} from '@/lib/i18n/recurrence-model';
import { cn } from '@/lib/utils';

export interface RecurrenceBuilderProps {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
}

const MODES = [
  { mode: 'daily', key: 'modeDaily' },
  { mode: 'workdays', key: 'modeWorkdays' },
  { mode: 'weekly', key: 'modeWeekly' },
  { mode: 'monthly', key: 'modeMonthly' },
  { mode: 'yearly', key: 'modeYearly' },
  { mode: 'custom', key: 'modeCustom' },
] as const satisfies readonly { mode: RecurrenceMode; key: string }[];

const WEEKDAYS = [
  { code: 'MO', key: 'weekdayShortMon' },
  { code: 'TU', key: 'weekdayShortTue' },
  { code: 'WE', key: 'weekdayShortWed' },
  { code: 'TH', key: 'weekdayShortThu' },
  { code: 'FR', key: 'weekdayShortFri' },
  { code: 'SA', key: 'weekdayShortSat' },
  { code: 'SU', key: 'weekdayShortSun' },
] as const satisfies readonly { code: WeekdayCode; key: string }[];

const END_TYPES = [
  { type: 'never', key: 'endNever' },
  { type: 'count', key: 'endCount' },
  { type: 'until', key: 'endUntil' },
] as const satisfies readonly { type: RecurrenceEndType; key: string }[];

const INTERVAL_META: Partial<Record<RecurrenceMode, { max: number; unitKey: 'unitWeeks' | 'unitMonths' | 'unitYears' }>> = {
  weekly: { max: 52, unitKey: 'unitWeeks' },
  monthly: { max: 24, unitKey: 'unitMonths' },
  yearly: { max: 10, unitKey: 'unitYears' },
};

function clampInt(raw: string, min: number, max: number): number | null {
  const n = Number.parseInt(raw, 10);
  return Number.isNaN(n) ? null : Math.min(max, Math.max(min, n));
}

function parseYmdLocal(ymd?: string): Date | undefined {
  const m = ymd?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return undefined;
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(dt.getTime()) ? undefined : dt;
}

function formatYmdLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function RecurrenceBuilder({ value, onChange, disabled = false }: RecurrenceBuilderProps) {
  const t = useTranslations('RecurrenceBuilder');
  const locale = useLocale();
  const [config, setConfig] = useState<RecurrenceConfig>(() => parseRRuleToConfig(value));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const lastEmittedRef = useRef<string | null>(null);
  const prevValueRef = useRef<string>(value);

  useEffect(() => {
    if (value === prevValueRef.current) return;
    prevValueRef.current = value;
    if (value === lastEmittedRef.current) {
      lastEmittedRef.current = null;
      return;
    }
    lastEmittedRef.current = null;
    setConfig(parseRRuleToConfig(value));
  }, [value]);

  const emitStructuredConfig = (next: RecurrenceConfig) => {
    const normalized = next.mode === 'daily' || next.mode === 'workdays' ? { ...next, interval: 1 } : next;
    const nextRule = buildRRuleFromConfig(normalized);
    lastEmittedRef.current = nextRule;
    setConfig(normalized);
    onChange(nextRule);
  };

  const handleModeChange = (mode: RecurrenceMode) => {
    if (disabled || mode === config.mode) return;
    if (mode === 'custom') {
      const nextText = config.customText?.trim() || buildRRuleFromConfig(config);
      lastEmittedRef.current = nextText;
      setConfig({ ...config, mode: 'custom', customText: nextText });
      onChange(nextText);
      return;
    }
    const meta = INTERVAL_META[mode];
    const nextInterval = meta ? Math.min(meta.max, Math.max(1, config.interval || 1)) : 1;
    const nextWeekdays: WeekdayCode[] =
      mode === 'workdays' ? ['MO', 'TU', 'WE', 'TH', 'FR'] : config.weekdays.length > 0 ? config.weekdays : ['MO'];
    emitStructuredConfig({ ...config, mode, interval: nextInterval, weekdays: nextWeekdays });
  };

  const handleWeekdayToggle = (code: WeekdayCode) => {
    if (disabled) return;
    const exists = config.weekdays.includes(code);
    if (exists && config.weekdays.length <= 1) return;
    const nextSet = exists ? config.weekdays.filter((c) => c !== code) : [...config.weekdays, code];
    emitStructuredConfig({ ...config, weekdays: WEEKDAYS.map((w) => w.code).filter((c) => nextSet.includes(c)) });
  };

  const handleEndTypeChange = (endType: RecurrenceEndType) => {
    if (disabled || endType === config.endType) return;
    emitStructuredConfig({
      ...config,
      endType,
      count: endType === 'count' ? Math.max(1, config.count ?? 10) : config.count,
    });
  };

  const handleCustomTextChange = (nextText: string) => {
    lastEmittedRef.current = nextText;
    setConfig((prev) => ({ ...prev, mode: 'custom', customText: nextText }));
    onChange(nextText);
  };

  const previewText = useMemo(() => {
    const source =
      config.mode === 'custom'
        ? normalizeLocalizedRecurrenceInput(config.customText ?? '', locale)
        : buildRRuleFromConfig(config);
    return formatRRuleLocalized(source, locale);
  }, [config, locale]);

  const selectedUntilDate = useMemo(() => parseYmdLocal(config.until), [config.until]);
  const intervalMeta = INTERVAL_META[config.mode];
  const daySuffixText = t('daySuffix');

  const renderNumberInput = (val: number, min: number, max: number, onValid: (n: number) => void) => (
    <Input
      type="number"
      min={min}
      max={max}
      value={val}
      disabled={disabled}
      onChange={(e) => {
        const n = clampInt(e.target.value, min, max);
        if (n !== null) onValid(n);
      }}
      className="h-8 w-20"
    />
  );

  return (
    <div className="space-y-3 rounded-md border border-input bg-background/50 p-3">
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">{t('modeLabel')}</Label>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {MODES.map(({ mode, key }) => (
            <Button
              key={mode}
              type="button"
              size="sm"
              variant={config.mode === mode ? 'default' : 'outline'}
              disabled={disabled}
              onClick={() => handleModeChange(mode)}
              className="px-2"
            >
              {t(key)}
            </Button>
          ))}
        </div>
      </div>

      {intervalMeta && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <div className="flex items-center gap-2">
            <span>{t('everyPrefix')}</span>
            {renderNumberInput(config.interval, 1, intervalMeta.max, (n) => emitStructuredConfig({ ...config, interval: n }))}
            <span>{t(intervalMeta.unitKey)}</span>
          </div>

          {config.mode === 'monthly' && (
            <div className="flex items-center gap-2">
              <span>{t('onMonthDay')}</span>
              {renderNumberInput(config.monthDay, 1, 31, (n) => emitStructuredConfig({ ...config, monthDay: n }))}
              {daySuffixText ? <span>{daySuffixText}</span> : null}
            </div>
          )}
        </div>
      )}

      {config.mode === 'weekly' && (
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">{t('onWeekdays')}</Label>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map(({ code, key }) => {
              const active = config.weekdays.includes(code);
              return (
                <Button
                  key={code}
                  type="button"
                  size="sm"
                  variant={active ? 'default' : 'outline'}
                  disabled={disabled}
                  onClick={() => handleWeekdayToggle(code)}
                  className={cn('h-8 min-w-9 px-2.5', !active && 'text-muted-foreground')}
                >
                  {t(key)}
                </Button>
              );
            })}
          </div>
        </div>
      )}

      {config.mode === 'custom' && (
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">{t('customNotice')}</p>
          <Input
            value={config.customText ?? ''}
            placeholder={t('customPlaceholder')}
            disabled={disabled}
            onChange={(e) => handleCustomTextChange(e.target.value)}
          />
        </div>
      )}

      {config.mode !== 'custom' && (
        <div className="space-y-1.5 pt-1">
          <Label className="text-xs text-muted-foreground">{t('endLabel')}</Label>
          <div className="flex flex-wrap items-center gap-2">
            {END_TYPES.map(({ type, key }) => (
              <Button
                key={type}
                type="button"
                size="sm"
                variant={config.endType === type ? 'default' : 'outline'}
                disabled={disabled}
                onClick={() => handleEndTypeChange(type)}
              >
                {t(key)}
              </Button>
            ))}

            {config.endType === 'count' && (
              <div className="flex items-center gap-2 text-sm">
                {renderNumberInput(config.count ?? 10, 1, 9999, (n) => emitStructuredConfig({ ...config, count: n }))}
                <span>{t('timesSuffix')}</span>
              </div>
            )}

            {config.endType === 'until' && (
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={disabled}
                    className={cn('justify-start text-left font-normal', !config.until && 'text-muted-foreground')}
                  >
                    <CalendarIcon className="mr-1.5 h-3.5 w-3.5" />
                    {config.until || t('pickDate')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    locale={getDateFnsLocale(locale)}
                    selected={selectedUntilDate}
                    onSelect={(date) => {
                      if (!date) return;
                      emitStructuredConfig({ ...config, until: formatYmdLocal(date) });
                      setCalendarOpen(false);
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-baseline gap-1.5 border-t pt-2 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{t('previewLabel')}:</span>
        <span>{previewText || '-'}</span>
      </div>
    </div>
  );
}
