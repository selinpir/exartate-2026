import { Facts, Distribution } from './PreviewTables';
import { WrappedPreview } from './WrappedPreview';
import type { SupportedLanguage } from '../i18n/types';
import type { AnalysisReports } from '../workers/archiveWorker.types';
import type { PreviewLabels } from '../i18n/devPreview';
import type { ActivityMetrics } from '../core/analytics/activity';

export function PreviewResults({
  reports,
  l,
  locale,
}: {
  reports: AnalysisReports;
  l: PreviewLabels;
  locale: SupportedLanguage;
}) {
  const { activity, engagement: e } = reports;
  const { period, metrics: m } = activity,
    c = e.coverage;
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const n = (value: number | string | null) =>
    value === null
      ? l.none
      : format.format(typeof value === 'string' ? BigInt(value) : value);
  const date = new Intl.DateTimeFormat(locale, {
    timeZone: period.timezone,
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const monthFormat = new Intl.DateTimeFormat(locale, {
    month: 'long',
    timeZone: 'UTC',
  });
  const weekFormat = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    timeZone: 'UTC',
  });
  const month = (v: number | null) =>
    v === null ? l.none : monthFormat.format(Date.UTC(2026, v - 1, 1));
  const weekday = (v: number | null) =>
    v === null ? l.none : weekFormat.format(Date.UTC(2026, 0, 5 + v));
  const share = (v: ActivityMetrics['weekSplit']['weekday']) =>
    n(v.count) +
    ' · ' +
    (v.ratio === null
      ? l.none
      : new Intl.NumberFormat(locale, {
          style: 'percent',
          maximumFractionDigits: 1,
        }).format(v.ratio));
  const span = (v: ActivityMetrics['observedSpan']) =>
    v
      ? v.start + ' – ' + v.end + ' (' + n(v.days) + ' ' + l.days + ')'
      : l.none;
  const post = (v: ActivityMetrics['first']) =>
    v ? '#' + v.id + ' · ' + date.format(v.timestamp) : l.none;
  const winner = (v: typeof e.viral) =>
    v ? post(v) + ' · ' + l[v.kind] + ' · ' + n(v.score) : l.none;
  const coverage = (measured: number, eligible = c.eligible) =>
    n(measured) + ' / ' + n(eligible);
  return (
    <>
      <p>{l.observed}</p>
      <Facts
        rows={[
          [
            l.year,
            [period.startInclusive, period.endExclusive - 1]
              .map((v) =>
                new Intl.DateTimeFormat(locale, {
                  timeZone: period.timezone,
                  dateStyle: 'medium',
                }).format(v),
              )
              .join(' – '),
          ],
          [l.zone, period.timezone],
          [l.source, l[activity.tweetSource]],
          [l.noDate, n(activity.unplacedDates)],
          [l.invalidIds, n(activity.invalidIds)],
        ]}
      />
      <WrappedPreview report={reports.wrapped} l={l} locale={locale} />
      <h2>{l.activity}</h2>
      {m ? (
        <>
          <Facts
            rows={[
              [l.total, n(m.total)],
              ...(
                ['original', 'reply', 'retweet', 'quote', 'unknown'] as const
              ).map((k): [string, string] => [l[k], share(m.byKind[k])]),
              [l.span, span(m.observedSpan)],
              [l.dailyMean, n(m.perCalendarDay)],
              [l.activeMean, n(m.perActiveDay)],
              [l.active, n(m.activeDays)],
              [l.peakHour, n(m.peak.hour)],
              [l.peakDay, m.peak.date ?? l.none],
              [l.peakWeekday, weekday(m.peak.weekday)],
              [l.peakMonth, month(m.peak.month)],
              [l.maxDay, n(m.peak.maxDailyCount)],
              [l.streak, span(m.longestStreak)],
              [l.gap, span(m.longestGap)],
              [l.first, post(m.first)],
              [l.last, post(m.last)],
              [l.weekday, share(m.weekSplit.weekday)],
              [l.weekend, share(m.weekSplit.weekend)],
            ]}
          />
          <Distribution
            l={l}
            title={l.monthly}
            rows={m.monthly.map((v, i) => [month(i + 1), n(v)])}
          />
          <Distribution
            l={l}
            id="daily-activity"
            title={l.daily}
            rows={m.daily.map((v) => [v.date, n(v.count)])}
          />
          <Distribution
            l={l}
            id="hourly-activity"
            title={l.hourly}
            rows={m.hourly.map((v, i) => [String(i), n(v)])}
          />
          <Distribution
            l={l}
            title={l.weekdays}
            rows={m.weekdays.map((v, i) => [weekday(i), n(v)])}
          />
          <details>
            <summary>{l.heatmap}</summary>
            <div
              className="heatmap-scroll"
              tabIndex={0}
              role="region"
              aria-label={l.heatmap}
            >
              <table>
                <thead>
                  <tr>
                    <th>{l.weekdays}</th>
                    {m.hourly.map((_, i) => (
                      <th key={i} scope="col">
                        {i}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {m.heatmap.map((row, i) => (
                    <tr key={i}>
                      <th scope="row">{weekday(i)}</th>
                      {row.map((v, h) => (
                        <td key={h}>{n(v)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <p>{l.none}</p>
      )}
      <h2>{l.engagement}</h2>
      <p>{l.snapNote}</p>
      <h3>{l.coverage}</h3>
      <Facts
        rows={[
          [l.likes, coverage(c.withLikes)],
          [l.rts, coverage(c.withRetweets)],
          [l.pair, coverage(c.withBoth)],
          [l.replyCoverage, coverage(c.identifiedReplies, c.replyReferences)],
          [l.excluded, n(c.excludedRetweets)],
          [l.unclassified, n(c.unknownKind)],
        ]}
      />
      <Facts
        rows={[
          [l.viral, winner(e.viral)],
          [l.topLiked, winner(e.topLiked)],
          [l.topRetweeted, winner(e.topRetweeted)],
          [l.topEngagement, winner(e.topEngagement)],
          [l.mostRepliedPost, l[e.unsupported.mostRepliedPost]],
          [l.highestReplyLikeRatio, l[e.unsupported.highestReplyLikeRatio]],
          [l.totalLikes, n(e.totalLikes)],
          [l.totalRetweets, n(e.totalRetweets)],
          [l.totalEngagement, n(e.totalEngagement)],
          [l.averageEngagement, n(e.averageEngagement)],
          [
            l.bestMonth,
            e.bestMonth
              ? month(e.bestMonth.month) +
                ' · ' +
                l.score +
                ' ' +
                n(e.bestMonth.score) +
                ' (' +
                coverage(e.bestMonth.measured, e.bestMonth.eligible) +
                ')'
              : l.none,
          ],
          [
            l.mostRepliedTo,
            e.mostRepliedTo
              ? '#' + e.mostRepliedTo.id + ' · ' + n(e.mostRepliedTo.count)
              : l.none,
          ],
          [l.mostMentionedAccount, l[e.unsupported.mostMentionedAccount]],
          [l.mostLikedAccount, l[e.unsupported.mostLikedAccount]],
          [l.distinct, n(e.verifiedDistinctReplyTargets)],
          [l.engagementRate, l[e.unsupported.engagementRate]],
        ]}
      />
      <h2>{l.snapshot}</h2>
      <Facts
        rows={(['follower', 'following', 'block', 'mute'] as const).map((k) => [
          l[k],
          n(e.snapshot.counts[k]) + ' · ' + l[e.snapshot.sources[k]],
        ])}
      />
    </>
  );
}
