import { ArchiveError, fail } from '../../features/archive/archiveErrors';
import type {
  ArchiveCapabilities,
  ArchiveData,
  Availability,
  SocialCategory,
} from '../../features/archive/types';
import { archiveLimits } from '../security/archiveLimits';
import { isRecord, isTwitterId } from '../schemas/archiveFields';
import { analysisPeriod } from './analysisPeriod';
import { normalizeTweet } from './normalizeTweet';
import type {
  DataQualityReport,
  FieldTally,
  NormalizedArchive,
  NormalizedLike,
  NormalizedTweet,
  NormalizationOutcome,
  PeriodOptions,
  WarningCode,
} from './types';

function fieldTally(): FieldTally {
  return { valid: 0, missing: 0, null: 0, empty: 0, invalid: 0 };
}
function status(value: unknown): Availability {
  switch (value) {
    case 'present':
    case 'missing':
    case 'partial':
    case 'invalid':
    case 'unsupported':
      return value;
    default:
      return fail('INVALID_NORMALIZATION_INPUT');
  }
}
// Pick known keys so diagnostics can never carry archive text via extra properties.
function copyCapabilities(input: unknown): ArchiveCapabilities {
  if (!isRecord(input) || !isRecord(input.sources) || !isRecord(input.counters))
    fail('INVALID_NORMALIZATION_INPUT');
  const { sources: s, counters: c } = input;
  return {
    sources: {
      tweets: status(s.tweets),
      like: status(s.like),
      block: status(s.block),
      mute: status(s.mute),
      follower: status(s.follower),
      following: status(s.following),
    },
    counters: {
      favorite_count: status(c.favorite_count),
      retweet_count: status(c.retweet_count),
      reply_count: status(c.reply_count),
      quote_count: status(c.quote_count),
      impression_count: status(c.impression_count),
    },
  };
}

