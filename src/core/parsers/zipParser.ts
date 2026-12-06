import { fail } from '../../features/archive/archiveErrors';
import type { ArchiveLimits } from '../security/archiveLimits';
import { identifyFile, type Source } from '../security/fileAllowlist';
import { PathRegistry } from '../security/pathValidator';

const LOCAL = 0x04034b50,
  CENTRAL = 0x02014b50,
  END = 0x06054b50;
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
interface Header {
  name: string;
  flags: number;
  method: number;
  crc: number;
  packed: number;
  size: number;
  offset: number;
  source: Source | null;
}
export interface SelectedEntry extends Header {
  start: number;
  source: Source;
}

async function bytes(file: Blob, offset: number, length: number) {
  if (offset < 0 || length < 0 || offset + length > file.size)
    fail('CORRUPTED_ARCHIVE');
  const buffer = await file.slice(offset, offset + length).arrayBuffer();
  if (buffer.byteLength !== length) fail('CORRUPTED_ARCHIVE');
  return new Uint8Array(buffer);
}
function view(b: Uint8Array) {
  const d = new DataView(b.buffer, b.byteOffset, b.length);
  return {
    u16: (p: number) => d.getUint16(p, true),
    u32: (p: number) => d.getUint32(p, true),
  };
}
// Only timestamp and UID/GID metadata are opaque. Other fields may redefine
// the path, size, encryption or file type and need their own format review.
function checkExtras(extra: Uint8Array) {
  const v = view(extra);
  let p = 0;
  while (p < extra.length) {
    if (p + 4 > extra.length) fail('CORRUPTED_ARCHIVE');
    const id = v.u16(p),
      len = v.u16(p + 2);
    if (p + 4 + len > extra.length) fail('CORRUPTED_ARCHIVE');
    if (![0x5455, 0x7875, 0x000a].includes(id))
      fail('UNSUPPORTED_ARCHIVE_FORMAT');
    p += 4 + len;
  }
}
function checkMethods(flags: number, method: number) {
  if (flags & 0x2041) fail('ENCRYPTED_ARCHIVE');
  if (method !== 0 && method !== 8) fail('UNSUPPORTED_COMPRESSION');
  if (flags & ~(method === 8 ? 0x80e : 0x808))
    fail('UNSUPPORTED_ARCHIVE_FORMAT');
}
function checkOutput(
  size: number,
  packed: number,
  previous: number,
  limits: ArchiveLimits,
) {
  if (size > limits.entryBytes) fail('ENTRY_TOO_LARGE');
  if (size + previous > limits.totalBytes) fail('TOTAL_SIZE_LIMIT_EXCEEDED');
  if (size > packed * limits.ratio) fail('COMPRESSION_RATIO_EXCEEDED');
}

async function readDirectory(
  file: Blob,
  limits: ArchiveLimits,
  check: () => void,
) {
  const signature = view(await bytes(file, 0, Math.min(4, file.size)));
  if (file.size < 4 || ![LOCAL, END].includes(signature.u32(0)))
    fail('INVALID_ZIP_SIGNATURE');
  if (file.size < 22) fail('CORRUPTED_ARCHIVE');
  // This profile requires an uncommented EOCD. Avoid scanning arbitrary
  // payload bytes (possibly private data) looking for a candidate signature.
  const end = view(await bytes(file, file.size - 22, 22));
  if (end.u32(0) !== END || end.u16(20) !== 0)
    fail('UNSUPPORTED_ARCHIVE_FORMAT');
  const count = end.u16(10),
    size = end.u32(12),
    offset = end.u32(16);
  if (
    end.u16(4) ||
    end.u16(6) ||
    end.u16(8) !== count ||
    count === 0xffff ||
    size === 0xffffffff ||
    offset === 0xffffffff
  )
    fail('UNSUPPORTED_ARCHIVE_FORMAT');
  if (count > limits.entries) fail('TOO_MANY_ENTRIES');
  if (size > limits.directoryBytes) fail('ARCHIVE_TOO_LARGE');
  if (offset + size !== file.size - 22) fail('CORRUPTED_ARCHIVE');
  const directory = await bytes(file, offset, size),
    v = view(directory);
  const paths = new PathRegistry(),
    headers: Header[] = [];
  let p = 0,
    total = 0;
  for (let i = 0; i < count; i++) {
    check();
    if (p + 46 > size || v.u32(p) !== CENTRAL) fail('CORRUPTED_ARCHIVE');
    const flags = v.u16(p + 8),
      method = v.u16(p + 10),
      packed = v.u32(p + 20),
      length = v.u32(p + 24);
    checkMethods(flags, method);
    const nameLen = v.u16(p + 28),
      extraLen = v.u16(p + 30);
    const next = p + 46 + nameLen + extraLen + v.u16(p + 32);
    if (next > size || !nameLen || nameLen > 1024) fail('CORRUPTED_ARCHIVE');
    if (
      v.u16(p + 34) ||
      v.u16(p + 6) > 20 ||
      [length, packed, v.u32(p + 42)].includes(0xffffffff)
    )
      fail('UNSUPPORTED_ARCHIVE_FORMAT');
    const name = utf8.decode(directory.subarray(p + 46, p + 46 + nameLen));
    paths.register(name);
    const attrs = v.u32(p + 38),
      mode = attrs >>> 28;
    if (
      (mode && mode !== (name.endsWith('/') ? 4 : 8)) ||
      attrs & 0x408 ||
      (attrs & 16 && !name.endsWith('/'))
    )
      fail('INVALID_ENTRY_PATH');
    checkExtras(
      directory.subarray(p + 46 + nameLen, p + 46 + nameLen + extraLen),
    );
    if (
      (method === 0 && packed !== length) ||
      (name.endsWith('/') && length !== 0)
    )
      fail('CORRUPTED_ARCHIVE');
    const source = identifyFile(name);
    if (source) {
      checkOutput(length, packed, total, limits);
      total += length;
    }
    headers.push({
      name,
      flags,
      method,
      packed,
      size: length,
      crc: v.u32(p + 16),
      offset: v.u32(p + 42),
      source,
    });
    p = next;
  }
  if (p !== size) fail('CORRUPTED_ARCHIVE');
  return { headers: headers.sort((a, b) => a.offset - b.offset), offset };
}

