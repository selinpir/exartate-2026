import type {
  ArchiveData,
  RawTweet,
} from '../../../src/features/archive/types';
export const jan1 = 'Thu Jan 01 00:00:00 +0000 2026';
export function sampleTweet(fields: Partial<RawTweet> = {}): RawTweet {
  return {
    id_str: '18446744073709551615',
    full_text: 'İğde, çığ ve 🧿',
    created_at: jan1,
    retweeted: false,
    ...fields,
  };
}
export function projected(tweets: RawTweet[] = [sampleTweet()]): ArchiveData {
  return {
    tweets,
    likes: [],
    uniqueAccounts: {},
    capabilities: {
      sources: {
        tweets: 'present',
        like: 'missing',
        follower: 'missing',
        following: 'missing',
        block: 'missing',
        mute: 'missing',
      },
      counters: {
        favorite_count: 'missing',
        retweet_count: 'missing',
        reply_count: 'unsupported',
        quote_count: 'unsupported',
        impression_count: 'unsupported',
      },
    },
  };
}
