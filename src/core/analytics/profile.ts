import type { ActivityMetrics } from './activity';
import type { EngagementReport } from './engagement';
import type { TextReport } from './text';

export function describeHabits(
  m: ActivityMetrics | null,
  e: EngagementReport,
  t: TextReport,
) {
  const hourBands = m
    ? [0, 6, 12, 18].map((start) =>
        m.hourly.slice(start, start + 6).reduce((a, b) => a + b, 0),
      )
    : null;
  const activeShare = m?.observedSpan
    ? m.activeDays / m.observedSpan.days
    : null;
  const profile = {
    posts: m?.total ?? null,
    activeDays: m?.activeDays ?? null,
    hourBands,
    peakHour: m?.peak.hour ?? null,
    kinds: m?.byKind ?? null,
    averageLength: t.averageLength,
    uppercaseShare: t.uppercaseShare,
    emojiShare: t.totals ? t.totals.emojiPosts / t.coverage.measured : null,
    replyTargets: e.verifiedDistinctReplyTargets,
    activeShare,
  };
  function character() {
    if (!m || m.total < 3 || !hourBands) return null;
    if (m.byKind.reply.count * 2 >= m.total) return 'reply_goblin';
    if (m.byKind.retweet.count * 2 >= m.total) return 'rt_curator';
    if (hourBands[0] * 2 >= m.total) return 'midnight_philosopher';
    if (
      m.observedSpan &&
      m.observedSpan.days >= 14 &&
      activeShare !== null &&
      activeShare <= 0.2
    )
      return 'ghost';
    const knownKinds = Object.entries(m.byKind).filter(
      ([k, v]) => k !== 'unknown' && v.count > 0,
    ).length;
    if (knownKinds >= 3 && hourBands.filter((x) => x > 0).length >= 3)
      return 'chaos_envoy';
    return 'chronicler';
  }
  return { ...profile, character: character() };
}
export type Habits = ReturnType<typeof describeHabits>;
const levels = [
  'ghost',
  'observer',
  'familiar_face',
  'timeline_star',
  'internet_icon',
] as const;
export function twitterAura(m: ActivityMetrics | null, e: EngagementReport) {
  const components = {
    activity: m?.total ? Math.min(100, (100 * m.activeDays) / 20) : null,
    streak: m?.longestStreak
      ? Math.min(100, (100 * m.longestStreak.days) / 7)
      : null,
    engagement:
      e.coverage.withBoth >= 3 && e.averageEngagement !== null
        ? Math.min(100, (100 * e.averageEngagement) / 20)
        : null,
  };
  const measured = Object.values(components).filter(
    (x): x is number => x !== null,
  );
  const score =
    m && m.total >= 3 && m.activeDays >= 2
      ? Math.round(measured.reduce((sum, x) => sum + x, 0) / measured.length)
      : null;
  return {
    components,
    score,
    level: score === null ? null : levels[Math.min(4, Math.floor(score / 20))],
  };
}
