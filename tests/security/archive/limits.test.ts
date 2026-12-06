import { it, expect } from 'vitest';
import { readArchive } from '../../../src/features/archive/archiveReader';
import {
  archiveLimits,
  type ArchiveLimits,
} from '../../../src/core/security/archiveLimits';
import { PathRegistry } from '../../../src/core/security/pathValidator';
import {
  zip,
  headers,
  basic,
  tweetPath,
  tweet,
  assignment,
  zipWithDescriptor,
} from '../../fixtures/synthetic/archive';

function read(
  bytes: Uint8Array<ArrayBuffer>,
  limits: Partial<ArchiveLimits> = {},
) {
  return readArchive(new Blob([bytes]), {
    limits: { ...archiveLimits, ...limits },
  });
}
it('rejects a non-ZIP signature', async () =>
  expect(await read(new Uint8Array(64))).toEqual({
    ok: false,
    code: 'INVALID_ZIP_SIGNATURE',
  }));
it('accepts a ZIP32 descriptor and checks its size and checksum', async () => {
  const bytes = zipWithDescriptor();
  expect((await read(bytes)).ok).toBe(true);
  const { view, central } = headers(bytes);
  view.setUint32(central - 4, 0, true);
  expect(await read(bytes)).toEqual({ ok: false, code: 'CORRUPTED_ARCHIVE' });
});
it('rejects a broken central directory', async () => {
  const bytes = zip();
  const { view, central } = headers(bytes);
  view.setUint32(central, 0, true);
  expect(await read(bytes)).toEqual({ ok: false, code: 'CORRUPTED_ARCHIVE' });
});
it.each([
  ['archiveBytes', 1, 'ARCHIVE_TOO_LARGE'],
  ['directoryBytes', 1, 'ARCHIVE_TOO_LARGE'],
  ['totalBytes', basic.length, 'TOTAL_SIZE_LIMIT_EXCEEDED'],
  ['entryBytes', 4, 'ENTRY_TOO_LARGE'],
  ['entries', 1, 'TOO_MANY_ENTRIES'],
  ['ratio', 1, 'COMPRESSION_RATIO_EXCEEDED'],
  ['records', 1, 'RECORD_LIMIT_EXCEEDED'],
  ['timeMs', 0, 'PROCESSING_TIMEOUT'],
  ['recordChars', 12, 'ENTRY_TOO_LARGE'],
] as const)('enforces %s', async (key, limit, code) => {
  const bytes = zip({
    [tweetPath]: assignment('tweets', [tweet, tweet, tweet]),
    'data/like.js': assignment('like', []),
  });
  expect(await read(bytes, { [key]: limit })).toEqual({ ok: false, code });
});
it('counts output bytes even when both ZIP headers agree on an incorrect size', async () => {
  const bytes = zip();
  const { view, central } = headers(bytes);
  view.setUint32(22, 1, true);
  view.setUint32(central + 24, 1, true);
  expect(await read(bytes, { entryBytes: 8 })).toEqual({
    ok: false,
    code: 'ENTRY_TOO_LARGE',
  });
  expect(await read(bytes)).toEqual({ ok: false, code: 'CORRUPTED_ARCHIVE' });
});
it('checks the cumulative declared and actual output across entries', async () => {
  const text = assignment('like', []),
    bytes = zip({ [tweetPath]: basic, 'data/like.js': text });
  const { view, central } = headers(bytes);
  const first = new TextEncoder().encode(basic).length;
  expect(await read(bytes, { totalBytes: first + 2 })).toEqual({
    ok: false,
    code: 'TOTAL_SIZE_LIMIT_EXCEEDED',
  });
  const second = central + 46 + tweetPath.length;
  view.setUint32(view.getUint32(second + 42, true) + 22, 1, true);
  view.setUint32(second + 24, 1, true);
  expect(await read(bytes, { totalBytes: first + 2 })).toEqual({
    ok: false,
    code: 'TOTAL_SIZE_LIMIT_EXCEEDED',
  });
});
it.each([
  [8, 1, 'ENCRYPTED_ARCHIVE'],
  [10, 12, 'UNSUPPORTED_COMPRESSION'],
  [34, 1, 'UNSUPPORTED_ARCHIVE_FORMAT'],
] as const)('rejects unsupported header field %i', async (pos, num, code) => {
  const bytes = zip();
  const { view, central } = headers(bytes);
  view.setUint16(central + pos, num, true);
  expect(await read(bytes)).toEqual({ ok: false, code });
});
it('rejects symbolic links', async () => {
  const bytes = zip();
  const { view, central } = headers(bytes);
  view.setUint32(central + 38, 0xa0000000, true);
  expect(await read(bytes)).toEqual({ ok: false, code: 'INVALID_ENTRY_PATH' });
});
it('checks local path equality before extraction', async () => {
  const bytes = zip();
  bytes[30] = 65;
  expect(await read(bytes)).toEqual({ ok: false, code: 'CORRUPTED_ARCHIVE' });
});
it('verifies selected payload CRC', async () => {
  const bytes = zip();
  const { view, central } = headers(bytes);
  view.setUint32(14, 0, true);
  view.setUint32(central + 16, 0, true);
  expect(await read(bytes)).toEqual({ ok: false, code: 'CORRUPTED_ARCHIVE' });
});
it('reports an archive without supported data', async () => {
  expect(await read(zip({ 'data/direct-messages.js': 'opaque' }))).toEqual({
    ok: false,
    code: 'NO_SUPPORTED_DATA',
  });
});
it.each([
  '../file',
  '/abs',
  'C:/file',
  'data\\file',
  'a\0b',
  'a\nb',
  'data//file',
  './data',
  'data/../file',
])('rejects an unsafe metadata path %#', async (name) => {
  expect(await read(zip({ [name]: '', [tweetPath]: basic }))).toEqual({
    ok: false,
    code: 'INVALID_ENTRY_PATH',
  });
});
it.each([
  ['data/item', 'data/item'],
  ['data/é', 'DATA/e\u0301'],
  ['data', 'data/item'],
  ['data/item', 'data'],
])('rejects duplicate or conflicting metadata %#', (a, b) => {
  const paths = new PathRegistry();
  paths.register(a);
  expect(() => paths.register(b)).toThrow('DUPLICATE_ENTRY');
});
it('rejects duplicate central names in the archive', async () => {
  const bytes = zip({ A: '', a: '' });
  expect(await read(bytes)).toEqual({ ok: false, code: 'DUPLICATE_ENTRY' });
});
it('handles cancellation during metadata and never returns a partial result', async () => {
  const controller = new AbortController();
  const result = await readArchive(new Blob([zip()]), {
    signal: controller.signal,
    onProgress(p) {
      if (p.stage === 'READING_ARCHIVE_METADATA') controller.abort();
    },
  });
  expect(result).toEqual({ ok: false, code: 'PROCESSING_CANCELLED' });
});
