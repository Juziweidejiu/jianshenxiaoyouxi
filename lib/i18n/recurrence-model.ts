import * as chrono from 'chrono-node';
import { RRule, Weekday, type Options } from 'rrule';

export type RecurrenceMode = 'daily' | 'workdays' | 'weekly' | 'monthly' | 'yearly' | 'custom';
export type RecurrenceEndType = 'never' | 'count' | 'until';
export type WeekdayCode = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU';

export interface RecurrenceConfig {
  mode: RecurrenceMode;
  interval: number;
  weekdays: WeekdayCode[];
  monthDay: number;
  endType: RecurrenceEndType;
  count?: number;
  until?: string; // YYYY-MM-DD
  customText?: string;
}

const WEEKDAY_CODES: readonly WeekdayCode[] = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const WEEKDAY_OBJECTS: Record<WeekdayCode, Weekday> = { MO: RRule.MO, TU: RRule.TU, WE: RRule.WE, TH: RRule.TH, FR: RRule.FR, SA: RRule.SA, SU: RRule.SU };
const WEEKDAY_EN: Record<WeekdayCode, string> = { MO: 'Monday', TU: 'Tuesday', WE: 'Wednesday', TH: 'Thursday', FR: 'Friday', SA: 'Saturday', SU: 'Sunday' };
const MONTH_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;
const ZH_NUM: Record<string, number> = { 一: 1, 二: 2, 两: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
const ZH_DAY: Record<string, WeekdayCode> = { 一: 'MO', 二: 'TU', 三: 'WE', 四: 'TH', 五: 'FR', 六: 'SA', 日: 'SU', 天: 'SU' };
const ZH_DOW: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 7, 天: 7 };
const HAS_CJK_RE = /[\u4e00-\u9fff]/;
const NUM_PART = '[0-9一二两兩三四五六七八九十]+';

export function createDefaultRecurrenceConfig(mode: RecurrenceMode = 'daily'): RecurrenceConfig {
  return {
    mode,
    interval: 1,
    weekdays: mode === 'workdays' ? ['MO', 'TU', 'WE', 'TH', 'FR'] : ['MO'],
    monthDay: 1,
    endType: 'never',
  };
}

const toArray = <T>(v: T | T[] | null | undefined): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);

function parseZhInt(raw?: string): number | null {
  if (!raw) return 1;
  if (/^\d+$/.test(raw)) {
    const n = Number.parseInt(raw, 10);
    return n >= 1 ? n : null;
  }
  if (raw in ZH_NUM) return ZH_NUM[raw];
  const m = raw.match(/^([二三四五六七八九])?十([一二三四五六七八九])?$/);
  return m ? (m[1] ? ZH_NUM[m[1]] : 1) * 10 + (m[2] ? ZH_NUM[m[2]] : 0) : null;
}

