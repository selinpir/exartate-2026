import { archiveLimits } from '../core/security/archiveLimits';
import type { ActivityReport } from '../core/analytics/activity';
import type { ArchiveOutcome, Progress } from '../features/archive/types';
import type { ArchiveErrorCode } from '../features/archive/archiveErrors';
import type {
  NormalizedArchive,
  NormalizationOutcome,
  PeriodOptions,
} from '../core/normalization/types';
import type { ArchiveData } from '../features/archive/types';
import type {
  AnalysisReports,
  WorkerCommand,
  WorkerReply,
  WorkerRequest,
} from './archiveWorker.types';

type Outcome<T> = { ok: true; data: T } | { ok: false; code: ArchiveErrorCode };

export class ArchiveWorkerClient {
  private sequence = 0;
  private stop?: () => void;

  cancel() {
    this.stop?.();
  }

  async start(
    file: Blob,
    onProgress?: (progress: Progress) => void,
  ): Promise<ArchiveOutcome> {
    return this.run<ArchiveData>(
      { type: 'START', file },
      (reply) => (reply.type === 'RESULT' ? reply.data : undefined),
      onProgress,
    );
  }

  startNormalized(
    file: Blob,
    options: PeriodOptions = {},
    onProgress?: (progress: Progress) => void,
  ): Promise<NormalizationOutcome> {
    return this.run<NormalizedArchive>(
      { type: 'NORMALIZE', file, options },
      (reply) => (reply.type === 'NORMALIZED_RESULT' ? reply.data : undefined),
      onProgress,
    );
  }

  startActivity(
    file: Blob,
    options: PeriodOptions = {},
    onProgress?: (progress: Progress) => void,
  ): Promise<Outcome<ActivityReport>> {
    return this.run<ActivityReport>(
      { type: 'ACTIVITY', file, options },
      (reply) => (reply.type === 'ACTIVITY_RESULT' ? reply.data : undefined),
      onProgress,
    );
  }

  startReports(
    file: Blob,
    options: PeriodOptions = {},
    onProgress?: (p: Progress) => void,
  ): Promise<Outcome<AnalysisReports>> {
    return this.run<AnalysisReports>(
      { type: 'REPORTS', file, options },
      (reply) => (reply.type === 'REPORTS_RESULT' ? reply.data : undefined),
      onProgress,
    );
  }

  startReportsFromFiles(
    files: File[],
    options: PeriodOptions = {},
    onProgress?: (p: Progress) => void,
  ): Promise<Outcome<AnalysisReports>> {
    return this.run<AnalysisReports>(
      { type: 'REPORTS_FILES', files, options },
      (reply) => (reply.type === 'REPORTS_RESULT' ? reply.data : undefined),
      onProgress,
    );
  }

  private async run<T>(
    command: WorkerCommand,
    select: (reply: WorkerReply) => T | undefined,
    onProgress?: (progress: Progress) => void,
  ): Promise<Outcome<T>> {
    const id = ++this.sequence;
    this.cancel();
    if (id !== this.sequence)
      return { ok: false, code: 'PROCESSING_CANCELLED' };
    let worker: Worker;
    try {
      worker = new Worker(new URL('./archive.worker.ts', import.meta.url), {
        type: 'module',
      });
    } catch {
      onProgress?.({ stage: 'FAILED', files: null });
      return { ok: false, code: 'WORKER_ERROR' };
    }
    return new Promise((resolve) => {
      const timer = setTimeout(
        () => finish({ ok: false, code: 'PROCESSING_TIMEOUT' }),
        archiveLimits.timeMs,
      );
      let settled = false;
      const finish = (outcome: Outcome<T>) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        worker.onmessage = worker.onerror = worker.onmessageerror = null;
        worker.terminate();
        this.stop = undefined;
        resolve(outcome);
        onProgress?.({
          stage: outcome.ok
            ? 'COMPLETED'
            : outcome.code === 'PROCESSING_CANCELLED'
              ? 'CANCELLED'
              : 'FAILED',
          files: null,
        });
      };
      this.stop = () => finish({ ok: false, code: 'PROCESSING_CANCELLED' });
      worker.onerror = (event) => {
        event.preventDefault();
        finish({ ok: false, code: 'WORKER_ERROR' });
      };
      worker.onmessageerror = () => finish({ ok: false, code: 'WORKER_ERROR' });
      worker.onmessage = ({ data }: { data: WorkerReply }) => {
        if (settled || data.id !== id || id !== this.sequence) return;
        if (data.type === 'ERROR') finish({ ok: false, code: data.code });
        else if (data.type === 'PROGRESS') onProgress?.(data.progress);
        else {
          const result = select(data);
          finish(
            result === undefined
              ? { ok: false, code: 'WORKER_ERROR' }
              : { ok: true, data: result },
          );
        }
      };
      try {
        worker.postMessage({ id, ...command } satisfies WorkerRequest);
      } catch {
        finish({ ok: false, code: 'WORKER_ERROR' });
      }
    });
  }
}
