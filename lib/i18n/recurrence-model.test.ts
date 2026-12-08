import { describe, expect, test } from 'bun:test';
import { ca, de, enUS, es, fr, ja, ko, ru, zhCN } from 'date-fns/locale';
import { DateTime } from 'luxon';
import { RRule } from 'rrule';
import {
  convertHumanReadableFrequencyToMachineReadable,
  convertMachineReadableFrequencyToHumanReadable,
  deserializeRRule,
  getHabitFreq,
  isHabitDue,
} from '@/lib/utils';
import type { Habit } from '@/lib/types';
import {
  formatRRuleLocalized,
  getDateFnsLocale,
  getLuxonLocale,
  mapFrequencyErrorKey,
} from './locale-format';
import {
  buildRRuleFromConfig,
  createDefaultRecurrenceConfig,
  normalizeLocalizedRecurrenceInput,
  parseLocalizedDueDate,
  parseRRuleToConfig,
  type RecurrenceConfig,
} from './recurrence-model';

const fmtYmd = (d: Date | null) =>
  d
    ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    : null;

describe('locale-format: locale mappings', () => {
  test('getDateFnsLocale maps supported locales and falls back to enUS', () => {
    expect(getDateFnsLocale('zh')).toBe(zhCN);
    expect(getDateFnsLocale('zh-CN')).toBe(zhCN);
    expect(getDateFnsLocale('ja')).toBe(ja);
    expect(getDateFnsLocale('ko')).toBe(ko);
    expect(getDateFnsLocale('de')).toBe(de);
    expect(getDateFnsLocale('es')).toBe(es);
    expect(getDateFnsLocale('fr')).toBe(fr);
    expect(getDateFnsLocale('ru')).toBe(ru);
    expect(getDateFnsLocale('ca')).toBe(ca);
    expect(getDateFnsLocale('en')).toBe(enUS);
    expect(getDateFnsLocale('unknown')).toBe(enUS);
    expect(getDateFnsLocale(undefined)).toBe(enUS);
  });

  test('getLuxonLocale maps standard BCP-47 locales', () => {
    expect(getLuxonLocale('zh')).toBe('zh-CN');
    expect(getLuxonLocale('zh-CN')).toBe('zh-CN');
    expect(getLuxonLocale('zh-TW')).toBe('zh-TW');
    expect(getLuxonLocale('ja')).toBe('ja-JP');
    expect(getLuxonLocale('ko')).toBe('ko-KR');
    expect(getLuxonLocale('de')).toBe('de-DE');
    expect(getLuxonLocale('es')).toBe('es-ES');
    expect(getLuxonLocale('fr')).toBe('fr-FR');
    expect(getLuxonLocale('ru')).toBe('ru-RU');
    expect(getLuxonLocale('ca')).toBe('ca-ES');
    expect(getLuxonLocale('en-GB')).toBe('en-GB');
    expect(getLuxonLocale(undefined)).toBe('en-US');
  });
});

describe('locale-format: formatRRuleLocalized', () => {
  test('formats common rules in natural Chinese', () => {
    expect(formatRRuleLocalized('RRULE:FREQ=DAILY', 'zh')).toBe('每天');
    expect(formatRRuleLocalized('every day', 'zh-CN')).toBe('每天');
    expect(formatRRuleLocalized('RRULE:FREQ=DAILY;INTERVAL=2', 'zh')).toBe('每隔 2 天');
    expect(formatRRuleLocalized('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', 'zh')).toBe('每个工作日（周一至周五）');
    expect(formatRRuleLocalized('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR', 'zh')).toBe('每周一、三、五');
    expect(formatRRuleLocalized('RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH', 'zh')).toBe('每隔 2 周的周二、周四');
    expect(formatRRuleLocalized('RRULE:FREQ=MONTHLY;BYMONTHDAY=15', 'zh')).toBe('每月 15 日');
    expect(formatRRuleLocalized('RRULE:FREQ=YEARLY', 'zh')).toBe('每年');
    expect(formatRRuleLocalized('RRULE:FREQ=YEARLY;INTERVAL=2', 'zh')).toBe('每 2 年');
  });

  test('appends count and until suffixes in Chinese', () => {
    expect(formatRRuleLocalized('RRULE:FREQ=DAILY;COUNT=10', 'zh')).toBe('每天，共 10 次');
    expect(formatRRuleLocalized('RRULE:FREQ=MONTHLY;BYMONTHDAY=15;UNTIL=20261231T235959Z', 'zh')).toBe(
      '每月 15 日，至 2026年12月31日'
    );
  });

  test('falls back smoothly for English locale and complex rules', () => {
    expect(formatRRuleLocalized('RRULE:FREQ=DAILY', 'en')).toBe('every day');
    const complex = 'RRULE:FREQ=MONTHLY;BYDAY=-1FR';
    expect(formatRRuleLocalized(complex, 'zh')).toBe(RRule.fromString(complex).toText());
    expect(formatRRuleLocalized('unparseable rule', 'zh')).toBe('unparseable rule');
    expect(formatRRuleLocalized('unparseable rule', 'en')).toBe('unparseable rule');
    expect(formatRRuleLocalized('foobar', 'zh')).toBe('foobar');
  });
});