function isValidYmd(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function toOrdinal(day: number): string {
  const m100 = day % 100;
  if (m100 >= 11 && m100 <= 13) return `${day}th`;
  return day % 10 === 1 ? `${day}st` : day % 10 === 2 ? `${day}nd` : day % 10 === 3 ? `${day}rd` : `${day}th`;
}

function parseZhWeekdays(raw: string): WeekdayCode[] | null {
  const tokens = raw.trim().replace(/(?:星期|礼拜|周)/g, ' ').split(/[\s、,，和与及&/]+/).filter(Boolean);
  if (tokens.length === 0) return null;
  const set = new Set<WeekdayCode>();
  for (const token of tokens) {
    for (const ch of token) {
      if (!ZH_DAY[ch]) return null;
      set.add(ZH_DAY[ch]);
    }
  }
  return WEEKDAY_CODES.filter((c) => set.has(c));
}

export function normalizeLocalizedRecurrenceInput(input: string, _locale?: string): string {
  const trimmed = input.trim();
  if (!trimmed || !HAS_CJK_RE.test(trimmed)) return trimmed;

  let body = trimmed;
  let suffix = '';
  const countM = body.match(/[,，\s]*(?:共|重复)\s*(\d+)\s*次$/);
  if (countM) {
    const count = Number.parseInt(countM[1], 10);
    if (count >= 1) {
      suffix = ` for ${count} times`;
      body = body.slice(0, countM.index).trim();
    }
  } else {
    const um =
      body.match(/[,，\s]*(?:至|到|直到)\s*(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/) ??
      body.match(/[,，\s]*(?:至|到|直到)\s*(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?$/);
    if (um && isValidYmd(+um[1], +um[2], +um[3])) {
      suffix = ` until ${MONTH_EN[+um[2] - 1]} ${+um[3]}, ${+um[1]}`;
      body = body.slice(0, um.index).trim();
    }
  }

  let en: string | null = null;
  if (/^(?:每天|每日)$/.test(body)) en = 'every day';
  else if (/^(?:隔天|隔日)$/.test(body)) en = 'every 2 days';
  else if (/^(?:每个?)?工作日(?:[（(]周一至周五[）)])?$/.test(body)) {
    en = 'every week on Monday, Tuesday, Wednesday, Thursday, Friday';
  } else if (/^(?:每个?)?周末$/.test(body)) {
    en = 'every week on Saturday, Sunday';
  } else {
    const dayM = body.match(new RegExp(`^每隔?\\s*(${NUM_PART})\\s*[天日]$`));
    const weekOnlyM = body.match(new RegExp(`^每隔?\\s*(?:(${NUM_PART})\\s*个?)?(?:周|星期)$`));
    const weekDaysM = body.match(new RegExp(`^每隔?\\s*(?:(${NUM_PART})\\s*个?)?(?:周|星期)\\s*的?\\s*(.+)$`));
    const monthDayM = body.match(new RegExp(`^每隔?\\s*(?:(${NUM_PART})\\s*)?个?月\\s*(?:的|第)?\\s*(\\d{1,2})\\s*[日号]$`));
    const monthOnlyM = body.match(new RegExp(`^每隔?\\s*(?:(${NUM_PART})\\s*)?个?月$`));
    const yearM = body.match(new RegExp(`^每隔?\\s*(?:(${NUM_PART})\\s*)?年$`));

    if (dayM) {
      const n = parseZhInt(dayM[1]);
      if (n) en = n === 1 ? 'every day' : `every ${n} days`;
    } else if (weekOnlyM) {
      const n = parseZhInt(weekOnlyM[1]);
      if (n) en = n === 1 ? 'every week' : `every ${n} weeks`;
    } else if (weekDaysM) {
      const n = parseZhInt(weekDaysM[1]);
      const codes = parseZhWeekdays(weekDaysM[2]);
      if (n && codes?.length) {
        const names = codes.map((c) => WEEKDAY_EN[c]).join(', ');
        en = n === 1 ? `every week on ${names}` : `every ${n} weeks on ${names}`;
      }
    } else if (monthDayM) {
      const n = parseZhInt(monthDayM[1]);
      const day = +monthDayM[2];
      if (n && day >= 1 && day <= 31) {
        en = n === 1 ? `every month on the ${toOrdinal(day)}` : `every ${n} months on the ${toOrdinal(day)}`;
      }
    } else if (monthOnlyM) {
      const n = parseZhInt(monthOnlyM[1]);
      if (n) en = n === 1 ? 'every month' : `every ${n} months`;
    } else if (yearM) {
      const n = parseZhInt(yearM[1]);
      if (n) en = n === 1 ? 'every year' : `every ${n} years`;
    }
  }
  return en ? `${en}${suffix}` : trimmed;
}

function parseToRRule(input: string): RRule | null {
  const normalized = HAS_CJK_RE.test(input) ? normalizeLocalizedRecurrenceInput(input, 'zh') : input;
  const lower = normalized.toLowerCase();
  if (lower === 'daily') return new RRule({ freq: RRule.DAILY });
  if (lower === 'weekdays') {
    return new RRule({ freq: RRule.WEEKLY, byweekday: [RRule.MO, RRule.TU, RRule.WE, RRule.TH, RRule.FR] });
  }
  if (/(?:^|\n)(?:RRULE:)?FREQ=/i.test(normalized)) {
    try {
      const rrule = RRule.fromString(normalized);
      return rrule.origOptions.freq != null ? rrule : null;
    } catch {
      return null;
    }
  }
  try {
    const parsed = RRule.parseText(normalized);
    if (parsed && parsed.freq != null) return new RRule(parsed);
  } catch {
    // Fall through to RRule.fromString for stringified rules without leading FREQ=.
  }
  try {
    const rrule = RRule.fromString(normalized);
    return rrule.origOptions.freq != null ? rrule : null;
  } catch {
    return null;
  }
}

export function parseRRuleToConfig(rruleInput: string): RecurrenceConfig {
  const trimmed = rruleInput.trim();
  if (!trimmed) return createDefaultRecurrenceConfig('daily');
  const fallback = (): RecurrenceConfig => ({ ...createDefaultRecurrenceConfig('custom'), customText: trimmed });

  const rrule = parseToRRule(trimmed);
  if (!rrule) return fallback();
  const o = rrule.origOptions;
  if (
    toArray(o.bymonth).length || toArray(o.bysetpos).length || toArray(o.byyearday).length ||
    toArray(o.byweekno).length || toArray(o.byhour).length || toArray(o.byminute).length ||
    toArray(o.bysecond).length || (o.count != null && o.until)
  ) return fallback();

  const interval = o.interval ?? 1;
  if (!Number.isInteger(interval) || interval < 1) return fallback();

  const rawDays: WeekdayCode[] = [];
  for (const w of toArray(o.byweekday)) {
    if (typeof w === 'number' && w >= 0 && w <= 6) rawDays.push(WEEKDAY_CODES[w]);
    else if (w instanceof Weekday && w.n === undefined && w.weekday >= 0 && w.weekday <= 6) rawDays.push(WEEKDAY_CODES[w.weekday]);
    else return fallback();
  }
  const weekdays = WEEKDAY_CODES.filter((c) => rawDays.includes(c));
  const monthdays = toArray(o.bymonthday);
  if (monthdays.length > 1 || monthdays.some((d) => !Number.isInteger(d) || d < 1 || d > 31)) return fallback();

  let endType: RecurrenceEndType = 'never';
  let count: number | undefined;
  let until: string | undefined;
  if (o.count != null) {
    if (!Number.isInteger(o.count) || o.count < 1) return fallback();
    endType = 'count';
    count = o.count;
  } else if (o.until instanceof Date && !Number.isNaN(o.until.getTime())) {
    endType = 'until';
    until = `${o.until.getUTCFullYear()}-${String(o.until.getUTCMonth() + 1).padStart(2, '0')}-${String(o.until.getUTCDate()).padStart(2, '0')}`;
  }

  const base = { interval, weekdays: ['MO'] as WeekdayCode[], monthDay: 1, endType, count, until };
  switch (o.freq) {
    case RRule.DAILY:
      return weekdays.length || monthdays.length ? fallback() : { ...base, mode: 'daily' };
    case RRule.WEEKLY: {
      if (monthdays.length || weekdays.length === 0) return fallback();
      const isWorkdays = interval === 1 && weekdays.join(',') === 'MO,TU,WE,TH,FR';
      return { ...base, mode: isWorkdays ? 'workdays' : 'weekly', weekdays };
    }
    case RRule.MONTHLY:
      return weekdays.length || monthdays.length !== 1 ? fallback() : { ...base, mode: 'monthly', monthDay: monthdays[0] };
    case RRule.YEARLY:
      return weekdays.length || monthdays.length ? fallback() : { ...base, mode: 'yearly' };
    default:
      return fallback();
  }
}

export function buildRRuleFromConfig(config: RecurrenceConfig): string {
  if (config.mode === 'custom') {
    const raw = (config.customText ?? '').trim();
    if (!raw) return '';
    return HAS_CJK_RE.test(raw) ? normalizeLocalizedRecurrenceInput(raw, 'zh') : raw;
  }

  const interval = Math.max(1, Math.floor(config.interval || 1));
  const opts: Partial<Options> = {};
  if (config.mode === 'daily') {
    opts.freq = RRule.DAILY;
    if (interval > 1) opts.interval = interval;
  } else if (config.mode === 'workdays') {
    opts.freq = RRule.WEEKLY;
    opts.byweekday = [RRule.MO, RRule.TU, RRule.WE, RRule.TH, RRule.FR];
  } else if (config.mode === 'weekly') {
    opts.freq = RRule.WEEKLY;
    if (interval > 1) opts.interval = interval;
    const days = WEEKDAY_CODES.filter((c) => config.weekdays.includes(c));
    opts.byweekday = (days.length ? days : (['MO'] as WeekdayCode[])).map((c) => WEEKDAY_OBJECTS[c]);
  } else if (config.mode === 'monthly') {
    opts.freq = RRule.MONTHLY;
    if (interval > 1) opts.interval = interval;
    opts.bymonthday = [Math.min(31, Math.max(1, Math.floor(config.monthDay || 1)))];
  } else if (config.mode === 'yearly') {
    opts.freq = RRule.YEARLY;
    if (interval > 1) opts.interval = interval;
  }

  if (config.endType === 'count' && config.count && config.count >= 1) {
    opts.count = Math.floor(config.count);
  } else if (config.endType === 'until' && config.until) {
    const m = config.until.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m && isValidYmd(+m[1], +m[2], +m[3])) {
      opts.until = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 23, 59, 59));
    }
  }
  return new RRule(opts).toString();
}

