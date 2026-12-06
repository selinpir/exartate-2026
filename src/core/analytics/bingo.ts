import type { ActivityReport } from './activity';
import type { EngagementReport } from './engagement';
import type { TextReport } from './text';
import type { Habits } from './profile';

export type BingoState = 'met' | 'unmet' | 'unavailable';

export const bingoThresholds = {
  three_posts: 500,
  three_days: 100,
  weekend_post: 50,
  night_post: 25,
  three_day_streak: 15,
  busy_day: 25,
  two_months: 10,
  morning_post: 50,
  reply_post: 100,
  quote_post: 25,
  two_targets: 30,
  five_likes: 100,
  reposted_once: 20,
  question_post: 50,
  emoji_post: 100,
  exclamation_post: 50,
} as const;

type Line = {
  direction: 'row' | 'column' | 'diagonal';
  index: number;
  state: BingoState;
};

export function bingoLines(cells: readonly { state: BingoState }[]): Line[] {
  function line(
    direction: Line['direction'],
    index: number,
    start: number,
    step: number,
  ): Line {
    const states = [0, 1, 2, 3].map((i) => cells[start + i * step].state);

    return {
      direction,
      index,
      state: states.includes('unmet')
        ? 'unmet'
        : states.includes('unavailable')
          ? 'unavailable'
          : 'met',
    };
  }

  return [
    ...[0, 1, 2, 3].map((i) => line('row', i, i * 4, 1)),
    ...[0, 1, 2, 3].map((i) => line('column', i, i, 4)),
    line('diagonal', 0, 0, 5),
    line('diagonal', 1, 3, 3),
  ];
}

export function makeBingo(
  activity: ActivityReport,
  e: EngagementReport,
  t: TextReport,
  p: Habits,
) {
  const m = activity.metrics;
  const c = e.coverage;

  const observed =
    m !== null &&
    activity.tweetSource === 'present' &&
    !activity.unplacedDates &&
    !activity.invalidIds;

  const typed = m?.byKind.unknown.count === 0;

  const written =
    t.coverage.eligible === t.coverage.measured &&
    t.coverage.redactedOnly === 0;

  function cell<K extends string>(
    id: K,
    value: number | null | undefined,
    threshold: number,
    fieldsComplete = true,
  ) {
    const state: BingoState =
      value != null && value >= threshold
        ? 'met'
        : value != null && observed && fieldsComplete
          ? 'unmet'
          : 'unavailable';

    return {
      id,
      value: value ?? null,
      threshold,
      state,
    };
  }

  const cells = [
    cell('three_posts', m?.total, bingoThresholds.three_posts),

    cell('three_days', m?.activeDays, bingoThresholds.three_days),

    cell(
      'weekend_post',
      m?.weekSplit.weekend.count,
      bingoThresholds.weekend_post,
    ),

    cell('night_post', p.hourBands?.[0], bingoThresholds.night_post),

    cell(
      'three_day_streak',
      m?.longestStreak?.days,
      bingoThresholds.three_day_streak,
    ),

    cell('busy_day', m?.peak.maxDailyCount, bingoThresholds.busy_day),

    cell(
      'two_months',
      m?.monthly.filter((n) => n !== null && n > 0).length,
      bingoThresholds.two_months,
    ),

    cell('morning_post', p.hourBands?.[1], bingoThresholds.morning_post),

    cell('reply_post', c.replyReferences, bingoThresholds.reply_post, typed),

    cell(
      'quote_post',
      m?.byKind.quote.count,
      bingoThresholds.quote_post,
      typed,
    ),

    cell(
      'two_targets',
      e.verifiedDistinctReplyTargets,
      bingoThresholds.two_targets,
      typed && c.identifiedReplies === c.replyReferences,
    ),

    cell(
      'five_likes',
      e.topLiked ? Number(e.topLiked.score) : null,
      bingoThresholds.five_likes,
      c.withLikes === c.eligible,
    ),

    cell(
      'reposted_once',
      e.topRetweeted ? Number(e.topRetweeted.score) : null,
      bingoThresholds.reposted_once,
      c.withRetweets === c.eligible,
    ),

    cell(
      'question_post',
      t.totals?.questions,
      bingoThresholds.question_post,
      written,
    ),

    cell(
      'emoji_post',
      t.totals?.emojiPosts,
      bingoThresholds.emoji_post,
      written,
    ),

    cell(
      'exclamation_post',
      t.totals?.exclamations,
      bingoThresholds.exclamation_post,
      written,
    ),
  ];

  // Deterministic local board layout.
  let seed = 2166136261;

  for (const ch of m?.first?.id ?? '') {
    seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  }

  for (let i = cells.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    const j = Math.floor((seed / 4294967296) * (i + 1));

    [cells[i], cells[j]] = [cells[j], cells[i]];
  }

  const lines = bingoLines(cells);

  return {
    size: 4 as const,
    cells,
    lines,

    completed: cells.filter((c) => c.state === 'met').length,

    unknown: cells.filter((c) => c.state === 'unavailable').length,

    completedLines: lines.filter((l) => l.state === 'met').length,
  };
}
