import { afterEach, expect, it, vi } from 'vitest';
import { processArchiveRequest } from '../../../src/workers/archiveWorkerTask';
import type { WorkerReply } from '../../../src/workers/archiveWorker.types';
import { archiveLimits } from '../../../src/core/security/archiveLimits';
import { syntheticArchive } from '../../../src/dev/syntheticArchive';
afterEach(() => vi.restoreAllMocks());
it('returns activity and engagement once from a single synthetic ZIP read', async () => {
  const replies: WorkerReply[] = [];
  await processArchiveRequest(
    {
      id: 4,
      type: 'REPORTS',
      file: syntheticArchive(),
      options: { timezone: 'UTC' },
    },
    (r) => replies.push(r),
  );
  expect(replies.filter((r) => r.type !== 'PROGRESS')).toHaveLength(1);
  expect(replies.at(-1)).toMatchObject({
    type: 'REPORTS_RESULT',
    id: 4,
    data: {
      activity: { metrics: { total: 3 } },
      engagement: {
        totalLikes: 10,
        averageEngagement: 6.5,
        mostRepliedTo: { id: '7001' },
        coverage: { withBoth: 2, eligible: 3 },
      },
    },
  });
});
it('uses the shared deadline in the engagement stage', async () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(50),
    replies: WorkerReply[] = [];
  await processArchiveRequest(
    { id: 1, type: 'REPORTS', file: syntheticArchive(), options: {} },
    (r) => {
      replies.push(r);
      if (r.type === 'PROGRESS' && r.progress.stage === 'ANALYZING_ENGAGEMENT')
        clock.mockReturnValue(50 + archiveLimits.timeMs);
    },
  );
  expect(replies.at(-1)).toEqual({
    id: 1,
    type: 'ERROR',
    code: 'PROCESSING_TIMEOUT',
  });
});
