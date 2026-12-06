import { afterEach, beforeEach, it, expect, vi } from 'vitest';
import { ArchiveWorkerClient } from '../../../src/workers/archiveWorkerClient';
import { archiveLimits } from '../../../src/core/security/archiveLimits';
import type {
  WorkerReply,
  WorkerRequest,
} from '../../../src/workers/archiveWorker.types';

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((e: { data: WorkerReply }) => void) | null = null;
  onerror: ((e: Event) => void) | null = null;
  onmessageerror: (() => void) | null = null;
  postMessage = vi.fn<(request: WorkerRequest) => void>();
  terminate = vi.fn();
  constructor() {
    FakeWorker.instances.push(this);
  }
}
beforeEach(() => {
  FakeWorker.instances = [];
  vi.stubGlobal('Worker', FakeWorker);
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it('cancels, detaches all callbacks and clears the watchdog', async () => {
  const client = new ArchiveWorkerClient(),
    progress = vi.fn();
  const pending = client.start(new Blob(), progress),
    worker = FakeWorker.instances[0];
  client.cancel();
  client.cancel();
  expect(await pending).toEqual({ ok: false, code: 'PROCESSING_CANCELLED' });
  expect(worker.terminate).toHaveBeenCalledTimes(1);
  expect(worker.onmessage).toBeNull();
  expect(worker.onerror).toBeNull();
  expect(worker.onmessageerror).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
  expect(progress).toHaveBeenCalledWith({ stage: 'CANCELLED', files: null });
});
it('terminates a worker when it cannot process messages in time', async () => {
  const pending = new ArchiveWorkerClient().start(new Blob());
  vi.advanceTimersByTime(archiveLimits.timeMs);
  expect(await pending).toEqual({ ok: false, code: 'PROCESSING_TIMEOUT' });
  expect(FakeWorker.instances[0].terminate).toHaveBeenCalledOnce();
});

it('terminates and detaches a worker after a successful result', async () => {
  const pending = new ArchiveWorkerClient().start(new Blob());
  const worker = FakeWorker.instances[0];

  worker.onmessage?.({
    data: {
      id: 1,
      type: 'RESULT',
      data: {
        tweets: [],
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
      },
    },
  });

  await expect(pending).resolves.toMatchObject({ ok: true });
  expect(worker.terminate).toHaveBeenCalledOnce();
  expect(worker.onmessage).toBeNull();
  expect(worker.onerror).toBeNull();
  expect(worker.onmessageerror).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
});

it('cancels while normalizing and discards late events after a replacement read', async () => {
  const client = new ArchiveWorkerClient();
  const progress = vi.fn();
  const job = client.startNormalized(new Blob(), { timezone: 'UTC' }, (p) => {
    progress(p);
    if (p.stage === 'NORMALIZING_RECORDS') client.cancel();
  });
  const worker = FakeWorker.instances[0],
    queued = worker.onmessage!;
  expect(worker.postMessage.mock.calls[0][0]).toMatchObject({
    id: 1,
    type: 'NORMALIZE',
    options: { timezone: 'UTC' },
  });
  queued({
    data: {
      id: 1,
      type: 'PROGRESS',
      progress: { stage: 'NORMALIZING_RECORDS', files: null },
    },
  });
  expect(await job).toEqual({ ok: false, code: 'PROCESSING_CANCELLED' });
  expect(worker.terminate).toHaveBeenCalledOnce();
  const next = client.start(new Blob());
  queued({
    data: { id: 1, type: 'ERROR', code: 'INVALID_NORMALIZATION_INPUT' },
  });
  expect(FakeWorker.instances[1].terminate).not.toHaveBeenCalled();
  client.cancel();
  await next;
});
it.each(['error', 'messageerror'])('maps %s to a safe code', async (type) => {
  const pending = new ArchiveWorkerClient().start(new Blob()),
    worker = FakeWorker.instances[0];
  if (type === 'error') worker.onerror?.(new Event('error'));
  else worker.onmessageerror?.();
  expect(await pending).toEqual({ ok: false, code: 'WORKER_ERROR' });
});
it('ignores queued messages from a previous job and mismatched IDs', async () => {
  const client = new ArchiveWorkerClient(),
    progress = vi.fn();
  const first = client.start(new Blob()),
    old = FakeWorker.instances[0],
    queued = old.onmessage!;
  const second = client.start(new Blob(), progress),
    current = FakeWorker.instances[1];
  const stale = {
    data: { id: 1, type: 'ERROR', code: 'INVALID_JSON' },
  } as const;
  queued(stale);
  current.onmessage?.(stale);
  expect(progress).not.toHaveBeenCalled();
  expect(current.terminate).not.toHaveBeenCalled();
  current.onmessage?.({ data: { ...stale.data, id: 2 } });
  expect(await first).toEqual({ ok: false, code: 'PROCESSING_CANCELLED' });
  expect(await second).toEqual({ ok: false, code: 'INVALID_JSON' });
});
