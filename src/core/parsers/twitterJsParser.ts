import type { Source } from '../security/fileAllowlist';
import { archiveLimits } from '../security/archiveLimits';
import { fail } from '../../features/archive/archiveErrors';

// Frame one JSON value at a time, leaving JSON grammar and escapes to JSON.parse.
// This lets the record budget stop parsing before a whole object graph is built.
export function parseAssignment(
  bytes: Uint8Array,
  source: Source,
  remaining: number,
  record: (value: unknown) => void,
  check: () => void,
  maxChars: number = archiveLimits.recordChars,
) {
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    fail('INVALID_TWITTER_JS_FORMAT');
  }
  const prefix = 'window.YTD.' + source.category + '.part' + source.part;
  let p = 0,
    count = 0;
  function space() {
    while (
      p < text.length &&
      (text[p] === ' ' ||
        text[p] === '\t' ||
        text[p] === '\r' ||
        text[p] === '\n')
    )
      p++;
  }
  space();
  if (!text.startsWith(prefix, p)) fail('INVALID_TWITTER_JS_FORMAT');
  p += prefix.length;
  space();
  if (text[p++] !== '=') fail('INVALID_TWITTER_JS_FORMAT');
  space();
  if (text[p++] !== '[') fail('INVALID_TWITTER_JS_FORMAT');
  space();
  if (text[p] !== ']') {
    for (;;) {
      check();
      if (++count > remaining) fail('RECORD_LIMIT_EXCEEDED');
      const start = p;
      let depth = 0,
        quoted = false;
      for (; p < text.length; p++) {
        if (p - start > maxChars) fail('ENTRY_TOO_LARGE');
        const c = text[p];
        if (quoted) {
          if (c === '\\') p++;
          else if (c === '"') quoted = false;
        } else if (c === '"') quoted = true;
        else if ((c === ',' || c === ']') && depth === 0) break;
        else if (c === '{' || c === '[') depth++;
        else if (c === '}' || c === ']') depth--;
        if (depth < 0 || depth > 64) fail('INVALID_JSON');
      }
      if (p === text.length || quoted || depth !== 0) fail('INVALID_JSON');
      let row: unknown;
      try {
        row = JSON.parse(text.slice(start, p));
      } catch {
        fail('INVALID_JSON');
      }
      record(row);
      if (text[p] === ']') break;
      p++;
    }
  }
  p++;
  space();
  if (text[p] === ';') {
    p++;
    space();
  }
  if (p !== text.length) fail('INVALID_TWITTER_JS_FORMAT');
  return count;
}
