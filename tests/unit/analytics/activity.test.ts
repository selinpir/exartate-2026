import { it, expect } from 'vitest';
import { analyzeActivity } from '../../../src/core/analytics/activity';
import {
  activityDataset,
  type ExamplePost,
} from '../../fixtures/synthetic/activity';
import { normalizeArchive } from '../../../src/core/normalization/normalizeArchive';
import { projected, sampleTweet } from '../../fixtures/synthetic/normalization';
const rows: ExamplePost[] = [
  ['12', '2026-01-02T09:00Z', 'reply'],
  ['11', '2026-01-02T09:00Z', 'original'],
  ['13', '2026-01-03T17:00Z', 'retweet'],
  ['14', '2026-01-05T17:00Z', 'quote'],
  ['15', '2026-01-06T17:00Z'],
  ['16', '2026-01-10T09:00Z'],
];
function metrics(input = activityDataset(rows)) {
  const result = analyzeActivity(input);
  if (!result.metrics) throw Error('expected measurable sample');
  return result.metrics;
}
it('counts unique normalized posts and primary kinds; preserves unknown suggestions', () => {
  const m = metrics();
  expect(m.total).toBe(6);
  expect(m.byKind).toEqual({
    original: { count: 1, ratio: 1 / 6 },
    reply: { count: 1, ratio: 1 / 6 },
    retweet: { count: 1, ratio: 1 / 6 },
    quote: { count: 1, ratio: 1 / 6 },
    unknown: { count: 2, ratio: 2 / 6 },
  });
});
it('compares all observed calendar days with active days and weekday/weekend shares', () => {
  const m = metrics();
  expect(m.observedSpan).toEqual({
    start: '2026-01-02',
    end: '2026-01-10',
    days: 9,
  });
  expect(m.activeDays).toBe(5);
  expect(m.perActiveDay).toBe(6 / 5);
  expect(m.perCalendarDay).toBe(6 / 9);
  expect(m.weekSplit).toEqual({
    weekday: { count: 4, ratio: 4 / 6 },
    weekend: { count: 2, ratio: 2 / 6 },
  });
});
it('selects the earliest peak and longest streak, bounding gaps by observed posts', () => {
  const m = metrics();
  expect(m.peak).toEqual({
    date: '2026-01-02',
    maxDailyCount: 2,
    month: 1,
    weekday: 4,
    hour: 9,
  });
  expect(m.longestStreak).toEqual({
    start: '2026-01-02',
    end: '2026-01-03',
    days: 2,
  });
  expect(m.longestGap).toEqual({
    start: '2026-01-07',
    end: '2026-01-09',
    days: 3,
  });
});
it('emits day, month, hour, ISO weekday and heatmap distributions with consistent margins', () => {
  const m = metrics();
  expect(m.daily).toHaveLength(335);
  expect(m.daily.slice(0, 5).map((d) => d.count)).toEqual([null, 2, 1, 0, 1]);
  expect(m.daily.at(-1)?.count).toBeNull();
  expect(m.monthly).toEqual([6, ...Array(11).fill(null)]);
  expect(m.hourly).toHaveLength(24);
  expect(m.hourly[9]).toBe(3);
  expect(m.hourly[17]).toBe(3);
  expect(m.weekdays).toEqual([1, 1, 0, 0, 2, 2, 0]);
  expect(m.heatmap).toHaveLength(7);
  for (const [day, row] of m.heatmap.entries()) {
    expect(row).toHaveLength(24);
    expect(row.reduce((a, b) => a + b)).toBe(m.weekdays[day]);
  }
  for (let hour = 0; hour < 24; hour++)
    expect(m.heatmap.reduce((sum, row) => sum + row[hour], 0)).toBe(
      m.hourly[hour],
    );
  expect(m.heatmap[4][9]).toBe(2);
});
it('is invariant to normalized row order, including equal instants, and returns minimal post references', () => {
  const posts: ExamplePost[] = [...rows, ['17', '2026-01-10T09:00Z']];
  const a = activityDataset(posts),
    before = structuredClone(a);
  const m = metrics(a);
  expect(m).toEqual(metrics(activityDataset([...posts].reverse())));
  expect(a).toEqual(before);
  expect(m.first).toEqual({ id: '11', timestamp: Date.parse(rows[0][1]) });
  expect(m.last).toEqual({ id: '17', timestamp: Date.parse(rows[5][1]) });
  expect(JSON.stringify(m)).not.toContain(sampleTweet().full_text!);
});
it('breaks ties for gap, month and daily peak by earliest local bucket', () => {
  const m = metrics(
    activityDataset([
      ['1', '2026-01-31T10:00Z'],
      ['2', '2026-03-01T10:00Z'],
      ['3', '2026-03-30T10:00Z'],
      ['4', '2026-01-30T10:00Z'],
    ]),
  );
  expect(m.longestGap).toEqual({
    start: '2026-02-01',
    end: '2026-02-28',
    days: 28,
  });
  expect(m.monthly.slice(0, 4)).toEqual([2, 0, 2, null]);
  expect(m.peak.month).toBe(1);
  expect(m.peak.date).toBe('2026-01-30');
});
it.each(['missing', 'unsupported', 'invalid', 'partial'] as const)(
  'does not invent counts for an empty %s source',
  (source) => {
    const a = activityDataset([]);
    a.capabilities.sources.tweets = source;
    expect(analyzeActivity(a)).toMatchObject({
      metrics: null,
      tweetSource: source,
    });
  },
);
it('distinguishes confirmed empty input from an archive with unplaceable tweets', () => {
  const empty = metrics(activityDataset([]));
  expect(empty.total).toBe(0);
  expect(empty.activeDays).toBe(0);
  expect(empty).toMatchObject({
    first: null,
    last: null,
    observedSpan: null,
    longestStreak: null,
    longestGap: null,
    perCalendarDay: null,
    perActiveDay: null,
    byKind: { unknown: { count: 0, ratio: null } },
    peak: {
      hour: null,
      date: null,
      month: null,
      weekday: null,
      maxDailyCount: null,
    },
  });
  const raw = projected([
    sampleTweet({ created_at: 'bad' }),
    sampleTweet({ created_at: undefined, id_str: '2' }),
  ]);
  const r = normalizeArchive(raw, { timezone: 'UTC' });
  if (!r.ok) throw Error(r.code);
  expect(analyzeActivity(r.data)).toMatchObject({
    unplacedDates: 2,
    metrics: null,
  });
});
it('retains observed metrics with a partial source and a single usable record', () => {
  const a = activityDataset([['1', '2026-08-01T23:59Z']]);
  a.capabilities.sources.tweets = 'partial';
  a.report.missingDate = 3;
  const r = analyzeActivity(a);
  expect(r).toMatchObject({
    scope: 'observedPosts',
    tweetSource: 'partial',
    period: { coverageStatus: 'unknown' },
    unplacedDates: 3,
    metrics: {
      total: 1,
      perCalendarDay: 1,
      perActiveDay: 1,
      longestGap: null,
      longestStreak: { days: 1 },
    },
  });
  expect(r.metrics?.first).toEqual(r.metrics?.last);
});
it('uses inclusive and exclusive local period boundaries and never divides by the full year', () => {
  const a = activityDataset(
    [
      ['1', '2025-12-31T20:59:59Z'],
      ['2', '2025-12-31T21:00:00Z'],
      ['3', '2026-12-01T20:59:59Z'],
      ['4', '2026-12-01T21:00:00Z'],
    ],
    { timezone: 'Europe/Istanbul' },
  );
  const m = metrics(a);
  expect(m.total).toBe(2);
  expect(m.first?.id).toBe('2');
  expect(m.last?.id).toBe('3');
  expect(m.daily[0].count).toBe(1);
  expect(m.daily.at(-1)?.count).toBe(1);
  expect(m.longestGap?.days).toBe(333);
  expect(m.hourly[0]).toBe(1);
  expect(m.hourly[23]).toBe(1);
});
it('counts leap day as a consecutive civil day', () => {
  const m = metrics(
    activityDataset(
      [
        ['1', '2024-02-28T22:00Z'],
        ['2', '2024-02-29T22:00Z'],
        ['3', '2024-03-01T22:00Z'],
      ],
      { year: 2024, timezone: 'UTC' },
    ),
  );
  expect(m.daily).toHaveLength(366);
  expect(m.longestStreak?.days).toBe(3);
  expect(m.perCalendarDay).toBe(1);
});
it('uses civil dates across spring DST and folds repeated autumn hours into one heatmap cell', () => {
  const a = activityDataset(
    [
      ['1', '2026-03-08T04:50Z'],
      ['2', '2026-03-08T07:02Z'],
      ['3', '2026-03-09T04:02Z'],
      ['4', '2026-11-01T05:30Z'],
      ['5', '2026-11-01T06:30Z'],
    ],
    { timezone: 'America/New_York' },
  );
  const m = metrics(a);
  expect(m.longestStreak).toEqual({
    start: '2026-03-07',
    end: '2026-03-09',
    days: 3,
  });
  expect(m.activeDays).toBe(4);
  expect(m.heatmap[6][1]).toBe(2);
  expect(m.heatmap[6][2]).toBe(0);
});
