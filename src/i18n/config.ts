import en from './locales/en.json';
import tr from './locales/tr.json';
import { supportedLanguages, type SupportedLanguage } from './types';

export const fallbackLanguage: SupportedLanguage = 'en';

export const resources = {
  tr: { translation: tr },
  en: { translation: en },
} as const;

export function normalizeLanguage(
  language: string | null | undefined,
): SupportedLanguage | null {
  if (!language) {
    return null;
  }

  const baseLanguage = language.trim().toLowerCase().split(/[-_]/, 1)[0];

  return supportedLanguages.find((item) => item === baseLanguage) ?? null;
}

export function selectInitialLanguage(
  preferredLanguages: readonly string[],
): SupportedLanguage {
  for (const preferredLanguage of preferredLanguages) {
    const language = normalizeLanguage(preferredLanguage);

    if (language) {
      return language;
    }
  }

  return fallbackLanguage;
}

export function getBrowserLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') {
    return [];
  }

  if (navigator.languages.length > 0) {
    return navigator.languages;
  }

  return navigator.language ? [navigator.language] : [];
}

export const baseI18nConfig = {
  resources,
  fallbackLng: fallbackLanguage,
  supportedLngs: supportedLanguages,
  defaultNS: 'translation',
  interpolation: {
    escapeValue: false,
  },
  initImmediate: false,
  returnNull: false,
} as const;
