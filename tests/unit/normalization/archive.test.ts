import { it, expect, vi, afterEach } from 'vitest';
import { normalizeArchive } from '../../../src/core/normalization/normalizeArchive';
import { warningCodes } from '../../../src/core/normalization/types';
import en from '../../../src/i18n/locales/en.json';
import tr from '../../../src/i18n/locales/tr.json';
import {
  projected,
  sampleTweet,
  jan1,
} from '../../fixtures/synthetic/normalization';
import type { RawTweet } from '../../../src/features/archive/types';
function dataset(input = projected(), timezone = 'UTC') {
  const result = normalizeArchive(input, { timezone });
  if (!result.ok) throw Error(result.code);
  return result.data;
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it('preserves large string IDs, Unicode, whitespace, and literal markup', () => {
  const text = '  İĞ şü 🧿 e\u0301 <b>örnek</b>  ';
  const data = dataset(
    projected([
      sampleTweet({ full_text: text, retweet_count: 0, favorite_count: '128' }),
    ]),
  );
  expect(data.tweets[0]).toMatchObject({
    id: '18446744073709551615',
    timestamp: Date.UTC(2026, 0, 1),
    text,
    metrics: {
      likeCount: 128,
      retweetCount: 0,
      replyCount: null,
      quoteCount: null,
      impressionCount: null,
    },
  });
});
it.each<[Partial<RawTweet>, string, string]>([
  [{}, 'original', 'estimated'],
  [{ in_reply_to_status_id_str: '8' }, 'reply', 'confirmed'],
  [{ in_reply_to_user_id_str: '9' }, 'reply', 'confirmed'],
  [{ quoted_status_id_str: '7' }, 'quote', 'confirmed'],
  [{ full_text: 'RT @example: sentetik' }, 'retweet', 'estimated'],
  [{ retweeted: true }, 'unknown', 'unknown'],
  [{ retweeted: undefined }, 'unknown', 'unknown'],
  [{ full_text: '' }, 'unknown', 'unknown'],
  [{ quoted_status_id_str: '18446744073709551615' }, 'unknown', 'unknown'],
  [{ in_reply_to_user_id_str: 'bad' }, 'unknown', 'unknown'],
  [
    { quoted_status_id_str: '7', in_reply_to_status_id_str: '8' },
    'quote',
    'confirmed',
  ],
])('classifies only available evidence %#', (fields, kind, confidence) => {
  const item = dataset(projected([sampleTweet(fields)])).tweets[0];
  expect(item.kind).toBe(confidence === 'estimated' ? 'unknown' : kind);
  expect(item.estimatedKind).toBe(confidence === 'estimated' ? kind : null);
  expect(item.classificationConfidence).toBe(confidence);
  if (fields.quoted_status_id_str === '7' && fields.in_reply_to_status_id_str)
    expect(item.inReplyToTweetId).toBe('8');
});
it.for([[], [{ id_str: '1' }, { id_str: '1' }, { screen_name: 'X' }]])(
  'keeps unavailable structured mentions out of the model %#',
  (entries) => {
    const row = {
      ...sampleTweet(),
      entities: { user_mentions: entries },
      full_text: '@SYNTHETIC @synthetic',
    };
    expect(dataset(projected([row])).tweets[0].mentions).toBeNull();
  },
);
it.for([[], [{ text: 'İğde' }, { text: 'İĞDE' }, { text: '🌷' }]])(
  'keeps unavailable structured hashtags out of the model %#',
  (entries) => {
    const row = {
      ...sampleTweet(),
      entities: { hashtags: entries },
      full_text: '#İğde #İĞDE',
    };
    expect(dataset(projected([row])).tweets[0].hashtags).toBeNull();
  },
);
it.each<[Partial<RawTweet>, number]>([
  [{}, 0],
  [{ full_text: 'different' }, 1],
  [{ favorite_count: 0 }, 1],
  [{ created_at: 'Fri Jan 02 00:00:00 +0000 2026' }, 1],
  [{ full_text: undefined }, 1],
])('selects one whole record for repeated IDs %#', (changed, conflicting) => {
  const data = dataset(projected([sampleTweet(), sampleTweet(changed)]));
  expect(data.tweets).toEqual(dataset().tweets);
  expect(data.report).toMatchObject({
    received: 2,
    normalized: 1,
    duplicates: 1,
    conflicting,
  });
});
it('prefers the first dated row when the earlier duplicate has no usable date', () => {
  const data = dataset(
    projected([
      sampleTweet({ created_at: 'bad', favorite_count: 99 }),
      sampleTweet({ full_text: 'second' }),
    ]),
  );
  expect(data.tweets[0]).toMatchObject({
    text: 'second',
    metrics: { likeCount: null },
  });
  expect(data.report.conflicting).toBe(1);
});
it('filters after dedup and does not use the period to resolve a conflicting date', () => {
  const data = dataset(
    projected([
      sampleTweet({ created_at: 'Wed Dec 31 23:00:00 +0000 2025' }),
      sampleTweet(),
    ]),
  );
  expect(data.tweets).toEqual([]);
  expect(data.report.outsidePeriod).toBe(1);
});
it('includes the start and excludes the end in Istanbul even across UTC years', () => {
  const dates = [
    'Wed Dec 31 20:59:59 +0000 2025',
    'Wed Dec 31 21:00:00 +0000 2025',
    'Tue Dec 01 20:59:59 +0000 2026',
    'Tue Dec 01 21:00:00 +0000 2026',
    'Fri Jan 01 10:00:00 +0000 2027',
  ];
  const d = dataset(
    projected(
      dates.map((created_at, i) =>
        sampleTweet({ id_str: String(i), created_at }),
      ),
    ),
    'Europe/Istanbul',
  );
  expect(d.tweets.map((t) => t.id)).toEqual(['1', '2']);
  expect(d.report.outsidePeriod).toBe(3);
  expect(d.period).toMatchObject({
    coverageStatus: 'unknown',
    cutoffExclusive: null,
    calendarStatus: 'unknown',
  });
});
it('keeps undated likes and account snapshots outside the period even for matching tweet IDs', () => {
  const input = projected();
  input.likes = [
    { tweetId: sampleTweet().id_str },
    { tweetId: sampleTweet().id_str },
  ];
  Object.assign(input.capabilities.sources, {
    block: 'present',
    following: 'partial',
    mute: 'present',
    like: 'present',
  });
  input.uniqueAccounts = { block: 48, following: 120, mute: 0 };
  const d = dataset(input);
  expect(d.undatedLikes).toEqual([
    { tweetId: sampleTweet().id_str, authorId: null, likedAt: null },
  ]);
  expect(d.snapshot).toEqual({
    asOf: null,
    counts: { follower: null, block: 48, following: null, mute: 0 },
  });
  expect(d.report.warnings).toMatchObject({
    DUPLICATE_LIKE: 1,
    MISSING_LIKE_DATE: 1,
    MISSING_LIKE_AUTHOR: 1,
  });
});
it('reports invalid IDs, missing/invalid dates and period-specific metric coverage without private data', () => {
  const input = projected([
    sampleTweet({ favorite_count: 0 }),
    sampleTweet({ id_str: '2', favorite_count: 'bad' }),
    sampleTweet({ id_str: '3', created_at: undefined }),
    sampleTweet({ id_str: '4', created_at: 'private-marker' }),
    sampleTweet({ id_str: 'invalid' }),
  ]);
  input.capabilities.counters.favorite_count = 'partial';
  const d = dataset(input);
  expect(d.tweets).toHaveLength(2);
  expect(d.report).toMatchObject({
    received: 5,
    normalized: 4,
    invalid: 1,
    missingDate: 1,
    invalidDate: 1,
    periodCounters: {
      likeCount: { valid: 1, invalid: 1 },
      retweetCount: { missing: 2 },
    },
  });
  expect(d.capabilities.counters.favorite_count).toBe('partial');
  for (const sensitive of [
    'private-marker',
    sampleTweet().id_str,
    sampleTweet().full_text!,
  ])
    expect(JSON.stringify(d.report)).not.toContain(sensitive);
});
it('rejects numeric IDs and ignores extra fields throughout the result', () => {
  const input = projected();
  Object.assign(input.tweets[0], {
    extra: 'private-marker',
    retweeted_status: { id_str: 'private-marker' },
  });
  input.likes.push({ tweetId: 'bad' });
  Object.assign(input.capabilities.sources, { extra: 'private-marker' });
  const first = dataset(input);
  expect(JSON.stringify(first)).not.toContain('private-marker');
  Object.assign(input.tweets[0], { id_str: Number.MAX_SAFE_INTEGER + 1 });
  expect(dataset(input).report).toMatchObject({ invalid: 2, normalized: 0 });
});
it('returns safe errors for invalid period, invalid source contract and abort', () => {
  const input = projected();
  const controller = new AbortController();
  controller.abort();
  expect(normalizeArchive(input, {}, { signal: controller.signal })).toEqual({
    ok: false,
    code: 'PROCESSING_CANCELLED',
  });
  expect(normalizeArchive(input, { timezone: 'private-marker' })).toEqual({
    ok: false,
    code: 'INVALID_TIMEZONE',
  });
  expect(normalizeArchive(input, { year: NaN })).toEqual({
    ok: false,
    code: 'INVALID_ANALYSIS_YEAR',
  });
  Object.assign(input.capabilities, { sources: {} });
  expect(normalizeArchive(input)).toEqual({
    ok: false,
    code: 'INVALID_NORMALIZATION_INPUT',
  });
});
it('produces identical results without changing the source or reading persistence/network APIs', () => {
  const fail = vi.fn(() => {
    throw Error('unexpected access');
  });
  for (const name of [
    'fetch',
    'XMLHttpRequest',
    'WebSocket',
    'indexedDB',
    'caches',
    'localStorage',
    'sessionStorage',
  ])
    vi.stubGlobal(name, new Proxy(fail, { get: fail }));
  const cookie = vi.spyOn(document, 'cookie', 'set');
  const input = projected([sampleTweet({ created_at: jan1 })]),
    before = structuredClone(input);
  expect(dataset(input)).toEqual(dataset(input));
  expect(input).toEqual(before);
  expect(fail).not.toHaveBeenCalled();
  expect(cookie).not.toHaveBeenCalled();
});
it('localizes all normalization warnings', () => {
  expect(Object.keys(tr.normalization.warnings).sort()).toEqual(
    [...warningCodes].sort(),
  );
  for (const code of warningCodes)
    expect(en.normalization.warnings[code]).not.toBe(
      tr.normalization.warnings[code],
    );
});
