import { localCalendar } from '../normalization/analysisPeriod';
import type {
  NormalizedArchive,
  NormalizedTweet,
  TweetKind,
} from '../normalization/types';
import type { Availability } from '../../features/archive/types';

// Most counts fit in a number. Preserve large aggregate integers across JSON and workers.
export type ExactCount = number | string;
function exact(value: bigint): ExactCount {
  return value <= BigInt(Number.MAX_SAFE_INTEGER)
    ? Number(value)
    : value.toString();
}
interface Candidate {
  id: string;
  kind: TweetKind;
  timestamp: number;
  score: bigint;
}
function better(
  current: Candidate | null,
  post: NormalizedTweet,
  timestamp: number,
  score: bigint,
): Candidate {
  if (
    current &&
    (current.score > score ||
      (current.score === score &&
        (current.timestamp < timestamp ||
          (current.timestamp === timestamp && current.id <= post.id))))
  )
    return current;
  return { id: post.id, kind: post.kind, timestamp, score };
}
function winner(candidate: Candidate | null) {
  return candidate && { ...candidate, score: exact(candidate.score) };
}

export function analyzeEngagement(
  archive: NormalizedArchive,
  checkpoint?: () => void,
) {
  const { period, report, capabilities, snapshot } = archive;
  const source = capabilities.sources.tweets;
  const usable = source === 'present' || source === 'partial';
  const calendar = localCalendar(period.timezone);
  const coverage = {
    source,
    unplacedDates: report.missingDate + report.invalidDate,
    invalidIds: report.warnings.INVALID_TWEET_ID ?? 0,
    eligible: 0,
    excludedRetweets: 0,
    unknownKind: 0,
    withLikes: 0,
    withRetweets: 0,
    withBoth: 0,
    replyReferences: 0,
    identifiedReplies: 0,
  };
  let likes = 0n,
    retweets = 0n,
    engagement = 0n;
  let liked: Candidate | null = null,
    retweeted: Candidate | null = null,
    engaged: Candidate | null = null,
    viral: Candidate | null = null;
  const months = Array.from({ length: 12 }, () => ({
    eligible: 0,
    measured: 0,
    score: 0n,
  }));
  const targets = new Map<string, number>();
  checkpoint?.();
  if (usable)
    for (const [index, post] of archive.tweets.entries()) {
      if (index % 256 === 0) checkpoint?.();
      const { timestamp, kind, inReplyToTweetId, inReplyToUserId } = post;
      if (timestamp === null || !Number.isSafeInteger(timestamp)) {
        coverage.unplacedDates++;
        continue;
      }
      if (timestamp < period.startInclusive || timestamp >= period.endExclusive)
        continue;
      if (kind === 'retweet') {
        coverage.excludedRetweets++;
        continue;
      }
      coverage.eligible++;
      if (kind === 'unknown') coverage.unknownKind++;
      // A quote may also be a reply. Count its validated relationship independently.
      if (inReplyToTweetId || inReplyToUserId || kind === 'reply')
        coverage.replyReferences++;
      if (inReplyToUserId) {
        coverage.identifiedReplies++;
        targets.set(inReplyToUserId, (targets.get(inReplyToUserId) ?? 0) + 1);
      }
      const month = months[calendar.partsAt(timestamp).month - 1];
      month.eligible++;
      const { likeCount, retweetCount } = post.metrics;
      if (likeCount !== null) {
        coverage.withLikes++;
        likes += BigInt(likeCount);
        liked = better(liked, post, timestamp, BigInt(likeCount));
      }
      if (retweetCount !== null) {
        coverage.withRetweets++;
        retweets += BigInt(retweetCount);
        retweeted = better(retweeted, post, timestamp, BigInt(retweetCount));
      }
      if (likeCount === null || retweetCount === null) continue;
      const score = BigInt(likeCount) + BigInt(retweetCount);
      coverage.withBoth++;
      engagement += score;
      month.measured++;
      month.score += score;
      engaged = better(engaged, post, timestamp, score);
      if (retweetCount > 0)
        viral = better(viral, post, timestamp, score + BigInt(retweetCount));
    }
  let bestIndex: number | null = null;
  for (const [i, month] of months.entries()) {
    if (
      month.measured &&
      (bestIndex === null || month.score > months[bestIndex].score)
    )
      bestIndex = i;
  }
  const bestMonth =
    bestIndex === null
      ? null
      : {
          month: bestIndex + 1,
          score: exact(months[bestIndex].score),
          measured: months[bestIndex].measured,
          eligible: months[bestIndex].eligible,
        };
  let mostRepliedTo: { id: string; count: number } | null = null;
  for (const [id, count] of targets) {
    if (
      !mostRepliedTo ||
      count > mostRepliedTo.count ||
      (count === mostRepliedTo.count && id < mostRepliedTo.id)
    )
      mostRepliedTo = { id, count };
  }
  const empty =
    source === 'present' &&
    !coverage.eligible &&
    !coverage.unplacedDates &&
    !coverage.invalidIds;
  const unsupported = {
    mostRepliedPost: 'replyCountUnavailable',
    highestReplyLikeRatio: 'replyCountUnavailable',
    mostMentionedAccount: 'mentionEntitiesUnavailable',
    mostLikedAccount: 'likeAuthorAndDateUnavailable',
    engagementRate: 'impressionsUnavailable',
  } as const;
  checkpoint?.();
  return {
    period,
    coverage,
    scope: 'observedPostSnapshots' as const,
    topLiked: winner(liked),
    topRetweeted: winner(retweeted),
    topEngagement: winner(engaged),
    viral: winner(viral),
    bestMonth,
    totalLikes: coverage.withLikes || empty ? exact(likes) : null,
    totalRetweets: coverage.withRetweets || empty ? exact(retweets) : null,
    totalEngagement: coverage.withBoth || empty ? exact(engagement) : null,
    averageEngagement: coverage.withBoth
      ? Number(engagement) / coverage.withBoth
      : null,
    mostRepliedTo,
    verifiedDistinctReplyTargets: coverage.identifiedReplies
      ? targets.size
      : null,
    // The galaxy needs only edge weights. Ordinal target labels reveal no IDs.
    replyEdgeWeights: [...targets.values()].sort((a, b) => b - a).slice(0, 12),
    unsupported,
    snapshot: {
      asOf: snapshot.asOf,
      counts: snapshot.counts,
      sources: {
        follower: capabilities.sources.follower,
        following: capabilities.sources.following,
        block: capabilities.sources.block,
        mute: capabilities.sources.mute,
      } satisfies Record<keyof typeof snapshot.counts, Availability>,
    },
  };
}
export type EngagementReport = ReturnType<typeof analyzeEngagement>;
