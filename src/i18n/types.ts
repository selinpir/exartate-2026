import 'i18next';
import type en from './locales/en.json';

export const supportedLanguages = ['tr', 'en'] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number];

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: {
      translation: typeof en;
    };
  }
}
