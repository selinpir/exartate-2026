import type { Category, Source } from '../../core/security/fileAllowlist';
import {
  counterFields,
  type ArchiveData,
  type Availability,
  type RawTweet,
  type SocialCategory,
} from './types';

import {
  isRecord as object,
  isTwitterId as id,
  isCounter as counter,
} from '../../core/schemas/archiveFields';
function tally() {
  return { valid: 0, invalid: 0 };
}
type Tally = ReturnType<typeof tally>;
function availability(t: Tally, total: number): Availability {
  if (t.valid) return t.valid === total ? 'present' : 'partial';
  return t.invalid ? 'invalid' : 'missing';
}
const wrapper = {
  tweets: 'tweet',
  like: 'like',
  follower: 'follower',
  following: 'following',
  block: 'blocking',
  mute: 'muting',
} as const;

export class ArchiveProjection {
  private tweets: RawTweet[] = [];
  private likes: { tweetId: string }[] = [];
  private accounts = {
    follower: new Set<string>(),
    following: new Set<string>(),
    block: new Set<string>(),
    mute: new Set<string>(),
  };
  private sources = new Map<Category, Tally>();
  private parts = new Set<number>();
  private counters = { favorite_count: tally(), retweet_count: tally() };

  open({ category, part }: Source) {
    const stats = this.sources.get(category) ?? tally();
    this.sources.set(category, stats);
    if (category === 'tweets') this.parts.add(part);
    return (row: unknown) => {
      const item = object(row) ? row[wrapper[category]] : null;
      if (object(item) && this.select(category, item)) stats.valid++;
      else stats.invalid++;
    };
  }
  private select(category: Category, item: Record<string, unknown>) {
    if (category === 'like') {
      if (!id(item.tweetId)) return false;
      this.likes.push({ tweetId: item.tweetId });
    } else if (category !== 'tweets') {
      if (!id(item.accountId)) return false;
      this.accounts[category].add(item.accountId);
    } else {
      if (!id(item.id_str)) return false;
      const tweet: RawTweet = { id_str: item.id_str };
      for (const key of ['full_text', 'created_at'] as const)
        if (typeof item[key] === 'string') tweet[key] = item[key];
      for (const key of [
        'in_reply_to_status_id_str',
        'in_reply_to_user_id_str',
        'quoted_status_id_str',
      ] as const)
        if (id(item[key])) tweet[key] = item[key];
      if (typeof item.retweeted === 'boolean') tweet.retweeted = item.retweeted;
      for (const key of counterFields) {
        const value = item[key];
        if (counter(value)) {
          tweet[key] = value;
          this.counters[key].valid++;
        } else if (value != null) this.counters[key].invalid++;
      }
      this.tweets.push(tweet);
    }
    return true;
  }
  finish(): ArchiveData {
    const sources: ArchiveData['capabilities']['sources'] = {
      tweets: 'missing',
      like: 'missing',
      follower: 'missing',
      following: 'missing',
      block: 'missing',
      mute: 'missing',
    };
    for (const [key, t] of this.sources)
      sources[key] = t.invalid
        ? availability(t, t.valid + t.invalid)
        : 'present';
    const gap = Array.from(this.parts).some((part) => part >= this.parts.size);
    if (gap && sources.tweets === 'present') sources.tweets = 'partial';
    const counters: ArchiveData['capabilities']['counters'] = {
      favorite_count: 'missing',
      retweet_count: 'missing',
      reply_count: 'unsupported',
      quote_count: 'unsupported',
      impression_count: 'unsupported',
    };
    const tweets = this.sources.get('tweets');
    for (const key of counterFields) {
      const state = availability(
        this.counters[key],
        tweets ? tweets.valid + tweets.invalid : 0,
      );
      counters[key] = gap && state === 'present' ? 'partial' : state;
    }
    const uniqueAccounts: Partial<Record<SocialCategory, number>> = {};
    for (const key of ['follower', 'following', 'block', 'mute'] as const) {
      if (sources[key] === 'present')
        uniqueAccounts[key] = this.accounts[key].size;
    }
    return {
      tweets: this.tweets,
      likes: this.likes,
      uniqueAccounts,
      capabilities: { sources, counters },
    };
  }
}
