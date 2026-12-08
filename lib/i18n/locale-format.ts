import type { Locale } from 'date-fns';
import { ca, de, enUS, es, fr, ja, ko, ru, zhCN } from 'date-fns/locale';
import { RRule, Weekday } from 'rrule';

const DATE_FNS_LOCALE_MAP: Record<string, Locale> = {
  zh: zhCN, ja, ko, de, es, fr, ru, ca, en: enUS,
};

const LUXON_LOCALE_MAP: Record<string, string> = {
  zh: 'zh-CN', 'zh-cn': 'zh-CN', 'zh-hans': 'zh-CN', 'zh-tw': 'zh-TW', 'zh-hant': 'zh-TW',
  ja: 'ja-JP', ko: 'ko-KR', de: 'de-DE', es: 'es-ES', fr: 'fr-FR', ru: 'ru-RU', ca: 'ca-ES', en: 'en-US',
};

const ZH_WEEKDAY_SHORT = ['一', '二', '三', '四', '五', '六', '日'] as const;

export function getDateFnsLocale(locale?: string): Locale {
  const normalized = (locale ?? '').trim().toLowerCase().replace('_', '-');
  if (!normalized) return enUS;
  if (normalized.startsWith('zh')) return zhCN;
  return DATE_FNS_LOCALE_MAP[normalized.split('-')[0]] ?? enUS;
}

export function getLuxonLocale(locale?: string): string {
  const normalized = (locale ?? '').trim().toLowerCase().replace('_', '-');
  if (!normalized) return 'en-US';
  if (LUXON_LOCALE_MAP[normalized]) return LUXON_LOCALE_MAP[normalized];
  const [lang, region] = normalized.split('-');
  if (lang?.length === 2 && region?.length === 2) return `${lang}-${region.toUpperCase()}`;
  return LUXON_LOCALE_MAP[lang] ?? 'en-US';
}

function tryParseRRule(input: string): RRule | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/(?:^|\n)(?:RRULE:)?FREQ=/i.test(trimmed)) {
    try {
      const rrule = RRule.fromString(trimmed);
      return rrule.origOptions.freq != null ? rrule : null;
    } catch {
      return null;
    }
  }
  try {
    const parsed = RRule.parseText(trimmed);
    if (parsed && parsed.freq != null) return new RRule(parsed);
  } catch {
    // Fall through to RRule.fromString for stringified rules without leading FREQ=.
  }
  try {
    const rrule = RRule.fromString(trimmed);
    return rrule.origOptions.freq != null ? rrule : null;
  } catch {
    return null;
  }
}

const toArray = <T>(v: T | T[] | null | undefined): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);

function extractSimpleWeekdays(byweekday: RRule['origOptions']['byweekday']): number[] | null {
  const nums: number[] = [];
  for (const item of toArray(byweekday)) {
    if (typeof item === 'number' && item >= 0 && item <= 6) nums.push(item);
    else if (item instanceof Weekday && item.n === undefined) nums.push(item.weekday);
    else return null;
  }
  return Array.from(new Set(nums)).sort((a, b) => a - b);
}

function formatRRuleChinese(rrule: RRule): string | null {
  const o = rrule.origOptions;
  if (
    toArray(o.bymonth).length || toArray(o.bysetpos).length || toArray(o.byyearday).length ||
    toArray(o.byweekno).length || toArray(o.byhour).length || toArray(o.byminute).length || toArray(o.bysecond).length
  ) return null;

  const interval = o.interval ?? 1;
  if (!Number.isInteger(interval) || interval < 1) return null;
  const weekdays = extractSimpleWeekdays(o.byweekday);
  if (weekdays === null) return null;
  const monthdays = toArray(o.bymonthday);
  if (monthdays.length > 1 || monthdays.some((d) => !Number.isInteger(d) || d < 1 || d > 31)) return null;

  let body = '';
  switch (o.freq) {
    case RRule.DAILY:
      if (weekdays.length || monthdays.length) return null;
      body = interval === 1 ? '每天' : `每隔 ${interval} 天`;
      break;
    case RRule.WEEKLY:
      if (monthdays.length) return null;
      if (weekdays.length === 0) body = interval === 1 ? '每周' : `每隔 ${interval} 周`;
      else if (interval === 1 && weekdays.length === 5 && weekdays.every((d, i) => d === i)) body = '每个工作日（周一至周五）';
      else if (interval === 1 && weekdays.length === 7) body = '每天';
      else if (interval === 1) body = `每周${weekdays.map((d) => ZH_WEEKDAY_SHORT[d]).join('、')}`;
      else body = `每隔 ${interval} 周的${weekdays.map((d) => `周${ZH_WEEKDAY_SHORT[d]}`).join('、')}`;
      break;
    case RRule.MONTHLY:
      if (weekdays.length) return null;
      body = interval === 1
        ? (monthdays[0] ? `每月 ${monthdays[0]} 日` : '每月')
        : (monthdays[0] ? `每隔 ${interval} 个月的 ${monthdays[0]} 日` : `每隔 ${interval} 个月`);
      break;
    case RRule.YEARLY:
      if (weekdays.length || monthdays.length) return null;
      body = interval === 1 ? '每年' : `每 ${interval} 年`;
      break;
    default:
      return null;
  }

  if (o.count != null) {
    body += `，共 ${o.count} 次`;
  } else if (o.until instanceof Date && !Number.isNaN(o.until.getTime())) {
    body += `，至 ${o.until.getUTCFullYear()}年${o.until.getUTCMonth() + 1}月${o.until.getUTCDate()}日`;
  }
  return body;
}

export function formatRRuleLocalized(rruleInput: string, locale?: string): string {
  const trimmed = rruleInput.trim();
  if (!trimmed) return '';
  const rrule = tryParseRRule(trimmed);
  if (!rrule) return trimmed;
  if ((locale ?? '').trim().toLowerCase().startsWith('zh')) {
    const zh = formatRRuleChinese(rrule);
    if (zh) return zh;
  }
  try {
    return rrule.toText() || trimmed;
  } catch {
    return trimmed;
  }
}

export function mapFrequencyErrorKey(errorMessage: string): string {
  const msg = errorMessage.trim().toLowerCase();
  if (!msg) return 'errorGeneric';
  if (msg.includes('due date') && (msg.includes('empty') || msg.includes('required'))) return 'errorEmptyDue';
  if (msg.includes('past') && msg.includes('due')) return 'errorPastDue';
  if (msg.includes('due date')) return 'errorInvalidDue';
  if (
    msg.includes('hourly frequency') || msg.includes('minutely frequency') ||
    msg.includes('secondly frequency') || msg.includes('too frequent')
  ) return 'errorTooFrequent';
  if (msg.includes('count') && (msg.includes('invalid') || msg.includes('at least') || msg.includes('positive'))) {
    return 'errorInvalidCount';
  }
  if ((msg.includes('recurrence') || msg.includes('rule')) && (msg.includes('empty') || msg.includes('required'))) {
    return 'errorEmptyRule';
  }
  if (
    msg.includes('invalid recurrence rule') ||
    msg.includes('please specify day(s) of the week') ||
    msg.includes('please specify day of the month') ||
    msg.includes('daily frequency with intervals greater than 1')
  ) return 'errorInvalidRule';
  return 'errorGeneric';
}