export async function inspectZip(
  file: Blob,
  limits: ArchiveLimits,
  check: () => void,
  checkingHeaders: () => void,
) {
  const { headers, offset } = await readDirectory(file, limits, check);
  checkingHeaders();
  const selected: SelectedEntry[] = [];
  let expected = 0;
  for (const [i, h] of headers.entries()) {
    check();
    const next = headers[i + 1]?.offset ?? offset;
    if (h.offset !== expected || h.offset + 30 > next)
      fail('CORRUPTED_ARCHIVE');
    const v = view(await bytes(file, h.offset, 30));
    if (v.u32(0) !== LOCAL) fail('CORRUPTED_ARCHIVE');
    checkMethods(v.u16(6), v.u16(8));
    if (v.u16(4) > 20 || v.u16(6) !== h.flags || v.u16(8) !== h.method)
      fail('CORRUPTED_ARCHIVE');
    const nl = v.u16(26),
      el = v.u16(28),
      start = h.offset + 30 + nl + el;
    const payloadEnd = start + h.packed,
      descriptor = Boolean(h.flags & 8);
    const tail = next - payloadEnd;
    if (
      nl > 1024 ||
      el > 4096 ||
      (descriptor ? tail !== 12 && tail !== 16 : tail !== 0)
    )
      fail('CORRUPTED_ARCHIVE');
    const variable = await bytes(file, h.offset + 30, nl + el);
    if (utf8.decode(variable.subarray(0, nl)) !== h.name)
      fail('CORRUPTED_ARCHIVE');
    checkExtras(variable.subarray(nl));
    const values = [h.crc, h.packed, h.size];
    if (
      values.some((n, j) => {
        const local = v.u32(14 + j * 4);
        return local !== n && !(descriptor && local === 0);
      })
    )
      fail('CORRUPTED_ARCHIVE');
    if (descriptor) {
      const d = view(await bytes(file, payloadEnd, tail));
      if (
        (tail === 16 && d.u32(0) !== 0x08074b50) ||
        values.some((n, j) => n !== d.u32(tail - 12 + j * 4))
      )
        fail('CORRUPTED_ARCHIVE');
    }
    if (h.source) selected.push({ ...h, source: h.source, start });
    expected = next;
  }
  if (expected !== offset) fail('CORRUPTED_ARCHIVE');
  if (!selected.length) fail('NO_SUPPORTED_DATA');
  return selected;
}

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});

export async function readEntry(
  file: Blob,
  h: SelectedEntry,
  previous: number,
  limits: ArchiveLimits,
  check: () => void,
) {
  // Bound each compressed input handed to the browser's stream transformer.
  let consumed = 0;
  let page = new Uint8Array(0),
    cursor = 0;
  const input = new ReadableStream<Uint8Array<ArrayBuffer>>(
    {
      async pull(controller) {
        check();
        if (consumed === h.packed) {
          controller.close();
          return;
        }
        if (cursor === page.length) {
          page = await bytes(
            file,
            h.start + consumed,
            Math.min(65536, h.packed - consumed),
          );
          cursor = 0;
        }
        const chunk = page.subarray(
          cursor,
          h.method === 0 ? page.length : cursor + 1024,
        );
        cursor += chunk.length;
        consumed += chunk.length;
        controller.enqueue(chunk);
      },
    },
    { highWaterMark: 0 },
  );
  let stream: ReadableStream<Uint8Array> = input;
  if (h.method === 8) {
    let decoder: DecompressionStream;
    try {
      decoder = new DecompressionStream('deflate-raw');
    } catch {
      fail('UNSUPPORTED_COMPRESSION');
    }
    stream = input.pipeThrough(decoder);
  }
  const reader = stream.getReader();
  const output = new Uint8Array(h.size);
  let length = 0,
    crc = 0xffffffff;
  try {
    for (;;) {
      check();
      const { done, value } = await reader.read();
      if (done) break;
      const next = length + value.length;
      checkOutput(next, h.packed, previous, limits);
      if (next > h.size) fail('CORRUPTED_ARCHIVE');
      output.set(value, length);
      for (const byte of value)
        crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
      length = next;
    }
    if (length !== h.size || (crc ^ 0xffffffff) >>> 0 !== h.crc)
      fail('CORRUPTED_ARCHIVE');
    return output;
  } finally {
    try {
      await reader.cancel();
    } catch {
      /* Stream failure is reported by read(). */
    }
    reader.releaseLock();
  }
}
