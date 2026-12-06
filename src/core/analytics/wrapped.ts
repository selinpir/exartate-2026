import type { NormalizedArchive } from '../normalization/types';
import type { ActivityReport } from './activity';
import type { EngagementReport } from './engagement';
import { analyzeText } from './text';
import { describeHabits, twitterAura } from './profile';
import { makeBingo } from './bingo';

interface Era {
  startMonth: number;
  endMonth: number;
  posts: number;
  intensity: 'peak' | 'quieter' | 'no_posts';
}
function monthlyEras(months: (number | null)[] | undefined) {
  if (!months) return null;
  const peak = Math.max(0, ...months.map((n) => n ?? 0));
  const eras: Era[] = [];
  months.forEach((posts, i) => {
    if (posts === null) return;
    const intensity =
      posts === 0 ? 'no_posts' : posts >= peak / 2 ? 'peak' : 'quieter';
    const last = eras.at(-1);
    if (last && last.endMonth === i && last.intensity === intensity) {
      last.endMonth = i + 1;
      last.posts += posts;
    } else eras.push({ startMonth: i + 1, endMonth: i + 1, posts, intensity });
  });
  return eras;
}
export function analyzeWrapped(
  archive: NormalizedArchive,
  activity: ActivityReport,
  engagement: EngagementReport,
  checkpoint?: () => void,
) {
  const m = activity.metrics;
  const text = analyzeText(archive, checkpoint);
  const dna = describeHabits(m, engagement, text);
  const aura = twitterAura(m, engagement);
  const bingo = makeBingo(activity, engagement, text, dna);
  const awards = [
    ...(m?.longestStreak && m.longestStreak.days >= 3
      ? [{ id: 'streak_keeper' as const, value: m.longestStreak.days }]
      : []),
    ...(engagement.viral
      ? [{ id: 'encore' as const, value: engagement.viral.score }]
      : []),
    ...(text.totals && text.totals.emojiPosts >= 2
      ? [{ id: 'emoji_ink' as const, value: text.totals.emojiPosts }]
      : []),
  ];
  const museum: {
    id: string;
    timestamp: number;
    roles: ('first' | 'last' | 'longest' | 'top_engagement')[];
  }[] = [];
  function exhibit(
    role: (typeof museum)[number]['roles'][number],
    post: { id: string; timestamp: number } | null,
  ) {
    if (!post) return;
    const found = museum.find((x) => x.id === post.id);
    if (found) found.roles.push(role);
    else museum.push({ id: post.id, timestamp: post.timestamp, roles: [role] });
  }
  exhibit('first', m?.first ?? null);
  exhibit('last', m?.last ?? null);
  exhibit('longest', text.longest);
  exhibit('top_engagement', engagement.topEngagement);
  const reportCard = (['activity', 'streak', 'engagement'] as const).map(
    (subject) => {
      const value = aura.components[subject];
      return {
        subject,
        value,
        grade:
          value === null
            ? null
            : value >= 75
              ? 'A'
              : value >= 50
                ? 'B'
                : value >= 25
                  ? 'C'
                  : 'D',
      };
    },
  );
  const creative = {
    eras: monthlyEras(m?.monthly),
    galaxy: {
      observedTargets: dna.replyTargets,
      identifiedReplies: engagement.coverage.identifiedReplies,
      replyReferences: engagement.coverage.replyReferences,
      // All directed edges originate at the archive owner. Targets are local ordinals.
      edges: engagement.replyEdgeWeights.map((weight, i) => ({
        source: 'self' as const,
        target: i + 1,
        weight,
      })),
    },
    awards,
    reportCard,
    museum,
    novel: {
      words: text.totals?.words ?? null,
      wordsPerPage: 250,
      pages: text.totals ? text.totals.words / 250 : null,
    },
    bodyClock: { hours: m?.hourly ?? null, peakHour: dna.peakHour },
    chaosCalendar: m?.daily ?? null,
    emojiSignature: text.emojis?.slice(0, 3) ?? null,
    passport: {
      year: archive.period.year,
      zone: archive.period.timezone,
      posts: dna.posts,
      activeDays: dna.activeDays,
      character: dna.character,
      auraLevel: aura.level,
      bingoCompleted: bingo.completed,
    },
    prediction:
      archive.period.year === 2026 && dna.character
        ? { year: 2027, fictional: true as const, prompt: dna.character }
        : null,
  };
  checkpoint?.();
  return { text, dna, aura, bingo, creative };
}
export type WrappedReport = ReturnType<typeof analyzeWrapped>;