describe('locale-format: mapFrequencyErrorKey', () => {
  test('maps all 7 error categories plus generic fallback', () => {
    expect(mapFrequencyErrorKey('Due date is required')).toBe('errorEmptyDue');
    expect(mapFrequencyErrorKey('Invalid due date.')).toBe('errorInvalidDue');
    expect(mapFrequencyErrorKey('Recurrence rule cannot be empty')).toBe('errorEmptyRule');
    expect(mapFrequencyErrorKey('Invalid recurrence rule.')).toBe('errorInvalidRule');
    expect(mapFrequencyErrorKey('Please specify day(s) of the week (e.g., "every week on Mon, Wed").')).toBe('errorInvalidRule');
    expect(mapFrequencyErrorKey('Please specify day of the month (e.g., "every month on the 15th") or position (e.g., "every month on the last Friday").')).toBe('errorInvalidRule');
    expect(mapFrequencyErrorKey('Daily frequency with intervals greater than 1 is not supported.')).toBe('errorInvalidRule');
    expect(mapFrequencyErrorKey('Due date cannot be in the past')).toBe('errorPastDue');
    expect(mapFrequencyErrorKey('Hourly frequency is not supported.')).toBe('errorTooFrequent');
    expect(mapFrequencyErrorKey('Minutely frequency is not supported.')).toBe('errorTooFrequent');
    expect(mapFrequencyErrorKey('Secondly frequency is not supported.')).toBe('errorTooFrequent');
    expect(mapFrequencyErrorKey('Repeat count must be at least 1')).toBe('errorInvalidCount');
    expect(mapFrequencyErrorKey('Some unknown error')).toBe('errorGeneric');
    expect(mapFrequencyErrorKey('')).toBe('errorGeneric');
  });
});

describe('recurrence-model: parse & build round-trip', () => {
  const cases: RecurrenceConfig[] = [
    createDefaultRecurrenceConfig('daily'),
    { ...createDefaultRecurrenceConfig('daily'), interval: 2, endType: 'count', count: 10 },
    createDefaultRecurrenceConfig('workdays'),
    { ...createDefaultRecurrenceConfig('weekly'), weekdays: ['MO', 'WE', 'FR'] },
    { ...createDefaultRecurrenceConfig('weekly'), interval: 2, weekdays: ['TU', 'TH'], endType: 'until', until: '2026-12-31' },
    { ...createDefaultRecurrenceConfig('monthly'), monthDay: 15 },
    { ...createDefaultRecurrenceConfig('yearly'), interval: 2, endType: 'count', count: 5 },
  ];

  test('round-trips structured configs losslessly', () => {
    for (const cfg of cases) {
      const rruleStr = buildRRuleFromConfig(cfg);
      const parsed = parseRRuleToConfig(rruleStr);
      expect(parsed).toEqual(cfg);
    }
  });

  test('preserves complex legacy rules losslessly in custom mode', () => {
    const legacyRules = [
      'FREQ=MONTHLY;BYDAY=-1FR',
      'RRULE:FREQ=MONTHLY;BYMONTHDAY=1,15',
      'RRULE:FREQ=MONTHLY;BYMONTHDAY=-1',
      'RRULE:FREQ=MONTHLY;BYSETPOS=-1;BYDAY=MO',
      'RRULE:FREQ=HOURLY',
      'invalid custom text',
    ];
    for (const raw of legacyRules) {
      const parsed = parseRRuleToConfig(raw);
      expect(parsed.mode).toBe('custom');
      expect(parsed.customText).toBe(raw);
      expect(buildRRuleFromConfig(parsed)).toBe(raw);
    }
  });

  test('falls back to custom mode for unparseable text without misinterpreting as yearly', () => {
    for (const raw of ['unparseable rule', 'foobar', '随便什么无效中文']) {
      const parsed = parseRRuleToConfig(raw);
      expect(parsed.mode).toBe('custom');
      expect(parsed.customText).toBe(raw);
      expect(buildRRuleFromConfig(parsed)).toBe(raw);
    }
  });
});

