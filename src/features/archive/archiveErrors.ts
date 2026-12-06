export const archiveErrorCodes = [
  'INVALID_FILE_TYPE',
  'INVALID_ZIP_SIGNATURE',
  'CORRUPTED_ARCHIVE',
  'ENCRYPTED_ARCHIVE',
  'UNSUPPORTED_COMPRESSION',
  'ARCHIVE_TOO_LARGE',
  'ENTRY_TOO_LARGE',
  'TOO_MANY_ENTRIES',
  'TOTAL_SIZE_LIMIT_EXCEEDED',
  'COMPRESSION_RATIO_EXCEEDED',
  'INVALID_ENTRY_PATH',
  'DUPLICATE_ENTRY',
  'INVALID_JSON',
  'INVALID_TWITTER_JS_FORMAT',
  'NO_SUPPORTED_DATA',
  'UNSUPPORTED_ARCHIVE_FORMAT',
  'RECORD_LIMIT_EXCEEDED',
  'PROCESSING_TIMEOUT',
  'PROCESSING_CANCELLED',
  'WORKER_ERROR',
  'INVALID_TIMEZONE',
  'INVALID_ANALYSIS_YEAR',
  'INVALID_NORMALIZATION_INPUT',
] as const;
export type ArchiveErrorCode = (typeof archiveErrorCodes)[number];

export class ArchiveError extends Error {
  constructor(readonly code: ArchiveErrorCode) {
    super(code);
  }
}
export function fail(code: ArchiveErrorCode): never {
  throw new ArchiveError(code);
}
export function safeCode(error: unknown): ArchiveErrorCode {
  return error instanceof ArchiveError ? error.code : 'CORRUPTED_ARCHIVE';
}
