import { it, expect } from 'vitest';
import { analyzeEngagement } from '../../../src/core/analytics/engagement';
import { normalizeArchive } from '../../../src/core/normalization/normalizeArchive';
import { projected, sampleTweet } from '../../fixtures/synthetic/normalization';
import type { RawTweet } from '../../../src/features/archive/types';

function dataset(rows: Partial<RawTweet>[], timezone = 'UTC') {
  const raw = projected(
    rows.map((r, i) => sampleTweet({ id_str: String(i + 1), ...r })),
  );
  const result = normalizeArchive(raw, { timezone });
  if (!result.ok) throw Error(result.code);
  return result.data;
}
it('compares measured snapshots with separate coverage and a complete-pair denominator', () => {
  const a = dataset([
    { favorite_count: 11, retweet_count: 0 },
    { favorite_count: 1, retweet_count: 9 },
    { favorite_count: 20 },
    { retweet_count: 10 },
    {},
  ]);
  const r = analyzeEngagement(a);
  expect(r).toMatchObject({
    totalLikes: 32,
    totalRetweets: 19,
    totalEngagement: 21,
    averageEngagement: 10.5,
    coverage: {
      withLikes: 3,
      withRetweets: 3,
      withBoth: 2,
      eligible: 5,
      unknownKind: 5,
    },
    topLiked: { id: '3', score: 20 },
    topRetweeted: { id: '4', score: 10 },
    topEngagement: { id: '1', score: 11 },
    viral: { id: '2', score: 19 },
    bestMonth: { month: 1, measured: 2, eligible: 5, score: 21 },
  });
});
it('preserves true zero and returns no viral candidate without a repost', () => {
  const r = analyzeEngagement(
    dataset([{ favorite_count: 0, retweet_count: 0 }]),
  );
  expect(r).toMatchObject({
    totalLikes: 0,
    totalRetweets: 0,
    totalEngagement: 0,
    averageEngagement: 0,
    viral: null,
    topEngagement: { score: 0 },
  });
});
it('never substitutes unknown counters, impressions, authors or entities', () => {
  const r = analyzeEngagement(
    dataset([{ full_text: '@synthetic #test' }, { retweet_count: 7 }]),
  );
  expect(r).toMatchObject({
    totalLikes: null,
    totalRetweets: 7,
    totalEngagement: null,
    averageEngagement: null,
    viral: null,
    topLiked: null,
    bestMonth: null,
    verifiedDistinctReplyTargets: null,
    unsupported: {
      mostRepliedPost: 'replyCountUnavailable',
      highestReplyLikeRatio: 'replyCountUnavailable',
      mostLikedAccount: 'likeAuthorAndDateUnavailable',
      mostMentionedAccount: 'mentionEntitiesUnavailable',
      engagementRate: 'impressionsUnavailable',
    },
  });
});
it.each(['invalid', 'missing', 'unsupported', 'partial'] as const)(
  'distinguishes no usable posts with %s source from a measured empty set',
  (source) => {
    const a = dataset([]);
    expect(analyzeEngagement(a)).toMatchObject({
      totalLikes: 0,
      averageEngagement: null,
      viral: null,
    });
    a.capabilities.sources.tweets = source;
    expect(analyzeEngagement(a)).toMatchObject({
      totalLikes: null,
      totalRetweets: null,
      topEngagement: null,
    });
  },
);
it('keeps partial samples, unplaced dates and empty months visible', () => {
  const a = dataset([
    { favorite_count: 5 },
    { favorite_count: 0, retweet_count: 0 },
    { created_at: 'bad' },
  ]);
  a.capabilities.sources.tweets = 'partial';
  expect(analyzeEngagement(a)).toMatchObject({
    coverage: { source: 'partial', unplacedDates: 1, eligible: 2, withBoth: 1 },
    totalLikes: 5,
    averageEngagement: 0,
    bestMonth: { month: 1, eligible: 2, measured: 1, score: 0 },
  });
});
it('uses only verified reply target IDs across kinds and reports missing targets', () => {
  const a = dataset([
    { in_reply_to_user_id_str: '10', quoted_status_id_str: '99' },
    { in_reply_to_user_id_str: '20' },
    { in_reply_to_status_id_str: '55' },
    { in_reply_to_user_id_str: '20' },
    {},
  ]);
  a.tweets[4].kind = 'retweet';
  a.tweets[4].metrics.likeCount = 800;
  const r = analyzeEngagement(a);
  expect(r).toMatchObject({
    coverage: {
      replyReferences: 4,
      identifiedReplies: 3,
      excludedRetweets: 1,
      eligible: 4,
    },
    totalLikes: null,
    verifiedDistinctReplyTargets: 2,
    mostRepliedTo: { id: '20', count: 2 },
  });
});
it('ties use time then exact string ID, earliest local month and smallest account ID', () => {
  const a = dataset([
    {
      id_str: '3',
      in_reply_to_user_id_str: '91',
      created_at: 'Sun Feb 01 12:00:00 +0000 2026',
    },
    { id_str: '2', in_reply_to_user_id_str: '81' },
    { id_str: '1', in_reply_to_user_id_str: '71' },
    {
      id_str: '4',
      in_reply_to_user_id_str: '61',
      created_at: 'Sun Feb 01 12:00:00 +0000 2026',
    },
  ]);
  for (const t of a.tweets) {
    t.metrics.likeCount = 1;
    t.metrics.retweetCount = 1;
  }
  const r = analyzeEngagement(a);
  expect(r).toMatchObject({
    viral: { id: '1' },
    topLiked: { id: '1' },
    topRetweeted: { id: '1' },
    topEngagement: { id: '1' },
    bestMonth: { month: 1 },
    mostRepliedTo: { id: '61' },
  });
  a.tweets.reverse();
  expect(analyzeEngagement(a)).toEqual(r);
});
it('assigns best month using the analysis timezone', () => {
  const r = analyzeEngagement(
    dataset(
      [
        {
          created_at: 'Sat Jan 31 23:00:00 +0000 2026',
          favorite_count: 5,
          retweet_count: 1,
        },
      ],
      'Europe/Istanbul',
    ),
  );
  expect(r.bestMonth?.month).toBe(2);
});
it('keeps exact aggregates and chooses the true winner above Number.MAX_SAFE_INTEGER', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const r = analyzeEngagement(
    dataset([
      { favorite_count: max, retweet_count: 1 },
      { favorite_count: max, retweet_count: 2 },
    ]),
  );
  expect(r.totalLikes).toBe(String(BigInt(max) * 2n));
  expect(r.topEngagement).toMatchObject({
    id: '2',
    score: String(BigInt(max) + 2n),
  });
});
it('keeps dated-period metrics separate from account snapshots and never copies text or account lists', () => {
  const a = dataset([{ full_text: 'private-synthetic-marker' }]);
  a.snapshot.counts = { follower: 3, following: null, block: 2, mute: 0 };
  Object.assign(a.capabilities.sources, {
    follower: 'present',
    following: 'partial',
    block: 'present',
    mute: 'present',
  });
  a.undatedLikes.push({ tweetId: '88', likedAt: null, authorId: null });
  const r = analyzeEngagement(a);
  expect(r.snapshot).toEqual({
    asOf: null,
    counts: { follower: 3, following: null, block: 2, mute: 0 },
    sources: {
      follower: 'present',
      following: 'partial',
      block: 'present',
      mute: 'present',
    },
  });
  expect(JSON.stringify(r)).not.toContain('private-synthetic-marker');
  expect(r.mostRepliedTo).toBeNull();
});