type Selected = ReturnType<typeof normalizeTweet>;
function differs(a: NormalizedTweet, b: NormalizedTweet) {
  return (
    a.text !== b.text ||
    a.timestamp !== b.timestamp ||
    a.kind !== b.kind ||
    a.estimatedKind !== b.estimatedKind ||
    a.inReplyToTweetId !== b.inReplyToTweetId ||
    a.inReplyToUserId !== b.inReplyToUserId ||
    a.quotedTweetId !== b.quotedTweetId ||
    a.metrics.likeCount !== b.metrics.likeCount ||
    a.metrics.retweetCount !== b.metrics.retweetCount
  );
}
export function normalizeArchive(
  input: ArchiveData,
  options: PeriodOptions = {},
  control: { signal?: AbortSignal; deadline?: number } = {},
): NormalizationOutcome {
  const deadline = Math.min(
    control.deadline ?? Infinity,
    performance.now() + archiveLimits.timeMs,
  );
  function check() {
    if (control.signal?.aborted) fail('PROCESSING_CANCELLED');
    if (performance.now() >= deadline) fail('PROCESSING_TIMEOUT');
  }
  try {
    check();
    const period = analysisPeriod(options);
    if (
      !input ||
      !Array.isArray(input.tweets) ||
      !Array.isArray(input.likes) ||
      !isRecord(input.uniqueAccounts)
    )
      fail('INVALID_NORMALIZATION_INPUT');
    const received = input.tweets.length + input.likes.length;
    if (received > archiveLimits.records) fail('RECORD_LIMIT_EXCEEDED');
    const capabilities = copyCapabilities(input.capabilities);
    const report: DataQualityReport = {
      received,
      normalized: 0,
      invalid: 0,
      duplicates: 0,
      conflicting: 0,
      missingDate: 0,
      invalidDate: 0,
      unknownKind: 0,
      outsidePeriod: 0,
      periodCounters: { likeCount: fieldTally(), retweetCount: fieldTally() },
      warnings: { UNKNOWN_ARCHIVE_COVERAGE: 1 },
    };
    function warn(code: WarningCode, n = 1) {
      report.warnings[code] = (report.warnings[code] ?? 0) + n;
    }

    // Keep references to input rows until a winner is known. Materialize
    // only period rows in the returned dataset. Never merge fields across rows.
    const winners = new Map<string, Record<string, unknown>>();
    for (const row of input.tweets) {
      check();
      if (!isRecord(row) || !isTwitterId(row.id_str)) {
        report.invalid++;
        warn('INVALID_TWEET_ID');
        continue;
      }
      const id = row.id_str,
        prior = winners.get(id);
      if (!prior) {
        winners.set(id, row);
        continue;
      }
      report.duplicates++;
      warn('DUPLICATE_TWEET');
      const a = normalizeTweet(prior, id),
        b = normalizeTweet(row, id);
      if (differs(a.tweet, b.tweet) || prior.retweeted !== row.retweeted) {
        report.conflicting++;
        warn('CONFLICTING_TWEET_RECORD');
      }
      if (a.tweet.timestamp === null && b.tweet.timestamp !== null)
        winners.set(id, row);
    }
    const tweets: NormalizedTweet[] = [];
    for (const [id, raw] of winners) {
      check();
      const {
        tweet,
        dateState,
        likeState,
        retweetState,
        invalidRelation,
      }: Selected = normalizeTweet(raw, id);
      if (invalidRelation) warn('INVALID_RELATION');
      for (const state of [likeState, retweetState])
        if (state === 'invalid' || state === 'empty')
          warn('INVALID_COUNTER_VALUE');
      if (tweet.kind === 'unknown') {
        report.unknownKind++;
        warn('UNKNOWN_TWEET_KIND');
      }
      if (tweet.timestamp === null) {
        if (dateState === 'invalid') {
          report.invalidDate++;
          warn('INVALID_TWEET_DATE');
        } else {
          report.missingDate++;
          warn('MISSING_TWEET_DATE');
        }
      } else if (
        tweet.timestamp < period.startInclusive ||
        tweet.timestamp >= period.endExclusive
      )
        report.outsidePeriod++;
      else {
        tweets.push(tweet);
        report.periodCounters.likeCount[likeState]++;
        report.periodCounters.retweetCount[retweetState]++;
      }
    }
    if (!tweets.length) warn('NO_VALID_TWEETS_FOR_PERIOD');
    report.normalized = winners.size;
    winners.clear();

    const likes = new Set<string>();
    for (const row of input.likes) {
      check();
      if (!isRecord(row) || !isTwitterId(row.tweetId)) {
        report.invalid++;
        warn('INVALID_LIKE_ID');
        continue;
      }
      if (likes.has(row.tweetId)) {
        report.duplicates++;
        warn('DUPLICATE_LIKE');
      }
      likes.add(row.tweetId);
    }
    const undatedLikes: NormalizedLike[] = Array.from(likes, (tweetId) => ({
      tweetId,
      likedAt: null,
      authorId: null,
    }));
    report.normalized += likes.size;
    if (likes.size) {
      warn('MISSING_LIKE_DATE', likes.size);
      warn('MISSING_LIKE_AUTHOR', likes.size);
    }
    const counts: Record<SocialCategory, number | null> = {
      follower: null,
      following: null,
      block: null,
      mute: null,
    };
    for (const key of ['follower', 'following', 'block', 'mute'] as const) {
      if (capabilities.sources[key] !== 'present') continue;
      const n = input.uniqueAccounts[key];
      if (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0)
        counts[key] = n;
      else warn('INVALID_SNAPSHOT_COUNT');
    }
    const data: NormalizedArchive = {
      period,
      tweets,
      undatedLikes,
      snapshot: { asOf: null, counts },
      capabilities,
      report,
    };
    check();
    return { ok: true, data };
  } catch (error) {
    return {
      ok: false,
      code:
        error instanceof ArchiveError
          ? error.code
          : 'INVALID_NORMALIZATION_INPUT',
    };
  }
}
