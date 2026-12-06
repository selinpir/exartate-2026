import type { Category } from '../../core/security/fileAllowlist';
import type { ArchiveErrorCode } from './archiveErrors';

export type Availability =
  'present' | 'missing' | 'partial' | 'invalid' | 'unsupported';
export const counterFields = ['favorite_count', 'retweet_count'] as const;
export type Counter = (typeof counterFields)[number];
export type RawTweet = {
  id_str: string;
  full_text?: string;
  created_at?: string;
  in_reply_to_status_id_str?: string;
  in_reply_to_user_id_str?: string;
  quoted_status_id_str?: string;
  retweeted?: boolean;
} & Partial<Record<Counter, string | number>>;
export type SocialCategory = Exclude<Category, 'tweets' | 'like'>;
export interface ArchiveCapabilities {
  sources: Record<Category, Availability>;
  counters: Record<
    Counter | 'reply_count' | 'quote_count' | 'impression_count',
    Availability
  >;
}
export interface ArchiveData {
  tweets: RawTweet[];
  likes: { tweetId: string }[];
  uniqueAccounts: Partial<Record<SocialCategory, number>>;
  capabilities: ArchiveCapabilities;
}
export type ArchiveOutcome =
  { ok: true; data: ArchiveData } | { ok: false; code: ArchiveErrorCode };
export type Stage =
  | 'VALIDATING_FILE'
  | 'READING_ARCHIVE_METADATA'
  | 'CHECKING_SECURITY_LIMITS'
  | 'EXTRACTING_ALLOWED_FILES'
  | 'PARSING_RECORDS'
  | 'NORMALIZING_RECORDS'
  | 'ANALYZING_ACTIVITY'
  | 'ANALYZING_ENGAGEMENT'
  | 'ANALYZING_WRAPPED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'FAILED';
export interface Progress {
  stage: Stage;
  files: { completed: number; total: number } | null;
}
