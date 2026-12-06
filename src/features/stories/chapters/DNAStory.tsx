import { useTranslation } from 'react-i18next';
import type { AnalysisReports } from '../../../workers/archiveWorker.types';

interface Props {
  reports: AnalysisReports;
}

export function DNAStory({ reports }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');
  const locale = tr ? 'tr-TR' : 'en-US';

  const { dna } = reports.wrapped;
  const metrics = reports.activity.metrics;

  const formatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
  });

  function n(value: number | null | undefined): string {
    return value == null ? '—' : formatter.format(value);
  }

  function percentage(value: number | null): string {
    return value === null ? '—' : `${n(value)}%`;
  }

  const activityRatio =
    dna.activeDays == null ? null : Math.min(100, (dna.activeDays / 335) * 100);

  const peakHour =
    dna.peakHour == null ? '—' : `${String(dna.peakHour).padStart(2, '0')}:00`;

  const totalPosts = metrics?.total ?? null;

  const replyRatio =
    totalPosts !== null && totalPosts > 0 && metrics?.byKind.reply.count != null
      ? (metrics.byKind.reply.count / totalPosts) * 100
      : null;

  const indicators = [
    {
      id: 'activity',
      label: tr ? 'Aktivite yoğunluğu' : 'Activity intensity',
      value: percentage(activityRatio),
      ratio: activityRatio,
    },
    {
      id: 'replies',
      label: tr ? 'Yanıt oranı' : 'Reply ratio',
      value: percentage(replyRatio),
      ratio: replyRatio,
    },
  ];

  const character = dna.character
    ? String(dna.character).replace(/[_-]+/g, ' ').trim()
    : tr
      ? 'Henüz keşfedilmedi'
      : 'Not discovered yet';

  return (
    <div className="dna-story">
      <div className="chapter-label dna-label">DIGITAL IDENTITY // 2026</div>

      <h1 className="dna-heading">
        Twitter
        <span>{tr ? "DNA'n." : 'DNA.'}</span>
      </h1>

      <section className="dna-window">
        <header className="report-window-header">
          <span>character_profile.dat</span>
          <span aria-hidden="true">□ ×</span>
        </header>

        <div className="dna-window-body">
          <svg
            className="dna-illustration"
            viewBox="0 0 300 150"
            aria-hidden="true"
            focusable="false"
          >
            {Array.from({ length: 26 }, (_, index) => {
              const offset = 100 * Math.sin(index * 0.28);
              const y = 12 + index * 5;

              return (
                <g key={index}>
                  <line
                    x1={150 + offset}
                    y1={y}
                    x2={150 - offset}
                    y2={y}
                    stroke="#657786"
                    strokeWidth="1.5"
                  />

                  <rect
                    x={146 + offset}
                    y={y - 4}
                    width="8"
                    height="8"
                    fill="#c5ff36"
                  />

                  <rect
                    x={146 - offset}
                    y={y - 4}
                    width="8"
                    height="8"
                    fill="#1da1f2"
                  />
                </g>
              );
            })}
          </svg>

          <p className="dna-character-label">
            {tr ? 'SENİN İNTERNET KARAKTERİN' : 'YOUR INTERNET CHARACTER'}
          </p>

          <strong className="dna-character">{character}</strong>

          <small className="dna-generated">
            PROFILE_2026 // GENERATED LOCALLY
          </small>
        </div>
      </section>

      <section className="dna-indicators">
        {indicators.map((item) => (
          <div className="dna-indicator" key={item.id}>
            <div className="dna-indicator-heading">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </div>

            <div className="dna-segments" aria-hidden="true">
              {Array.from({ length: 20 }, (_, index) => (
                <span
                  key={index}
                  className={
                    item.ratio !== null && index < Math.round(item.ratio / 5)
                      ? 'dna-segment-active'
                      : ''
                  }
                />
              ))}
            </div>
          </div>
        ))}
      </section>

      <div className="dna-facts">
        <div className="dna-fact">
          <small>{tr ? 'AKTİF GÜN' : 'ACTIVE DAYS'}</small>
          <strong>{n(dna.activeDays)}</strong>
        </div>

        <div className="dna-fact">
          <small>{tr ? 'ZİRVE SAATİ' : 'PEAK HOUR'}</small>
          <strong>{peakHour}</strong>
        </div>

        <div className="dna-fact">
          <small>{tr ? 'TOPLAM PAYLAŞIM' : 'TOTAL POSTS'}</small>
          <strong>{n(dna.posts)}</strong>
        </div>

        <div className="dna-fact">
          <small>{tr ? 'YANIT VERİLEN HESAPLAR' : 'REPLIED-TO ACCOUNTS'}</small>
          <strong>{n(dna.replyTargets)}</strong>
        </div>
      </div>

      <p className="dna-footnote">
        {tr
          ? 'Bu bir kişilik testi değildir. Arşivindeki gözlemlenebilir internet alışkanlıklarının eğlenceli bir yorumudur.'
          : 'This is not a personality test. It is a playful interpretation of observable internet habits in your archive.'}
      </p>
    </div>
  );
}
