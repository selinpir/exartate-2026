import { useTranslation } from 'react-i18next';
import type { AnalysisReports } from '../../../workers/archiveWorker.types';

interface Props {
  reports: AnalysisReports;
}

export function AuraStory({ reports }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');

  const { aura } = reports.wrapped;

  const formatter = new Intl.NumberFormat(tr ? 'tr-TR' : 'en-US', {
    maximumFractionDigits: 1,
  });

  function n(value: number | null | undefined): string {
    return value == null ? '—' : formatter.format(value);
  }

  const score = aura.score;

  const normalizedScore = score == null ? 0 : Math.min(100, Math.max(0, score));

  const circumference = 2 * Math.PI * 105;

  const components = [
    {
      id: 'activity',
      label: tr ? 'Aktivite' : 'Activity',
      value: aura.components.activity,
      color: 'blue',
    },
    {
      id: 'streak',
      label: tr ? 'Süreklilik' : 'Consistency',
      value: aura.components.streak,
      color: 'acid',
    },
    {
      id: 'engagement',
      label: tr ? 'Etkileşim' : 'Engagement',
      value: aura.components.engagement,
      color: 'pink',
    },
  ];

  const level =
    aura.level == null ? '—' : String(aura.level).replace(/[_-]+/g, ' ');

  return (
    <div className="aura-story">
      <div className="chapter-label">AURA SYSTEM // 2026</div>

      <h1 className="aura-heading">
        Twitter
        <span>{tr ? 'Auran.' : 'Aura.'}</span>
      </h1>

      <div className="aura-radar">
        <svg
          viewBox="0 0 300 300"
          className="aura-visual"
          aria-hidden="true"
          focusable="false"
        >
          <circle
            cx="150"
            cy="150"
            r="140"
            fill="none"
            stroke="#14171a"
            strokeWidth="1"
            strokeDasharray="3 7"
          />

          <circle
            cx="150"
            cy="150"
            r="123"
            fill="none"
            stroke="#14171a"
            strokeWidth="1"
            opacity="0.35"
          />

          {Array.from({ length: 60 }, (_, index) => {
            const angle = (index * 6 * Math.PI) / 180;

            const inner = index % 5 === 0 ? 126 : 132;

            return (
              <line
                key={index}
                x1={150 + inner * Math.cos(angle)}
                y1={150 + inner * Math.sin(angle)}
                x2={150 + 138 * Math.cos(angle)}
                y2={150 + 138 * Math.sin(angle)}
                stroke="#14171a"
                strokeWidth={index % 5 === 0 ? 2 : 1}
              />
            );
          })}

          <circle
            cx="150"
            cy="150"
            r="105"
            fill="#14171a"
            stroke="#126aa3"
            strokeWidth="12"
          />

          {score != null && (
            <circle
              cx="150"
              cy="150"
              r="105"
              fill="none"
              stroke="#c5ff36"
              strokeWidth="12"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - normalizedScore / 100)}
              transform="rotate(-90 150 150)"
              className="aura-score-ring"
            />
          )}

          <circle
            cx="150"
            cy="150"
            r="85"
            fill="none"
            stroke="#657786"
            strokeWidth="1"
            strokeDasharray="2 6"
          />

          <path
            d="M150 32V48 M150 252V268 M32 150H48 M252 150H268"
            stroke="#14171a"
            strokeWidth="2"
          />
        </svg>

        <div className="aura-score-content">
          <small>{tr ? 'AURA SKORUN' : 'YOUR AURA SCORE'}</small>

          <strong>{n(score)}</strong>

          <span>/ 100</span>
        </div>
      </div>

      <div className="aura-level">
        <small>{tr ? 'AURA SEVİYEN' : 'YOUR AURA LEVEL'}</small>

        <strong>{level}</strong>
      </div>

      <section className="aura-window">
        <header className="report-window-header aura-window-header">
          <span>aura_analysis.exe</span>
          <span aria-hidden="true">□ ×</span>
        </header>

        <div className="aura-window-body">
          {components.map((component) => (
            <div className="aura-component" key={component.id}>
              <div className="aura-component-heading">
                <span>{component.label}</span>

                <strong>
                  {n(component.value)}
                  {component.value != null && ' / 100'}
                </strong>
              </div>

              <div className="aura-segments" aria-hidden="true">
                {Array.from({ length: 20 }, (_, index) => (
                  <span
                    key={index}
                    className={
                      component.value != null &&
                      index < Math.round(component.value / 5)
                        ? `aura-segment-${component.color}`
                        : ''
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <details className="aura-explanation">
        <summary>
          {tr ? 'Auram nasıl hesaplanıyor?' : 'How is my aura calculated?'}
        </summary>

        <p>
          {tr
            ? 'Aura skorun, arşivindeki ölçülebilir aktivite, süreklilik ve etkileşim verilerinden oluşturulur.'
            : 'Your aura score is based on measurable activity, consistency and engagement data in your archive.'}
        </p>

        <p>
          {tr
            ? 'Bu skor diğer kullanıcılarla yapılan bir karşılaştırma veya popülerlik sıralaması değildir.'
            : 'This score is not a comparison with other users or a popularity ranking.'}
        </p>
      </details>

      <p className="aura-footnote">
        {tr
          ? 'İnternet alışkanlıklarının eğlenceli bir ölçümü. Kişisel değerinin değil.'
          : 'A playful measure of your internet habits. Not your personal worth.'}
      </p>
    </div>
  );
}
