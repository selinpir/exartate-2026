import { it, expect, vi, afterEach } from 'vitest';
import { readArchive } from '../../../src/features/archive/archiveReader';
import {
  assignment,
  basic,
  tweet,
  tweetPath,
  zip,
} from '../../fixtures/synthetic/archive';
import type { Progress } from '../../../src/features/archive/types';
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it.each([0, 6] as const)(
  'reads a ZIP at compression level %i and projects only allowed fields',
  async (level) => {
    const files = {
      [tweetPath]: basic,
      'data/tweets-part1.js': assignment(
        'tweets',
        [
          {
            tweet: {
              id_str: '2',
              full_text: 'Hello',
              extra: 'omit',
              geo: {},
              retweeted: false,
            },
          },
        ],
        1,
      ),
      'data/like.js': assignment('like', [
        { like: { tweetId: '1', fullText: 'omit' } },
      ]),
      'data/follower.js': assignment('follower', []),
      'data/following.js': assignment('following', [
        { following: { accountId: '9' } },
      ]),
      'data/block.js': assignment('block', [
        { blocking: { accountId: '9' } },
        { blocking: { accountId: '9' } },
      ]),
      'data/mute.js': assignment('mute', [{ muting: { accountId: '9' } }]),
      'data/direct-messages.js': 'opaque',
      'data/other.html': 'opaque',
    };
    const progress: Progress[] = [];
    const result = await readArchive(
      new File([zip(files, level)], 'sample.bin'),
      { onProgress: (p) => progress.push(p) },
    );
    expect(result).toEqual({
      ok: true,
      data: {
        tweets: [
          tweet.tweet,
          { id_str: '2', full_text: 'Hello', retweeted: false },
        ],
        likes: [{ tweetId: '1' }],
        uniqueAccounts: { block: 1, mute: 1, follower: 0, following: 1 },
        capabilities: {
          sources: {
            tweets: 'present',
            like: 'present',
            block: 'present',
            mute: 'present',
            follower: 'present',
            following: 'present',
          },
          counters: {
            favorite_count: 'partial',
            retweet_count: 'missing',
            reply_count: 'unsupported',
            quote_count: 'unsupported',
            impression_count: 'unsupported',
          },
        },
      },
    });
    expect(progress.at(-1)).toEqual({
      stage: 'COMPLETED',
      files: { completed: 7, total: 7 },
    });
  },
);
it('distinguishes missing, invalid, empty and incomplete sources', async () => {
  const result = await readArchive(
    new Blob([
      zip({
        'data/tweets-part2.js': assignment(
          'tweets',
          [{ tweet: { id_str: '1', favorite_count: 'bad' } }],
          2,
        ),
        'data/block.js': assignment('block', [
          {},
          { blocking: { accountId: '7' } },
        ]),
        'data/mute.js': assignment('mute', [{}]),
        'data/like.js': assignment('like', []),
      }),
    ]),
  );
  expect(result).toMatchObject({
    ok: true,
    data: {
      tweets: [{ id_str: '1' }],
      likes: [],
      capabilities: {
        sources: {
          tweets: 'partial',
          like: 'present',
          block: 'partial',
          mute: 'invalid',
          following: 'missing',
        },
        counters: { favorite_count: 'invalid' },
      },
    },
  });
  if (result.ok) expect(Object.keys(result.data.uniqueAccounts)).toEqual([]);
});
it('never requests the payload ranges of denied or unknown files', async () => {
  const privateBody = 'unread synthetic body';
  const file = new Blob([
    zip(
      {
        'data/direct-messages.js': privateBody,
        'data/misc.js': privateBody,
        [tweetPath]: basic,
      },
      0,
    ),
  ]);
  const slice = vi.spyOn(file, 'slice');
  expect((await readArchive(file)).ok).toBe(true);
  let cursor = 0;
  for (const name of ['data/direct-messages.js', 'data/misc.js']) {
    const start = cursor + 30 + name.length,
      end = start + privateBody.length;
    expect(
      slice.mock.calls.every(
        ([a, b]) => (b ?? file.size) <= start || (a ?? 0) >= end,
      ),
    ).toBe(true);
    cursor = end;
  }
});
it('reads without network or persistent storage APIs', async () => {
  const errors = vi.fn(() => {
    throw Error('unexpected external access');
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
    vi.stubGlobal(name, new Proxy(errors, { get: errors }));
  const cookie = vi.spyOn(document, 'cookie', 'set');
  expect((await readArchive(new Blob([zip()]))).ok).toBe(true);
  expect(errors).not.toHaveBeenCalled();
  expect(cookie).not.toHaveBeenCalled();
});
it('returns a fixed error envelope for private or malformed text', async () => {
  const r = await readArchive(
    new Blob([
      zip({
        [tweetPath]: 'window.YTD.tweets.part0 = [synthetic_private_marker];',
      }),
    ]),
  );
  expect(r).toEqual({ ok: false, code: 'INVALID_JSON' });
});
