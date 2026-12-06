import { archiveLimits } from '../../core/security/archiveLimits';
import { identifyFile } from '../../core/security/fileAllowlist';
import { parseAssignment } from '../../core/parsers/twitterJsParser';
import { ArchiveProjection } from './archiveValidator';
import { fail, safeCode } from './archiveErrors';
import type { ArchiveOutcome } from './types';

export async function readSelectedFiles(
  files: File[],
): Promise<ArchiveOutcome> {
  const limits = archiveLimits;
  const deadline = performance.now() + limits.timeMs;

  const check = () => {
    if (performance.now() >= deadline) fail('PROCESSING_TIMEOUT');
  };

  try {
    check();

    if (files.length > limits.entries) fail('ARCHIVE_TOO_LARGE');

    const projection = new ArchiveProjection();
    const seen = new Set<string>();

    let total = 0;
    let records = 0;

    for (const file of files) {
      check();

      const relative = file.webkitRelativePath;

      if (relative && relative !== `data/${file.name}`) continue;

      const source = identifyFile(`data/${file.name}`);

      if (!source) continue;

      const key = `${source.category}:${source.part}`;

      if (seen.has(key)) fail('INVALID_TWITTER_JS_FORMAT');

      seen.add(key);

      if (file.size > limits.entryBytes) fail('ENTRY_TOO_LARGE');

      total += file.size;

      if (total > limits.totalBytes) fail('ARCHIVE_TOO_LARGE');

      const bytes = new Uint8Array(await file.arrayBuffer());

      check();

      records += parseAssignment(
        bytes,
        source,
        limits.records - records,
        projection.open(source),
        check,
        limits.recordChars,
      );
    }

    if (seen.size === 0) fail('INVALID_TWITTER_JS_FORMAT');

    const data = projection.finish();

    check();

    return { ok: true, data };
  } catch (error) {
    return { ok: false, code: safeCode(error) };
  }
}
