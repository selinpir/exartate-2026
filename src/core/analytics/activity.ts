import { localCalendar } from '../normalization/analysisPeriod';
import type {
  AnalysisPeriod,
  NormalizedArchive,
  TweetKind,
} from '../normalization/types';
import type { Availability } from '../../features/archive/types';

const dayMs = 86_400_000;
const zeros = (length: number): number[] => Array<number>(length).fill(0);
interface DaySpan {
  start: string;
  end: string;
  days: number;
}
interface PostRef {
  id: string;
  timestamp: number;
}
interface Share {
  count: number;
  ratio: number | null;
}

export interface ActivityMetrics {
  total: number;
  byKind: Record<TweetKind, Share>;
  activeDays: number;
  observedSpan: DaySpan | null;
  perCalendarDay: number | null;
  perActiveDay: number | null;
  peak: {
    hour: number | null;
    date: string | null;
    weekday: number | null;
    month: number | null;
    maxDailyCount: number | null;
  };
  longestStreak: DaySpan | null;
  longestGap: DaySpan | null;
  first: PostRef | null;
  last: PostRef | null;
  daily: { date: string; count: number | null }[];
  monthly: (number | null)[];
  hourly: number[];
  weekdays: number[];
  weekSplit: { weekday: Share; weekend: Share };
  heatmap: number[][];
}

export interface ActivityReport {
  scope: 'observedPosts';
  period: AnalysisPeriod;
  tweetSource: Availability;
  unplacedDates: number;
  invalidIds: number;
  metrics: ActivityMetrics | null;
}

// Strict improvement preserves the earliest bucket on ties.
function peakIndex(counts: number[]): number | null {
  let best: number | null = null;
  for (const [index, count] of counts.entries()) {
    if (count > 0 && (best === null || count > counts[best])) best = index;
  }
  return best;
}

function summarizeDays(counts: number[], yearStart: number) {
  const dateAt = (index: number) =>
    new Date(yearStart + index * dayMs).toISOString().slice(0, 10);
  const span = (a: number, b: number): DaySpan => ({
    start: dateAt(a),
    end: dateAt(b),
    days: b - a + 1,
  });
  let first = -1,
    previous = -1,
    runStart = -1,
    activeDays = 0;
  let longestStreak: DaySpan | null = null,
    longestGap: DaySpan | null = null;
  for (const [day, count] of counts.entries()) {
    if (count === 0) continue;
    activeDays++;
    if (first === -1) first = day;
    if (previous === -1 || day !== previous + 1) runStart = day;
    if (day - runStart + 1 > (longestStreak?.days ?? 0))
      longestStreak = span(runStart, day);
    if (previous !== -1 && day - previous - 1 > (longestGap?.days ?? 0))
      longestGap = span(previous + 1, day - 1);
    previous = day;
  }
  const observedSpan = first === -1 ? null : span(first, previous);
  const daily = counts.map((count, i) => ({
    date: dateAt(i),
    count: i >= first && i <= previous ? count : null,
  }));
  return { activeDays, observedSpan, longestStreak, longestGap, daily };
}

// Input is the unique, date-filtered projection produced by normalizeArchive.
// No sort, second ID set, text access, or copy of the source records is needed.
export function analyzeActivity(
  archive: NormalizedArchive,
  checkpoint?: () => void,
): ActivityReport {
  checkpoint?.();
  const { period, capabilities, report } = archive;
  const tweetSource = capabilities.sources.tweets;
  const result: ActivityReport = {
    scope: 'observedPosts',
    period,
    tweetSource,
    unplacedDates: report.missingDate + report.invalidDate,
    invalidIds: report.warnings.INVALID_TWEET_ID ?? 0,
    metrics: null,
  };
  if (tweetSource !== 'present' && tweetSource !== 'partial') return result;

  const calendar = localCalendar(period.timezone);
  // UTC here is a numbering system for local dates, independent of DST.
  const yearStart = Date.UTC(period.year, 0, 1);
  const lastDate = calendar.partsAt(period.endExclusive - 1);
  const days = zeros(
    1 +
      (Date.UTC(lastDate.year, lastDate.month - 1, lastDate.day) - yearStart) /
        dayMs,
  );
  const hourly = zeros(24),
    weekdays = zeros(7),
    months = zeros(12);
  const heatmap = Array.from({ length: 7 }, () => zeros(24));
  const kindCounts: Record<TweetKind, number> = {
    original: 0,
    reply: 0,
    retweet: 0,
    quote: 0,
    unknown: 0,
  };
  let total = 0,
    first: PostRef | null = null,
    last: PostRef | null = null;
  for (const [index, { id, timestamp, kind }] of archive.tweets.entries()) {
    if (index % 256 === 0) checkpoint?.();
    if (timestamp === null || !Number.isSafeInteger(timestamp)) {
      result.unplacedDates++;
      continue;
    }
    if (timestamp < period.startInclusive || timestamp >= period.endExclusive)
      continue;
    const { year, month, day, hour } = calendar.partsAt(timestamp);
    const civilDate = Date.UTC(year, month - 1, day);
    const weekday = (new Date(civilDate).getUTCDay() + 6) % 7;
    days[(civilDate - yearStart) / dayMs]++;
    hourly[hour]++;
    weekdays[weekday]++;
    months[month - 1]++;
    heatmap[weekday][hour]++;
    kindCounts[kind]++;
    total++;
    if (
      !first ||
      timestamp < first.timestamp ||
      (timestamp === first.timestamp && id < first.id)
    )
      first = { id, timestamp };
    if (
      !last ||
      timestamp > last.timestamp ||
      (timestamp === last.timestamp && id > last.id)
    )
      last = { id, timestamp };
  }
  if (
    !total &&
    (tweetSource === 'partial' || result.unplacedDates || result.invalidIds)
  )
    return result;
  const summary = summarizeDays(days, yearStart);
  const { activeDays, observedSpan, daily } = summary;
  const firstMonth = observedSpan
    ? Number(observedSpan.start.slice(5, 7))
    : null;
  const lastMonth = observedSpan ? Number(observedSpan.end.slice(5, 7)) : null;
  const monthly = months.map((count, i) =>
    firstMonth !== null &&
    lastMonth !== null &&
    i + 1 >= firstMonth &&
    i + 1 <= lastMonth
      ? count
      : null,
  );
  const peakDay = peakIndex(days),
    peakMonth = peakIndex(months);
  const share = (count: number): Share => ({
    count,
    ratio: total ? count / total : null,
  });
  const weekend = weekdays[5] + weekdays[6];
  result.metrics = {
    ...summary,
    total,
    first,
    last,
    byKind: {
      original: share(kindCounts.original),
      reply: share(kindCounts.reply),
      retweet: share(kindCounts.retweet),
      quote: share(kindCounts.quote),
      unknown: share(kindCounts.unknown),
    },
    perCalendarDay: observedSpan ? total / observedSpan.days : null,
    perActiveDay: activeDays ? total / activeDays : null,
    peak: {
      hour: peakIndex(hourly),
      weekday: peakIndex(weekdays),
      month: peakMonth === null ? null : peakMonth + 1,
      date: peakDay === null ? null : daily[peakDay].date,
      maxDailyCount: peakDay === null ? null : days[peakDay],
    },
    monthly,
    hourly,
    weekdays,
    heatmap,
    weekSplit: { weekday: share(total - weekend), weekend: share(weekend) },
  };
  checkpoint?.();
  return result;
}
