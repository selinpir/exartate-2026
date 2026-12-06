import {
  restrictLimits,
  type ArchiveLimits,
} from '../../core/security/archiveLimits';
import { inspectZip, readEntry } from '../../core/parsers/zipParser';
import { parseAssignment } from '../../core/parsers/twitterJsParser';
import { fail, safeCode } from './archiveErrors';
import { ArchiveProjection } from './archiveValidator';
import type { Progress, ArchiveOutcome } from './types';

// Worker entry point. UI callers use ArchiveWorkerClient for a hard deadline
// and immediate cancellation even during synchronous parsing.
export async function readArchive(
  file: Blob,
  options: {
    signal?: AbortSignal;
    onProgress?: (p: Progress) => void;
    limits?: Partial<ArchiveLimits>;
  } = {},
): Promise<ArchiveOutcome> {
  const limits = restrictLimits(options.limits);
  const deadline = performance.now() + limits.timeMs;
  const check = () => {
    if (options.signal?.aborted) fail('PROCESSING_CANCELLED');
    if (performance.now() >= deadline) fail('PROCESSING_TIMEOUT');
  };
  const progress = (
    stage: Progress['stage'],
    files: Progress['files'] = null,
  ) => options.onProgress?.({ stage, files });
  try {
    progress('VALIDATING_FILE');
    check();
    if (!(file instanceof Blob)) fail('INVALID_FILE_TYPE');
    if (file.size > limits.archiveBytes) fail('ARCHIVE_TOO_LARGE');
    progress('READING_ARCHIVE_METADATA');
    const entries = await inspectZip(file, limits, check, () =>
      progress('CHECKING_SECURITY_LIMITS'),
    );
    const projection = new ArchiveProjection();
    let total = 0,
      records = 0;
    for (const [completed, entry] of entries.entries()) {
      const files = { completed, total: entries.length };
      progress('EXTRACTING_ALLOWED_FILES', files);
      check();
      const bytes = await readEntry(file, entry, total, limits, check);
      total += bytes.length;
      progress('PARSING_RECORDS', files);
      check();
      records += parseAssignment(
        bytes,
        entry.source,
        limits.records - records,
        projection.open(entry.source),
        check,
        limits.recordChars,
      );
    }
    const data = projection.finish();
    check();
    progress('COMPLETED', { completed: entries.length, total: entries.length });
    return { ok: true, data };
  } catch (error) {
    const code = safeCode(error);
    progress(code === 'PROCESSING_CANCELLED' ? 'CANCELLED' : 'FAILED');
    return { ok: false, code };
  }
}
