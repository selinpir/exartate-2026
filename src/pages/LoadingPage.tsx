import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import type { Progress } from '../features/archive/types';

interface Props {
  progress: Progress | null;
  onCancel: () => void;
}

const stages = [
  {
    id: 'VALIDATING_FILE',
    tr: 'Dosyalar doğrulanıyor.',
    en: 'Validating files.',
  },
  {
    id: 'PARSING_RECORDS',
    tr: 'Tweetler okunuyor.',
    en: 'Reading tweets.',
  },
  {
    id: 'NORMALIZING_RECORDS',
    tr: '2026 verileri ayrıştırılıyor.',
    en: 'Preparing 2026 data.',
  },
  {
    id: 'ANALYZING_ACTIVITY',
    tr: 'Timeline inceleniyor.',
    en: 'Analyzing timeline.',
  },
  {
    id: 'ANALYZING_ENGAGEMENT',
    tr: 'Etkileşimler hesaplanıyor.',
    en: 'Calculating engagement.',
  },
  {
    id: 'ANALYZING_WRAPPED',
    tr: 'Wrapped hazırlanıyor.',
    en: 'Preparing your Wrapped.',
  },
] as const;

export function LoadingPage({ progress, onCancel }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');

  const current = stages.findIndex((stage) => stage.id === progress?.stage);

  return (
    <main className="wrapped-home">
      <header className="retro-header">
        <span className="brand">@exartate</span>
        <LanguageSwitcher />
      </header>

      <section className="loading-page">
        <div className="step-label">02 / 03 // PROCESSING TIMELINE</div>

        <div className="step-track" aria-hidden="true">
          <span className="step-active" />
          <span className="step-active" />
          <span />
        </div>

        <h1 className="loading-title">
          {tr ? 'İnternet' : 'Your internet'}
          <span>{tr ? 'geçmişin' : 'history'}</span>
          {tr ? 'çözülüyor.' : 'decoded.'}
        </h1>

        <section className="terminal-window">
          <header className="terminal-header">
            <span>wrapped_engine.exe</span>
            <span aria-hidden="true">_ □</span>
          </header>

          <div className="terminal-content" role="status">
            {stages.map((stage, index) => (
              <p
                key={stage.id}
                className={
                  index < current
                    ? 'terminal-done'
                    : index === current
                      ? 'terminal-current'
                      : 'terminal-waiting'
                }
              >
                {index < current ? '[OK]' : index === current ? '[>>]' : '[··]'}{' '}
                {tr ? stage.tr : stage.en}
              </p>
            ))}

            <div className="pixel-loader" aria-hidden="true">
              {Array.from({ length: 20 }, (_, index) => (
                <span
                  key={index}
                  style={{ animationDelay: `${index * 70}ms` }}
                />
              ))}
            </div>
          </div>
        </section>

        <p className="privacy-label">LOCAL PROCESSING ONLY</p>

        <button
          type="button"
          className="retro-back cancel-analysis"
          onClick={onCancel}
        >
          {tr ? 'İŞLEMİ İPTAL ET' : 'CANCEL ANALYSIS'} ×
        </button>
      </section>
    </main>
  );
}
