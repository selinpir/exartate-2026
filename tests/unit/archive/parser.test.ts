import { describe, it, expect } from 'vitest';
import { identifyFile } from '../../../src/core/security/fileAllowlist';
import { parseAssignment } from '../../../src/core/parsers/twitterJsParser';
import { archiveErrorCodes } from '../../../src/features/archive/archiveErrors';
import en from '../../../src/i18n/locales/en.json';
import tr from '../../../src/i18n/locales/tr.json';
import { assignment } from '../../fixtures/synthetic/archive';

function parse(text: string) {
  const rows: unknown[] = [];
  parseAssignment(
    new TextEncoder().encode(text),
    { category: 'tweets', part: 0 },
    10,
    (r) => rows.push(r),
    () => {},
  );
  return rows;
}
describe('YTD assignment', () => {
  it('treats a trailing assignment as inert text', () => {
    const marker = 'syntheticArchiveParserMarker';
    expect(Reflect.has(globalThis, marker)).toBe(false);
    expect(() =>
      parse(
        'window.YTD.tweets.part0 = []; globalThis.syntheticArchiveParserMarker = true;',
      ),
    ).toThrow('INVALID_TWITTER_JS_FORMAT');
    expect(Reflect.has(globalThis, marker)).toBe(false);
  });
  it('preserves BOM-prefixed UTF-8, escaped delimiters, English and long text', () => {
    const rows = [
      {
        tweet: {
          full_text: 'ıİ Şöyle 🌓 "a,b;\\" [ }] \n' + 'archive '.repeat(500),
        },
      },
    ];
    expect(parse('\ufeff \n' + assignment('tweets', rows))).toEqual(rows);
  });
  it.each([
    ['window.YTD.tweets.part1 = [];', 'INVALID_TWITTER_JS_FORMAT'],
    ['window.YTD.like.part0 = [];', 'INVALID_TWITTER_JS_FORMAT'],
    ['window.YTD.tweets.part0 = []; void 0;', 'INVALID_TWITTER_JS_FORMAT'],
    ['window.YTD.tweets.part0 = [];;', 'INVALID_TWITTER_JS_FORMAT'],
    ['window.YTD.tweets.part0 = [void 0]', 'INVALID_JSON'],
    ['window.YTD.tweets.part0 = [{},]', 'INVALID_JSON'],
    ['window.YTD.tweets.part0 = [{"tweet":}]', 'INVALID_JSON'],
    ['window.YTD.tweets.part0 = [', 'INVALID_JSON'],
  ])('rejects unsupported input %#', (input, code) =>
    expect(() => parse(input)).toThrow(code),
  );
});
describe('allowlist', () => {
  it.each([
    'data/direct-messages.js',
    'data/direct-message-group.js',
    'data/tweets.js.html',
    'root/data/tweets.js',
    'DATA/TWEETS.JS',
    'data/tweets-part01.js',
    'data/media.zip',
    'data/account.js',
    'data/like-part1.js',
  ])('skips %s', (name) => expect(identifyFile(name)).toBeNull());
  it('binds a tweet filename to its assignment number', () => {
    expect(identifyFile('data/tweets-part2.js')).toEqual({
      category: 'tweets',
      part: 2,
    });
  });
});
it('localizes every code in both languages', () => {
  for (const code of archiveErrorCodes) {
    expect(tr.archive.errors[code].length).toBeGreaterThan(0);
    expect(en.archive.errors[code]).not.toBe(tr.archive.errors[code]);
  }
});
