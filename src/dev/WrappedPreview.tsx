import type { SupportedLanguage } from '../i18n/types';
import type { PreviewLabels } from '../i18n/devPreview';
import type { WrappedReport } from '../core/analytics/wrapped';
import { wrappedLabel } from '../i18n/wrappedPreview';

interface Props {
  report: WrappedReport | null | undefined;
  l: PreviewLabels;
  locale: SupportedLanguage;
}

export function WrappedPreview({ report, l, locale }: Props) {
  if (!report) return <p>{l.none}</p>;

  const { text, aura, dna, bingo, creative } = report;
  const t = (key: Parameters<typeof wrappedLabel>[1]) =>
    wrappedLabel(locale, key);

  const sections = [
    { title: t('text'), data: text },
    { title: t('aura'), data: aura },
    { title: t('dna'), data: dna },
    { title: t('bingo'), data: bingo },
    { title: t('awards'), data: creative.awards },
    { title: t('eras'), data: creative.eras },
    { title: t('galaxy'), data: creative.galaxy },
    { title: t('reportCard'), data: creative.reportCard },
    { title: t('museum'), data: creative.museum },
    { title: t('novel'), data: creative.novel },
    { title: t('bodyClock'), data: creative.bodyClock },
    { title: t('chaosCalendar'), data: creative.chaosCalendar },
    { title: t('emojiSignature'), data: creative.emojiSignature },
    { title: t('passport'), data: creative.passport },
    { title: t('prediction'), data: creative.prediction },
  ];

  return (
    <section>
      <h2>eXartate 2026</h2>

      {sections.map(({ title, data }) => (
        <details key={title}>
          <summary>{title}</summary>
          <pre
            style={{
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
            }}
          >
            {JSON.stringify(
              data,
              (_, value) =>
                typeof value === 'bigint' ? value.toString() : value,
              2,
            )}
          </pre>
        </details>
      ))}
    </section>
  );
}
