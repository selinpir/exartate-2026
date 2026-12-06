import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/locales/en.json';
import tr from '../../src/i18n/locales/tr.json';
import {
  normalizeLanguage,
  selectInitialLanguage,
} from '../../src/i18n/config';

function collectKeys(value: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;

    return child && typeof child === 'object'
      ? [path, ...collectKeys(child as Record<string, unknown>, path)]
      : [path];
  });
}

describe('language selection', () => {
  it.each([
    ['tr', 'tr'],
    ['tr-TR', 'tr'],
    ['TR_tr', 'tr'],
    ['en', 'en'],
    ['en-US', 'en'],
    ['en-GB', 'en'],
  ] as const)('normalizes %s to %s', (input, expected) => {
    expect(normalizeLanguage(input)).toBe(expected);
  });

  it('returns null for unsupported language codes', () => {
    expect(normalizeLanguage('de-DE')).toBeNull();
  });

  it('uses the first supported browser preference', () => {
    expect(selectInitialLanguage(['de-DE', 'tr-TR'])).toBe('tr');
  });

  it('falls back to English when no preference is supported', () => {
    expect(selectInitialLanguage(['de-DE', 'fr-FR'])).toBe('en');
  });
});

describe('translation resources', () => {
  it('keeps Turkish and English translation keys identical', () => {
    expect(collectKeys(tr).sort()).toEqual(collectKeys(en).sort());
  });
});
