import type {
  ArchiveCapabilities,
  SocialCategory,
} from '../../features/archive/types';
import type { ArchiveErrorCode } from '../../features/archive/archiveErrors';

export type TweetKind = 'original' | 'reply' | 'retweet' | 'quote' | 'unknown';
export interface NormalizedTweet {
  id: string;
  timestamp: number | null;
  text: string | null;
  kind: TweetKind;
  estimatedKind: Extract<TweetKind, 'original' | 'retweet'> | null;
  classificationConfidence: 'confirmed' | 'estimated' | 'unknown';
  inReplyToTweetId: string | null;
  inReplyToUserId: string | null;
  quotedTweetId: string | null;
  retweetedTweetId: null;
  mentions: null;
  hashtags: null;
  metrics: {
    likeCount: number | null;
    retweetCount: number | null;
    replyCount: null;
    quoteCount: null;
    impressionCount: null;
  };
}
export interface NormalizedLike {
  tweetId: string;
  likedAt: null;
  authorId: null;
}
export interface PeriodOptions {
  year?: number;
  timezone?: string;
  referenceTimestamp?: number;
}
export interface AnalysisPeriod {
  year: number;
  timezone: string;
  startInclusive: number;
  endExclusive: number;
  cutoffExclusive: null;
  coverageStatus: 'unknown';
  calendarStatus: 'upcoming' | 'inProgress' | 'ended' | 'unknown';
}
export const warningCodes = [
  'INVALID_TWEET_ID',
  'INVALID_LIKE_ID',
  'MISSING_TWEET_DATE',
  'INVALID_TWEET_DATE',
  'INVALID_COUNTER_VALUE',
  'INVALID_RELATION',
  'DUPLICATE_TWEET',
  'CONFLICTING_TWEET_RECORD',
  'DUPLICATE_LIKE',
  'UNKNOWN_TWEET_KIND',
  'MISSING_LIKE_DATE',
  'MISSING_LIKE_AUTHOR',
  'UNKNOWN_ARCHIVE_COVERAGE',
  'NO_VALID_TWEETS_FOR_PERIOD',
  'INVALID_SNAPSHOT_COUNT',
] as const;
export type WarningCode = (typeof warningCodes)[number];
export type FieldState = 'valid' | 'missing' | 'null' | 'empty' | 'invalid';
export type FieldTally = Record<FieldState, number>;
export interface DataQualityReport {
  received: number;
  normalized: number;
  invalid: number;
  duplicates: number;
  conflicting: number;
  missingDate: number;
  invalidDate: number;
  unknownKind: number;
  outsidePeriod: number;
  periodCounters: Record<'likeCount' | 'retweetCount', FieldTally>;
  warnings: Partial<Record<WarningCode, number>>;
}
export interface NormalizedArchive {
  period: AnalysisPeriod;
  tweets: NormalizedTweet[];
  undatedLikes: NormalizedLike[];
  snapshot: { asOf: null; counts: Record<SocialCategory, number | null> };
  capabilities: ArchiveCapabilities;
  report: DataQualityReport;
}
export type NormalizationOutcome =
  { ok: true; data: NormalizedArchive } | { ok: false; code: ArchiveErrorCode };
