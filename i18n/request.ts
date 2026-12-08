import fs from 'fs/promises';
import path from 'path';
import { getRequestConfig } from 'next-intl/server';

const DEFAULT_LOCALE = 'zh';
const SUPPORTED_LOCALES = new Set([
  'en',
  'zh',
  'ca',
  'de',
  'es',
  'fr',
  'ja',
  'ko',
  'ru',
]);

async function loadLocaleFromSettings(): Promise<string> {
  try {
    const filePath = path.join(process.cwd(), 'data', 'settings.json');
    const content = await fs.readFile(filePath, 'utf8');
    const parsed: unknown = JSON.parse(content);

    if (
      parsed &&
      typeof parsed === 'object' &&
      'system' in parsed &&
      parsed.system &&
      typeof parsed.system === 'object' &&
      'language' in parsed.system
    ) {
      const language = (parsed.system as { language?: unknown }).language;
      if (typeof language === 'string' && SUPPORTED_LOCALES.has(language)) {
        return language;
      }
    }
  } catch {
    // Fallback to default locale if settings file/directory is missing, corrupted, or unavailable during build
  }

  return DEFAULT_LOCALE;
}

export default getRequestConfig(async () => {
  const locale = await loadLocaleFromSettings();

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default
  };
});
