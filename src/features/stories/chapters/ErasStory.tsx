import { useTranslation } from 'react-i18next';
import type { AnalysisReports } from '../../../workers/archiveWorker.types';

interface Props {
  reports: AnalysisReports;
}

export function ErasStory({ reports }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');
  const locale = tr ? 'tr-TR' : 'en-US';

  const metrics = reports.activity.metrics;

  const formatter = new Intl.NumberFormat(locale);

  function n(value: number | null | undefined): string {
    return value == null ? '—' : formatter.format(value);
  }

  const monthFormatter = new Intl.DateTimeFormat(locale, {
    month: 'long',
    timeZone: 'UTC',
  });

  const shortMonthFormatter = new Intl.DateTimeFormat(locale, {
    month: 'short',
    timeZone: 'UTC',
  });

  const weekdayFormatter = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    timeZone: 'UTC',
  });

  function monthName(month: number): string {
    return monthFormatter.format(Date.UTC(2026, month - 1, 1));
  }

  if (!metrics) {
    return (
      <div className="eras-story">
        <h1>{tr ? 'Twitter Dönemlerin' : 'Twitter Eras'}</h1>

        <p>
          {tr ? 'Aktivite verisi bulunamadı.' : 'No activity data available.'}
        </p>
      </div>
    );
  }

  const { monthly, daily, peak } = metrics;

  const monthlyMax = Math.max(1, ...monthly.map((count) => count ?? 0));

  const dailyMax = Math.max(1, ...daily.map((day) => day.count ?? 0));

  const month = peak.month;
  const weekday = peak.weekday;
  const hour = peak.hour;

  let peakMonth = '—';
  let peakMonthCount = '—';
  let peakWeekday = '—';
  let peakHour = '—';

  if (typeof month === 'number' && month >= 1 && month <= 12) {
    peakMonth = monthName(month);
    peakMonthCount = n(monthly[month - 1]);
  }

  if (typeof weekday === 'number' && weekday >= 0 && weekday <= 6) {
    peakWeekday = weekdayFormatter.format(Date.UTC(2026, 0, 5 + weekday));
  }

  if (typeof hour === 'number' && hour >= 0 && hour <= 23) {
    peakHour = `${String(hour).padStart(2, '0')}:00`;
  }

  function intensity(count: number | null): number {
    if (count === null) return -1;
    if (count <= 0) return 0;

    return Math.min(4, Math.max(1, Math.ceil((count / dailyMax) * 4)));
  }

  return (
    <div className="eras-story">
      <div className="chapter-label">TIMELINE ERAS // 2026</div>

      <h1 className="eras-heading">
        Twitter
        <span>{tr ? 'Dönemlerin.' : 'Eras.'}</span>
      </h1>

      <section className="eras-window">
        <header className="report-window-header">
          <span>activity_calendar.exe</span>
          <span aria-hidden="true">□ ×</span>
        </header>

        <div className="eras-chart">
          <div className="eras-chart-bars">
            {monthly.map((count, index) => {
              const isPeak = month === index + 1;

              const height =
                count === null || count <= 0
                  ? 0
                  : Math.max(2, (count / monthlyMax) * 100);

              const label = `${monthName(index + 1)}: ${n(count)}`;

              return (
                <div key={index} className="eras-bar-column" title={label}>
                  <div className="eras-bar-track">
                    {count === null ? (
                      <span className="eras-missing-bar" aria-label={label}>
                        —
                      </span>
                    ) : (
                      <div
                        className={`eras-bar ${isPeak ? 'eras-bar-peak' : ''}`}
                        style={{ height: `${height}%` }}
                      />
                    )}
                  </div>

                  <small>
                    {shortMonthFormatter.format(Date.UTC(2026, index, 1))}
                  </small>
                </div>
              );
            })}
          </div>

          <p className="eras-chart-note">
            {tr
              ? '* Aralık yalnızca 1 Aralık gününü kapsar.'
              : '* December includes December 1 only.'}
          </p>
        </div>
      </section>

      <div className="eras-peak-month">
        <div>
          <small>{tr ? 'EN AKTİF AYIN' : 'YOUR MOST ACTIVE MONTH'}</small>

          <strong>{peakMonth}</strong>
        </div>

        <div className="eras-peak-count">
          <strong>{peakMonthCount}</strong>

          <small>{tr ? 'paylaşım' : 'posts'}</small>
        </div>
      </div>

      <div className="eras-time-grid">
        <div className="eras-time-item">
          <small>{tr ? 'EN AKTİF HAFTA GÜNÜ' : 'MOST ACTIVE WEEKDAY'}</small>

          <strong>{peakWeekday}</strong>
        </div>

        <div className="eras-time-item eras-clock">
          <small>{tr ? 'EN AKTİF SAAT' : 'MOST ACTIVE HOUR'}</small>

          <strong>{peakHour}</strong>
        </div>
      </div>

      <details className="eras-calendar-details">
        <summary>
          {tr
            ? 'Günlük aktivite takvimini gör'
            : 'View daily activity calendar'}
        </summary>

        <section className="eras-calendar">
          <h2>{tr ? 'Dijital ayak izin' : 'Your digital footprint'}</h2>

          <div
            className="eras-heatmap"
            role="img"
            aria-label={
              tr
                ? '335 günlük paylaşım yoğunluğu takvimi'
                : '335-day posting activity calendar'
            }
          >
            {daily.map((day) => (
              <span
                key={day.date}
                className={`eras-cell intensity-${intensity(day.count)}`}
                title={`${day.date}: ${n(day.count)}`}
                aria-hidden="true"
              />
            ))}
          </div>

          <div className="eras-legend">
            <span>{tr ? 'Az' : 'Less'}</span>

            {[0, 1, 2, 3, 4].map((level) => (
              <span key={level} className={`eras-cell intensity-${level}`} />
            ))}

            <span>{tr ? 'Çok' : 'More'}</span>
          </div>

          <div className="eras-legend">
            <span className="eras-cell intensity--1" />

            <span>{tr ? 'Veri yok' : 'No data'}</span>
          </div>

          <p className="eras-chart-note">
            {tr ? '01 Ocak – 01 Aralık 2026' : 'January 1 – December 1, 2026'}
            {' · '}
            {reports.activity.period.timezone}
          </p>

          <div className="eras-data-details">
            <h3>{tr ? 'Aylık veriler' : 'Monthly data'}</h3>

            <dl>
              {monthly.map((count, index) => (
                <div key={index}>
                  <dt>{monthName(index + 1)}</dt>
                  <dd>{n(count)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </details>
    </div>
  );
}
