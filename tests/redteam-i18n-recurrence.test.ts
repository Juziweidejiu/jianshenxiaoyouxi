import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { RRule } from 'rrule';
import { getDefaultSettings } from '@/lib/types';
import { getUnsupportedRRuleReason } from '@/lib/utils';
import { formatRRuleLocalized, mapFrequencyErrorKey } from '@/lib/i18n/locale-format';
import {
  buildRRuleFromConfig,
  createDefaultRecurrenceConfig,
  normalizeLocalizedRecurrenceInput,
  parseLocalizedDueDate,
  parseRRuleToConfig,
} from '@/lib/i18n/recurrence-model';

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

describe('Red-Team QA: i18n bundles & default locale', () => {
  test('getDefaultSettings defaults system.language to zh', () => {
    expect(getDefaultSettings().system.language).toBe('zh');
  });

  test('all 9 messages/*.json bundles are BOM-free valid JSON with zero missing keys vs en.json', () => {
    const messagesDir = path.join(process.cwd(), 'messages');
    const files = fs.readdirSync(messagesDir).filter((f) => f.endsWith('.json')).sort();
    expect(files).toEqual([
      'ca.json',
      'de.json',
      'en.json',
      'es.json',
      'fr.json',
      'ja.json',
      'ko.json',
      'ru.json',
      'zh.json',
    ]);

    const enData = JSON.parse(fs.readFileSync(path.join(messagesDir, 'en.json'), 'utf8')) as Record<string, unknown>;
    const enKeys = new Set(flattenKeys(enData));

    for (const file of files) {
      const raw = fs.readFileSync(path.join(messagesDir, file));
      const hasBom = raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf;
      expect(hasBom).toBe(false);

      const parsed = JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
      const locKeys = new Set(flattenKeys(parsed));
      const missing = [...enKeys].filter((k) => !locKeys.has(k));
      expect(missing).toEqual([]);
    }
  });
});

describe('Red-Team QA: recurrence & due-date boundary paths', () => {
  test('rejects invalid calendar dates and empty/zero recurrence quantifiers', () => {
    const ref = new Date(2026, 4, 13, 10, 0, 0);
    expect(parseLocalizedDueDate('2026-02-29', 'zh', ref)).toBeNull();
    expect(parseLocalizedDueDate('2025年2月29日', 'zh', ref)).toBeNull();
    expect(parseLocalizedDueDate('2026年13月1日', 'zh', ref)).toBeNull();
    expect(parseLocalizedDueDate('   ', 'zh', ref)).toBeNull();

    // Zero quantifiers must not become INTERVAL=0 or COUNT=0
    expect(normalizeLocalizedRecurrenceInput('每0天')).toBe('每0天');
    expect(normalizeLocalizedRecurrenceInput('每天，共0次')).not.toContain('for 0 times');
  });

  test('preserves unsupported/complex RRULEs losslessly in custom mode', () => {
    const edgeRules = [
      'RRULE:FREQ=DAILY;BYHOUR=9',
      'RRULE:FREQ=DAILY;COUNT=5;UNTIL=20261231T235959Z',
      'RRULE:FREQ=MONTHLY;BYMONTHDAY=-1',
      'RRULE:FREQ=YEARLY;BYMONTH=6;BYMONTHDAY=15',
    ];
    for (const raw of edgeRules) {
      const cfg = parseRRuleToConfig(raw);
      expect(cfg.mode).toBe('custom');
      expect(cfg.customText).toBe(raw);
      expect(buildRRuleFromConfig(cfg)).toBe(raw);
    }
  });

  test('clamps out-of-range builder numbers and keeps daily interval=1 engine-compatible', () => {
    const monthly = buildRRuleFromConfig({
      ...createDefaultRecurrenceConfig('monthly'),
      interval: 2.9,
      monthDay: 99,
    });
    expect(monthly).toContain('INTERVAL=2');
    expect(monthly).toContain('BYMONTHDAY=31');

    const daily = buildRRuleFromConfig({
      ...createDefaultRecurrenceConfig('daily'),
      interval: 1,
    });
    expect(daily).toBe('RRULE:FREQ=DAILY');
    expect(getUnsupportedRRuleReason(RRule.fromString(daily))).toBeNull();
  });

  test('formatRRuleLocalized and mapFrequencyErrorKey never throw on malformed input', () => {
    expect(formatRRuleLocalized('   ', 'zh')).toBe('');
    expect(formatRRuleLocalized('FREQ=INVALID', 'zh')).toBe('FREQ=INVALID');
    expect(mapFrequencyErrorKey('   ')).toBe('errorGeneric');
  });
});
