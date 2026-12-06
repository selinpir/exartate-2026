import { it, expect, vi, afterEach } from 'vitest';
import { processArchiveRequest } from '../../../src/workers/archiveWorkerTask';
import type { WorkerReply } from '../../../src/workers/archiveWorker.types';
import { archiveLimits } from '../../../src/core/security/archiveLimits';
import { assignment, tweetPath, zip } from '../../fixtures/synthetic/archive';
import { sampleTweet } from '../../fixtures/synthetic/normalization';

afterEach(() => vi.restoreAllMocks());
function file() {
  return new Blob([
    zip({
      [tweetPath]: assignment('tweets', [
        { tweet: sampleTweet({ favorite_count: '0' }) },
      ]),
      'data/tweets-part1.js': assignment(
        'tweets',
        [{ tweet: sampleTweet({ favorite_count: '10' }) }],
        1,
      ),
      'data/like.js': assignment('like', [
        { like: { tweetId: '18', authorId: 'should-be-ignored' } },
      ]),
      'data/direct-messages.js': 'ignored',
    }),
  ]);
}
it('returns a single normalized payload for all selected ZIP parts and no raw payload', async () => {
  const sent: WorkerReply[] = [];
  await processArchiveRequest(
    { id: 7, type: 'NORMALIZE', file: file(), options: { timezone: 'UTC' } },
    (p) => sent.push(p),
  );
  expect(sent.filter((p) => p.type !== 'PROGRESS')).toHaveLength(1);
  expect(sent.at(-1)).toMatchObject({
    type: 'NORMALIZED_RESULT',
    id: 7,
    data: {
      tweets: [{ id: sampleTweet().id_str, metrics: { likeCount: 0 } }],
      undatedLikes: [{ tweetId: '18', likedAt: null, authorId: null }],
      report: { received: 3, normalized: 2, duplicates: 1, conflicting: 1 },
    },
  });
  expect(JSON.stringify(sent)).not.toContain('should-be-ignored');
  expect(
    sent.some(
      (p) =>
        p.type === 'PROGRESS' && p.progress.stage === 'NORMALIZING_RECORDS',
    ),
  ).toBe(true);
});
it('retains the raw protocol for existing callers', async () => {
  const sent: WorkerReply[] = [];
  await processArchiveRequest({ id: 4, type: 'START', file: file() }, (p) =>
    sent.push(p),
  );
  expect(sent.at(-1)).toMatchObject({
    type: 'RESULT',
    data: {
      tweets: [
        { id_str: sampleTweet().id_str },
        { id_str: sampleTweet().id_str },
      ],
    },
  });
});
it('uses the same deadline for reading and normalization', async () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(100),
    sent: WorkerReply[] = [];
  await processArchiveRequest(
    { id: 1, type: 'NORMALIZE', file: file(), options: {} },
    (p) => {
      sent.push(p);
      if (p.type === 'PROGRESS' && p.progress.stage === 'NORMALIZING_RECORDS')
        clock.mockReturnValue(100 + archiveLimits.timeMs);
    },
  );
  expect(sent.at(-1)).toEqual({
    type: 'ERROR',
    id: 1,
    code: 'PROCESSING_TIMEOUT',
  });
});
it('passes reader safety failures through without starting normalization', async () => {
  const sent: WorkerReply[] = [];
  await processArchiveRequest(
    { id: 1, type: 'NORMALIZE', file: new Blob(['sample']), options: {} },
    (p) => sent.push(p),
  );
  expect(sent.at(-1)).toEqual({
    type: 'ERROR',
    id: 1,
    code: 'INVALID_ZIP_SIGNATURE',
  });
  expect(
    sent.some(
      (p) =>
        p.type === 'PROGRESS' && p.progress.stage === 'NORMALIZING_RECORDS',
    ),
  ).toBe(false);
});
