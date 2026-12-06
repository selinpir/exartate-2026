import { expect, it } from 'vitest';
import { processArchiveRequest } from '../../src/workers/archiveWorkerTask';
import type {
  WorkerReply,
  WorkerRequest,
} from '../../src/workers/archiveWorker.types';

const records = 50_000;

it('processes a large synthetic archive within the local performance budget', async () => {
  const rows = Array.from({ length: records }, (_, index) => ({
    tweet: {
      id_str: String(index + 1),
      full_text: `synthetic performance text ${index % 100} 🧿`,
      created_at: `Fri Jan ${String((index % 28) + 1).padStart(2, '0')} ${String(
        index % 24,
      ).padStart(2, '0')}:00:00 +0000 2026`,
      favorite_count: String(index % 17),
      retweet_count: String(index % 5),
    },
  }));
  const file = new File(
    [`window.YTD.tweets.part0 = ${JSON.stringify(rows)};`],
    'tweets.js',
    { type: 'text/javascript' },
  );
  const runtimeProcess = Reflect.get(globalThis, 'process') as
    { memoryUsage: () => { heapUsed: number } } | undefined;
  const beforeHeap = runtimeProcess?.memoryUsage().heapUsed ?? 0;
  let peakHeap = beforeHeap;
  const replies: WorkerReply[] = [];
  const started = performance.now();

  await processArchiveRequest(
    {
      id: 1,
      type: 'REPORTS_FILES',
      files: [file],
      options: { year: 2026, timezone: 'UTC' },
    } satisfies WorkerRequest,
    (reply) => {
      replies.push(reply);
      peakHeap = Math.max(
        peakHeap,
        runtimeProcess?.memoryUsage().heapUsed ?? peakHeap,
      );
    },
  );

  const durationMs = performance.now() - started;
  const heapDeltaMiB = Math.max(0, peakHeap - beforeHeap) / 1024 / 1024;
  const result = replies.at(-1);

  console.info(
    `PERF large-archive records=${records} bytes=${file.size} durationMs=${durationMs.toFixed(
      1,
    )} heapDeltaMiB=${heapDeltaMiB.toFixed(1)}`,
  );

  expect(result?.type).toBe('REPORTS_RESULT');
  expect(durationMs).toBeLessThan(30_000);
});