describe('recurrence-model: Chinese natural recurrence & due date parsing', () => {
  test('normalizes Chinese recurrence phrases and passes through English/RRULE', () => {
    expect(normalizeLocalizedRecurrenceInput('每天')).toBe('every day');
    expect(normalizeLocalizedRecurrenceInput('隔天')).toBe('every 2 days');
    expect(normalizeLocalizedRecurrenceInput('每隔3天')).toBe('every 3 days');
    expect(normalizeLocalizedRecurrenceInput('每个工作日')).toBe(
      'every week on Monday, Tuesday, Wednesday, Thursday, Friday'
    );
    expect(normalizeLocalizedRecurrenceInput('每周末')).toBe('every week on Saturday, Sunday');
    expect(normalizeLocalizedRecurrenceInput('每周一、三、五')).toBe('every week on Monday, Wednesday, Friday');
    expect(normalizeLocalizedRecurrenceInput('每周一三五')).toBe('every week on Monday, Wednesday, Friday');
    expect(normalizeLocalizedRecurrenceInput('每2周的周二和周四')).toBe('every 2 weeks on Tuesday, Thursday');
    expect(normalizeLocalizedRecurrenceInput('每月15号')).toBe('every month on the 15th');
    expect(normalizeLocalizedRecurrenceInput('每2个月15日')).toBe('every 2 months on the 15th');
    expect(normalizeLocalizedRecurrenceInput('每2年')).toBe('every 2 years');
    expect(normalizeLocalizedRecurrenceInput('每天，共10次')).toBe('every day for 10 times');
    expect(normalizeLocalizedRecurrenceInput('每月15日，到2026年12月31日')).toBe(
      'every month on the 15th until December 31, 2026'
    );
    expect(normalizeLocalizedRecurrenceInput('every day')).toBe('every day');
    expect(normalizeLocalizedRecurrenceInput('RRULE:FREQ=MONTHLY;BYDAY=-1FR')).toBe(
      'RRULE:FREQ=MONTHLY;BYDAY=-1FR'
    );
  });

  test('parses Chinese and English due dates against referenceDate', () => {
    const ref = new Date(2026, 4, 13, 10, 0, 0); // 2026-05-13 (Wednesday)
    expect(fmtYmd(parseLocalizedDueDate('今天', 'zh', ref))).toBe('2026-05-13');
    expect(fmtYmd(parseLocalizedDueDate('明天', 'zh', ref))).toBe('2026-05-14');
    expect(fmtYmd(parseLocalizedDueDate('后天', 'zh', ref))).toBe('2026-05-15');
    expect(fmtYmd(parseLocalizedDueDate('大后天', 'zh', ref))).toBe('2026-05-16');
    expect(fmtYmd(parseLocalizedDueDate('周五', 'zh', ref))).toBe('2026-05-15');
    expect(fmtYmd(parseLocalizedDueDate('周一', 'zh', ref))).toBe('2026-05-18');
    expect(fmtYmd(parseLocalizedDueDate('下周一', 'zh', ref))).toBe('2026-05-18');
    expect(fmtYmd(parseLocalizedDueDate('下周三', 'zh', ref))).toBe('2026-05-20');
    expect(fmtYmd(parseLocalizedDueDate('3天后', 'zh', ref))).toBe('2026-05-16');
    expect(fmtYmd(parseLocalizedDueDate('2周后', 'zh', ref))).toBe('2026-05-27');
    expect(fmtYmd(parseLocalizedDueDate('2026年12月31日', 'zh', ref))).toBe('2026-12-31');
    expect(fmtYmd(parseLocalizedDueDate('12月25日', 'zh', ref))).toBe('2026-12-25');
    expect(fmtYmd(parseLocalizedDueDate('2026-06-01', 'zh', ref))).toBe('2026-06-01');
    expect(fmtYmd(parseLocalizedDueDate('tomorrow', 'en', ref))).toBe('2026-05-14');
    expect(parseLocalizedDueDate('2026-02-30', 'zh', ref)).toBeNull();
    expect(parseLocalizedDueDate('', 'zh', ref)).toBeNull();
  });
});

describe('compatibility with lib/utils.ts', () => {
  test('buildRRuleFromConfig output works with deserializeRRule, isHabitDue, and getHabitFreq', () => {
    const rruleStr = buildRRuleFromConfig({
      ...createDefaultRecurrenceConfig('weekly'),
      weekdays: ['MO', 'WE', 'FR'],
    });
    const parsed = deserializeRRule(rruleStr);
    expect(parsed).toBeInstanceOf(RRule);
    expect(convertMachineReadableFrequencyToHumanReadable({ frequency: rruleStr, isRecurRule: true, timezone: 'UTC' })).toContain(
      'Monday'
    );

    const habit: Habit = {
      id: 'compat-1',
      name: 'Run',
      description: '',
      frequency: rruleStr,
      coinReward: 10,
      completions: [],
    };
    expect(getHabitFreq(habit)).toBe('weekly');
    expect(isHabitDue({ habit, timezone: 'UTC', date: DateTime.fromISO('2026-05-13T08:00:00Z') })).toBe(true);
    expect(isHabitDue({ habit, timezone: 'UTC', date: DateTime.fromISO('2026-05-14T08:00:00Z') })).toBe(false);
  });

  test('normalizeLocalizedRecurrenceInput output works with convertHumanReadableFrequencyToMachineReadable', () => {
    const samples = ['每天', '工作日', '每周一、三、五', '每月15日', '每年', '每天，共10次'];
    for (const zh of samples) {
      const normalized = normalizeLocalizedRecurrenceInput(zh, 'zh');
      const { result, message } = convertHumanReadableFrequencyToMachineReadable({
        text: normalized,
        timezone: 'Asia/Shanghai',
        isRecurring: true,
      });
      expect(message).toBeNull();
      expect(result).toBeInstanceOf(RRule);
    }
  });
});
