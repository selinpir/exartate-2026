import { useTranslation } from 'react-i18next';
import type { AnalysisReports } from '../../../workers/archiveWorker.types';

interface Props {
  reports: AnalysisReports;
}

export function VocabularyStory({ reports }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');

  const text = reports.wrapped.text;

  const formatter = new Intl.NumberFormat(tr ? 'tr-TR' : 'en-US');

  const words = text.words ?? [];
  const emojis = text.emojis ?? [];
  const phrases = text.phrases ?? [];

  const topWords = words.slice(0, 3);
  const topEmojis = emojis.slice(0, 5);
  const topPhrase = phrases[0];
  const otherWords = words.slice(3);

  const hasContent =
    topWords.length > 0 || topEmojis.length > 0 || topPhrase !== undefined;

  return (
    <div className="vocabulary-story">
      <div className="chapter-label">INTERNET DICTIONARY // 2026</div>

      <h1 className="vocabulary-heading">
        {tr ? (
          <>
            İnternet
            <br />
            Sözlüğün.
          </>
        ) : (
          <>
            Internet
            <br />
            Dictionary.
          </>
        )}
      </h1>

      {!hasContent && (
        <p className="vocabulary-empty">
          {tr
            ? 'Sözlüğünü oluşturmak için yeterli metin verisi bulunamadı.'
            : 'There is not enough text data to create your dictionary.'}
        </p>
      )}

      {topWords.length > 0 && (
        <section className="vocabulary-words">
          <h2 className="vocabulary-label">
            {tr ? "2026'DA DİLİNE DOLANANLAR:" : 'YOUR GO-TO WORDS IN 2026:'}
          </h2>

          {topWords.map((word, index) => (
            <div
              key={word.value}
              className={`word-poster word-poster-${index + 1}`}
            >
              <small>
                {String(index + 1).padStart(2, '0')}
                {' / '}
                {formatter.format(word.count)} {tr ? 'KEZ' : 'TIMES'}
              </small>

              <strong>{word.value}</strong>
            </div>
          ))}
        </section>
      )}

      {topEmojis.length > 0 && (
        <section className="vocabulary-emoji-window">
          <h2 className="vocabulary-label">
            {tr ? 'EMOJİ KLAVYEN' : 'YOUR EMOJI KEYBOARD'}
          </h2>

          <div className="vocabulary-emojis">
            {topEmojis.map((item) => (
              <div key={item.value} className="vocabulary-emoji-key">
                <span>{item.value}</span>

                <small>{formatter.format(item.count)}</small>
              </div>
            ))}
          </div>
        </section>
      )}

      {(topPhrase || otherWords.length > 0) && (
        <details className="vocabulary-details">
          <summary>
            {tr ? 'İfadeler ve diğer kelimeler' : 'Phrases and other words'}
          </summary>

          {topPhrase && (
            <section className="vocabulary-phrase">
              <h2 className="vocabulary-label">
                {tr
                  ? 'EN SIK TEKRARLADIĞIN İFADE'
                  : 'YOUR MOST REPEATED PHRASE'}
              </h2>

              <strong>“{topPhrase.value}”</strong>

              <small>
                {formatter.format(topPhrase.count)} {tr ? 'kez' : 'times'}
              </small>
            </section>
          )}

          {otherWords.length > 0 && (
            <ol start={4}>
              {otherWords.map((word) => (
                <li key={word.value}>
                  <span>{word.value}</span>
                  <strong>{formatter.format(word.count)}</strong>
                </li>
              ))}
            </ol>
          )}
        </details>
      )}

      <p className="vocabulary-footnote">
        {tr
          ? 'Sonuçlar filtrelenmiş metinlerden hesaplanır. Bazı kelimeler ve ifadeler analiz dışında bırakılabilir.'
          : 'Results are calculated from filtered text. Some words and phrases may be excluded.'}
      </p>
    </div>
  );
}
