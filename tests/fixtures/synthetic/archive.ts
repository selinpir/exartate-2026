import { Zip, ZipDeflate, zipSync, strToU8 } from 'fflate';

export const tweetPath = 'data/tweets.js';
export function assignment(category: string, rows: unknown[], part = 0) {
  return (
    'window.YTD.' +
    category +
    '.part' +
    part +
    ' = ' +
    JSON.stringify(rows) +
    ';'
  );
}
export const tweet = {
  tweet: { id_str: '1', full_text: 'Kurgusal 🌓', favorite_count: '0' },
};
export const basic = assignment('tweets', [tweet]);
export function zip(
  files: Record<string, string> = { [tweetPath]: basic },
  level: 0 | 6 = 6,
) {
  return zipSync(
    Object.fromEntries(
      Object.entries(files).map(([path, text]) => [path, strToU8(text)]),
    ),
    { level },
  );
}
export function headers(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const central = view.getUint32(bytes.length - 6, true);
  return { view, central };
}
export function zipWithDescriptor() {
  const chunks: Uint8Array[] = [];
  const archive = new Zip((error, chunk) => {
    if (error) throw error;
    chunks.push(chunk);
  });
  const entry = new ZipDeflate(tweetPath);
  archive.add(entry);
  entry.push(strToU8(basic), true);
  archive.end();
  const bytes = new Uint8Array(
    chunks.reduce((size, chunk) => size + chunk.length, 0),
  );
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}
