import { afterEach, expect, it, vi } from 'vitest';
import { processArchiveRequest } from '../../../src/workers/archiveWorkerTask';
import { ArchiveWorkerClient } from '../../../src/workers/archiveWorkerClient';
import { archiveLimits } from '../../../src/core/security/archiveLimits';
import type {
  WorkerRequest,
  WorkerReply,
} from '../../../src/workers/archiveWorker.types';
import { zip, assignment, tweetPath } from '../../fixtures/synthetic/archive';
import { sampleTweet } from '../../fixtures/synthetic/normalization';

function syntheticFile() {
  const tweet = sampleTweet({ full_text: 'Private synthetic marker' });
  return new Blob([
    zip({
      [tweetPath]: assignment('tweets', [{ tweet }]),
      'data/tweets-part1.js': assignment('tweets', [{ tweet }], 1),
      'data/mute.js': assignment('mute', []),
    }),
  ]);
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it('posts one activity report after deduplication across ZIP parts, without tweet text or social records', async () => {
  const replies: WorkerReply[] = [];
  await processArchiveRequest(
    {
      id: 42,
      type: 'ACTIVITY',
      file: syntheticFile(),
      options: { timezone: 'UTC' },
    },
    (reply) => replies.push(reply),
  );
  const terminal = replies.filter((r) => r.type !== 'PROGRESS');
  expect(terminal).toHaveLength(1);
  expect(terminal[0]).toMatchObject({
    id: 42,
    type: 'ACTIVITY_RESULT',
    data: {
      metrics: {
        total: 1,
        byKind: {
          unknown: { count: 1, ratio: 1 },
          original: { count: 0, ratio: 0 },
        },
      },
    },
  });
  expect(JSON.stringify(replies)).not.toContain('Private synthetic marker');
  expect(
    terminal[0].type === 'ACTIVITY_RESULT' && Object.keys(terminal[0].data),
  ).not.toContain('snapshot');
});
it('returns the original timeout when the shared deadline expires at the activity stage', async () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  const replies: WorkerReply[] = [];
  await processArchiveRequest(
    { id: 1, type: 'ACTIVITY', file: syntheticFile(), options: {} },
    (r) => {
      replies.push(r);
      if (r.type === 'PROGRESS' && r.progress.stage === 'ANALYZING_ACTIVITY')
        clock.mockReturnValue(archiveLimits.timeMs);
    },
  );
  expect(replies.at(-1)).toEqual({
    id: 1,
    type: 'ERROR',
    code: 'PROCESSING_TIMEOUT',
  });
  expect(replies.some((r) => r.type.endsWith('RESULT'))).toBe(false);
});
it('exposes the new client mode through the existing worker lifecycle', async () => {
  const terminate = vi.fn();
  class LoopbackWorker {
    onmessage: ((e: { data: WorkerReply }) => void) | null = null;
    terminate = terminate;
    postMessage(command: WorkerRequest) {
      void processArchiveRequest(command, (data) => this.onmessage?.({ data }));
    }
  }
  vi.stubGlobal('Worker', LoopbackWorker);
  const progress = vi.fn(),
    client = new ArchiveWorkerClient();
  expect(
    await client.startActivity(syntheticFile(), { timezone: 'UTC' }, progress),
  ).toMatchObject({ ok: true, data: { metrics: { total: 1 } } });
  expect(progress).toHaveBeenCalledWith({
    stage: 'ANALYZING_ACTIVITY',
    files: null,
  });
  expect(terminate).toHaveBeenCalledOnce();
});
