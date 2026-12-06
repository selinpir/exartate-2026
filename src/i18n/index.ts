import { createInstance, type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import {
  baseI18nConfig,
  fallbackLanguage,
  getBrowserLanguages,
  normalizeLanguage,
  selectInitialLanguage,
} from './config';

function updateDocumentLanguage(language: string): void {
  if (typeof document === 'undefined') {
    return;
  }

  document.documentElement.lang =
    normalizeLanguage(language) ?? fallbackLanguage;
}

export function createI18n(
  preferredLanguages: readonly string[] = getBrowserLanguages(),
): i18n {
  const instance = createInstance();

  instance.on('languageChanged', updateDocumentLanguage);
  void instance.use(initReactI18next).init({
    ...baseI18nConfig,
    lng: selectInitialLanguage(preferredLanguages),
  });

  return instance;
}

const i18nInstance = createI18n();

export default i18nInstance;