export function parseLocalizedDueDate(input: string, _locale?: string, referenceDate?: Date): Date | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const ref = referenceDate ? new Date(referenceDate.getTime()) : new Date();
  const makeLocal = (y: number, m: number, d: number) => (isValidYmd(y, m, d) ? new Date(y, m - 1, d) : null);
  const addDays = (delta: number) => new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + delta);

  const isoM = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoM) return makeLocal(+isoM[1], +isoM[2], +isoM[3]);
  const zhFull = trimmed.match(/^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?$/);
  if (zhFull) return makeLocal(+zhFull[1], +zhFull[2], +zhFull[3]);
  const zhMd = trimmed.match(/^(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?$/);
  if (zhMd) return makeLocal(ref.getFullYear(), +zhMd[1], +zhMd[2]);

  if (/^(?:今天|今日)$/.test(trimmed)) return addDays(0);
  if (/^(?:明天|明日)$/.test(trimmed)) return addDays(1);
  if (trimmed === '后天') return addDays(2);
  if (trimmed === '大后天') return addDays(3);
  if (/^(?:昨天|昨日)$/.test(trimmed)) return addDays(-1);

  const daysLater = trimmed.match(new RegExp(`^(${NUM_PART})\\s*[天日]后$`));
  if (daysLater) { const n = parseZhInt(daysLater[1]); return n ? addDays(n) : null; }
  const weeksLater = trimmed.match(new RegExp(`^(${NUM_PART})\\s*个?(?:周|星期)后$`));
  if (weeksLater) { const n = parseZhInt(weeksLater[1]); return n ? addDays(n * 7) : null; }
  const wdM = trimmed.match(/^(下|本|这)?(?:周|星期|礼拜)([一二三四五六日天])$/);
  if (wdM) {
    const target = ZH_DOW[wdM[2]];
    const refDow = ref.getDay() === 0 ? 7 : ref.getDay();
    if (wdM[1] === '下') return addDays(7 - refDow + target);
    if (wdM[1] === '本' || wdM[1] === '这') return addDays(target - refDow);
    return addDays(target >= refDow ? target - refDow : 7 - refDow + target);
  }

  return chrono.parseDate(trimmed, ref);
}
