import { useTranslation } from 'react-i18next';
import { fallbackLanguage, normalizeLanguage } from '../i18n/config';
import { supportedLanguages, type SupportedLanguage } from '../i18n/types';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const activeLanguage =
    normalizeLanguage(i18n.resolvedLanguage ?? i18n.language) ??
    fallbackLanguage;

  const changeLanguage = (language: SupportedLanguage): void => {
    void i18n.changeLanguage(language);
  };

  return (
    <div
      className="language-switcher"
      role="group"
      aria-label={t('language.switcherLabel')}
    >
      {supportedLanguages.map((language) => (
        <button
          className="language-switcher__option"
          type="button"
          aria-label={t(`language.${language}`)}
          aria-pressed={activeLanguage === language}
          data-active={activeLanguage === language}
          key={language}
          onClick={() => changeLanguage(language)}
        >
          {language.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
