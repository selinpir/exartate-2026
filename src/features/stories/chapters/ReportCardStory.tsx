import { useTranslation } from 'react-i18next';
import type { AnalysisReports } from '../../../workers/archiveWorker.types';

interface Props {
  reports: AnalysisReports;
}

export function ReportCardStory({ reports }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');

  const { activity, engagement } = reports;
  const metrics = activity.metrics;

  const formatter = new Intl.NumberFormat(tr ? 'tr-TR' : 'en-US', {
    maximumFractionDigits: 1,
  });

  function n(value: number | string | null | undefined) {
    if (value == null) return '—';

    return formatter.format(typeof value === 'string' ? BigInt(value) : value);
  }

  const items = [
    {
      id: 'daily',
      label: tr ? 'Günlük ortalama' : 'Daily average',
      value: n(metrics?.perCalendarDay),
      color: 'ink',
    },
    {
      id: 'likes',
      label: tr ? 'Alınan beğeni' : 'Likes received',
      value: n(engagement.totalLikes),
      color: 'pink',
    },
    {
      id: 'retweets',
      label: tr ? 'Alınan retweet' : 'Retweets received',
      value: n(engagement.totalRetweets),
      color: 'green',
    },
    {
      id: 'active',
      label: tr ? 'Aktif gün' : 'Active days',
      value: `${n(metrics?.activeDays)} / 335`,
      color: 'ink',
    },
  ];

  return (
    <div className="report-story">
      <div className="chapter-label">ANNUAL REPORT // 2026</div>

      <h1 className="report-heading">
        Twitter
        <span>{tr ? 'Karnen.' : 'Report Card.'}</span>
      </h1>

      <article className="report-window">
        <header className="report-window-header">
          <span>report_card_2026.txt</span>
          <span aria-hidden="true">□ ×</span>
        </header>

        <div className="report-window-body">
          <div className="report-profile">
            <div className="post-avatar">@</div>

            <div>
              <strong>@yourtimeline</strong>

              <small>
                {tr ? '2026 İNTERNET DÖNEMİ' : '2026 INTERNET YEAR'}
              </small>
            </div>
          </div>

          <div className="report-total">
            <strong>{n(metrics?.total)}</strong>

            <span>{tr ? 'TOPLAM PAYLAŞIM' : 'TOTAL POSTS'}</span>
          </div>

          <div className="report-metrics">
            {items.map((item) => (
              <div className="report-metric" key={item.id}>
                <strong className={`metric-${item.color}`}>{item.value}</strong>

                <small>{item.label}</small>
              </div>
            ))}
          </div>
        </div>
      </article>

      <div className="report-streak">
        <small>
          {tr ? 'EN UZUN AKTİVİTE SERİSİ' : 'LONGEST ACTIVITY STREAK'}
        </small>

        <strong>
          {n(metrics?.longestStreak?.days)} {tr ? 'GÜN' : 'DAYS'}
        </strong>
      </div>

      <p className="report-footnote">
        {tr
          ? 'Etkileşim sayıları, arşivde bulunan ölçülebilir verileri ve arşiv oluşturulduğundaki değerleri yansıtır.'
          : 'Engagement counts reflect measurable data and values recorded when the archive was generated.'}
      </p>
    </div>
  );
}
