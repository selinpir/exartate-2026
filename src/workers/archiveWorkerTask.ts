import { normalizeArchive } from '../core/normalization/normalizeArchive';
import { analyzeActivity } from '../core/analytics/activity';
import { analyzeEngagement } from '../core/analytics/engagement';
import { analyzeWrapped } from '../core/analytics/wrapped';
import { ArchiveError, fail } from '../features/archive/archiveErrors';
import { archiveLimits } from '../core/security/archiveLimits';
import { readArchive } from '../features/archive/archiveReader';
import { readSelectedFiles } from '../features/archive/selectedFilesReader';
import type { WorkerRequest, WorkerReply } from './archiveWorker.types';

export async function processArchiveRequest(
  request: WorkerRequest,
  send: (reply: WorkerReply) => void,
) {
  const { id } = request;
  const deadline = performance.now() + archiveLimits.timeMs;

  const result =
    request.type === 'REPORTS_FILES'
      ? await readSelectedFiles(request.files)
      : await readArchive(request.file, {
          onProgress(progress) {
            if (!['COMPLETED', 'CANCELLED', 'FAILED'].includes(progress.stage))
              send({ id, type: 'PROGRESS', progress });
          },
        });

  if (!result.ok) {
    send({ id, type: 'ERROR', code: result.code });
    return;
  }

  if (request.type === 'START') {
    send({ id, type: 'RESULT', data: result.data });
    return;
  }

  send({
    id,
    type: 'PROGRESS',
    progress: { stage: 'NORMALIZING_RECORDS', files: null },
  });

  const normalized = normalizeArchive(result.data, request.options, {
    deadline,
  });

  if (!normalized.ok) {
    send({ id, type: 'ERROR', code: normalized.code });
    return;
  }

  if (request.type === 'NORMALIZE') {
    send({ id, type: 'NORMALIZED_RESULT', data: normalized.data });
    return;
  }

  send({
    id,
    type: 'PROGRESS',
    progress: { stage: 'ANALYZING_ACTIVITY', files: null },
  });

  try {
    const check = () => {
      if (performance.now() >= deadline) fail('PROCESSING_TIMEOUT');
    };

    const activity = analyzeActivity(normalized.data, check);

    if (request.type === 'ACTIVITY') {
      send({ id, type: 'ACTIVITY_RESULT', data: activity });
      return;
    }

    send({
      id,
      type: 'PROGRESS',
      progress: { stage: 'ANALYZING_ENGAGEMENT', files: null },
    });

    const engagement = analyzeEngagement(normalized.data, check);

    send({
      id,
      type: 'PROGRESS',
      progress: { stage: 'ANALYZING_WRAPPED', files: null },
    });

    const wrapped = analyzeWrapped(
      normalized.data,
      activity,
      engagement,
      check,
    );

    send({
      id,
      type: 'REPORTS_RESULT',
      data: { activity, engagement, wrapped },
    });
  } catch (error) {
    send({
      id,
      type: 'ERROR',
      code: error instanceof ArchiveError ? error.code : 'WORKER_ERROR',
    });
  }
}
