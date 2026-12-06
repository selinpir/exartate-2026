import { describe, expect, it } from 'vitest';
import { analyzeActivity } from '../../../src/core/analytics/activity';
import { bingoThresholds, makeBingo } from '../../../src/core/analytics/bingo';
import { analyzeEngagement } from '../../../src/core/analytics/engagement';
import { describeHabits } from '../../../src/core/analytics/profile';
import { analyzeText } from '../../../src/core/analytics/text';
import { activityDataset } from '../../fixtures/synthetic/activity';

type BingoId = keyof typeof bingoThresholds;

function completeInputs() {
  const archive = activityDataset([['1', '2026-01-01T09:00:00Z', 'original']]);
  const activity = analyzeActivity(archive);
  const engagement = analyzeEngagement(archive);
  const text = analyzeText(archive);
  const profile = describeHabits(activity.metrics, engagement, text);

  if (!activity.metrics || !text.totals || !profile.hourBands) {
    throw new Error('Expected complete synthetic reports.');
  }

  activity.tweetSource = 'present';
  activity.unplacedDates = 0;
  activity.invalidIds = 0;
  activity.metrics.byKind.unknown.count = 0;
  engagement.coverage.eligible = 1;
  engagement.coverage.withLikes = 1;
  engagement.coverage.withRetweets = 1;
  text.coverage.eligible = 1;
  text.coverage.measured = 1;
  text.coverage.redactedOnly = 0;

  return { activity, engagement, text, profile };
}

type Inputs = ReturnType<typeof completeInputs>;

const setters: Record<BingoId, (inputs: Inputs, value: number) => void> = {
  three_posts: ({ activity }, value) => {
    activity.metrics!.total = value;
  },
  three_days: ({ activity }, value) => {
    activity.metrics!.activeDays = value;
  },
  weekend_post: ({ activity }, value) => {
    activity.metrics!.weekSplit.weekend.count = value;
  },
  night_post: ({ profile }, value) => {
    profile.hourBands![0] = value;
  },
  three_day_streak: ({ activity }, value) => {
    activity.metrics!.longestStreak = {
      start: '2026-01-01',
      end: '2026-01-01',
      days: value,
    };
  },
  busy_day: ({ activity }, value) => {
    activity.metrics!.peak.maxDailyCount = value;
  },
  two_months: ({ activity }, value) => {
    activity.metrics!.monthly = Array.from({ length: 12 }, (_, index) =>
      index < value ? 1 : 0,
    );
  },
  morning_post: ({ profile }, value) => {
    profile.hourBands![1] = value;
  },
  reply_post: ({ engagement }, value) => {
    engagement.coverage.replyReferences = value;
  },
  quote_post: ({ activity }, value) => {
    activity.metrics!.byKind.quote.count = value;
  },
  two_targets: ({ engagement }, value) => {
    engagement.verifiedDistinctReplyTargets = value;
    engagement.coverage.replyReferences = value;
    engagement.coverage.identifiedReplies = value;
  },
  five_likes: ({ engagement }, value) => {
    engagement.topLiked = {
      id: '1',
      kind: 'original',
      timestamp: Date.parse('2026-01-01T09:00:00Z'),
      score: value,
    };
  },
  reposted_once: ({ engagement }, value) => {
    engagement.topRetweeted = {
      id: '1',
      kind: 'original',
      timestamp: Date.parse('2026-01-01T09:00:00Z'),
      score: value,
    };
  },
  question_post: ({ text }, value) => {
    text.totals!.questions = value;
  },
  emoji_post: ({ text }, value) => {
    text.totals!.emojiPosts = value;
  },
  exclamation_post: ({ text }, value) => {
    text.totals!.exclamations = value;
  },
};

function cellState(id: BingoId, value: number) {
  const inputs = completeInputs();
  setters[id](inputs, value);

  return makeBingo(
    inputs.activity,
    inputs.engagement,
    inputs.text,
    inputs.profile,
  ).cells.find((cell) => cell.id === id)?.state;
}

describe('Twitter Bingo thresholds', () => {
  it('keeps the annual game-design thresholds under stable technical IDs', () => {
    expect(bingoThresholds).toEqual({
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
    });
  });

  it.each(Object.entries(bingoThresholds) as [BingoId, number][])(
    'marks %s met exactly at %i',
    (id, threshold) => {
      expect(cellState(id, threshold)).toBe('met');
    },
  );

  it.each(Object.entries(bingoThresholds) as [BingoId, number][])(
    'marks %s unmet immediately below %i when data is complete',
    (id, threshold) => {
      expect(cellState(id, threshold - 1)).toBe('unmet');
    },
  );
});

describe('Twitter Bingo availability semantics', () => {
  it('keeps an observed zero distinct from unavailable data', () => {
    expect(cellState('three_posts', 0)).toBe('unmet');

    const inputs = completeInputs();
    inputs.activity.metrics = null;

    const cell = makeBingo(
      inputs.activity,
      inputs.engagement,
      inputs.text,
      inputs.profile,
    ).cells.find(({ id }) => id === 'three_posts');

    expect(cell?.value).toBeNull();
    expect(cell?.state).toBe('unavailable');
  });

  it('does not treat incomplete activity, type, text or counter coverage as zero', () => {
    const activityInputs = completeInputs();
    activityInputs.activity.unplacedDates = 1;
    activityInputs.activity.metrics!.total = 0;

    const typeInputs = completeInputs();
    typeInputs.activity.metrics!.byKind.unknown.count = 1;
    typeInputs.engagement.coverage.replyReferences = 0;

    const textInputs = completeInputs();
    textInputs.text.coverage.eligible = 2;
    textInputs.text.coverage.measured = 1;
    textInputs.text.totals!.questions = 0;

    const counterInputs = completeInputs();
    counterInputs.engagement.coverage.eligible = 2;
    counterInputs.engagement.coverage.withLikes = 1;
    counterInputs.engagement.topLiked = {
      id: '1',
      kind: 'original',
      timestamp: Date.parse('2026-01-01T09:00:00Z'),
      score: 0,
    };

    const state = (inputs: Inputs, id: BingoId) =>
      makeBingo(
        inputs.activity,
        inputs.engagement,
        inputs.text,
        inputs.profile,
      ).cells.find((cell) => cell.id === id)?.state;

    expect(state(activityInputs, 'three_posts')).toBe('unavailable');
    expect(state(typeInputs, 'reply_post')).toBe('unavailable');
    expect(state(textInputs, 'question_post')).toBe('unavailable');
    expect(state(counterInputs, 'five_likes')).toBe('unavailable');
  });
});
