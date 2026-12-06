import { describe, expect, it } from 'vitest';
import { analyzeText } from '../../../src/core/analytics/text';
import { activityDataset } from '../../fixtures/synthetic/activity';

function analyzeTexts(texts: string[]) {
  const archive = activityDataset(
    texts.map((_, index) => [
      String(index + 1),
      `2026-01-${String(index + 1).padStart(2, '0')}T09:00:00Z`,
      'original',
    ]),
  );

  archive.tweets.forEach((tweet, index) => {
    tweet.text = texts[index];
  });

  return analyzeText(archive);
}

function values(report: ReturnType<typeof analyzeText>) {
  return report.wordCloud?.map(({ value }) => value) ?? [];
}

describe('text dictionary integration', () => {
  it('filters Turkish, English, platform and noise dictionary entries', () => {
    const report = analyzeTexts(['ve and http asdf tasarım design']);

    expect(report.totals?.words).toBe(6);
    expect(values(report)).toEqual(['design', 'tasarım']);
  });

  it('keeps meaningful Turkish, English and normalized Unicode words', () => {
    const report = analyzeTexts([
      'şiir tasarım privacy résumé re\u0301sume\u0301 çığ 東京都',
    ]);

    expect(values(report)).toEqual(
      expect.arrayContaining([
        'şiir',
        'tasarım',
        'privacy',
        'résumé',
        'çığ',
        '東京都',
      ]),
    );
    expect(report.words?.find(({ value }) => value === 'résumé')?.count).toBe(
      2,
    );
  });

  it('preserves internet jargon while removing keyboard smashes', () => {
    const report = analyzeTexts([
      'lol lmao fyp pov npc ai ux asdfgh qwerty zxcvbnm sjsjsj fghjkl',
    ]);
    const ranked = values(report);

    expect(ranked).toEqual(
      expect.arrayContaining(['lol', 'lmao', 'fyp', 'pov', 'npc', 'ai', 'ux']),
    );
    expect(ranked).not.toEqual(
      expect.arrayContaining([
        'asdfgh',
        'qwerty',
        'zxcvbnm',
        'sjsjsj',
        'fghjkl',
      ]),
    );
  });

  it('keeps total word counting independent from ranking filters', () => {
    const report = analyzeTexts(['ve and asdf tasarım lol']);

    expect(report.totals?.words).toBe(5);
    expect(values(report)).toEqual(['lol', 'tasarım']);
  });

  it('distinguishes missing text, redacted-only text and observed zeroes', () => {
    const missing = analyzeTexts(['']);
    const redacted = analyzeTexts(['https://example.test @private 12345']);
    const observed = analyzeTexts(['ve and']);

    expect(missing.coverage).toMatchObject({
      eligible: 1,
      measured: 0,
      redactedOnly: 0,
    });
    expect(missing.totals).toBeNull();

    expect(redacted.coverage).toMatchObject({
      eligible: 1,
      measured: 0,
      redactedOnly: 1,
    });
    expect(redacted.totals).toBeNull();

    expect(observed.coverage.measured).toBe(1);
    expect(observed.totals?.words).toBe(2);
    expect(observed.words).toEqual([]);
  });
});

describe('obsession topic analysis', () => {
  it('counts repeated keywords once per post', () => {
    const report = analyzeTexts(['ai ai ai', 'ai ai', 'ai']);

    expect(report.topics.ranking).toEqual([{ id: 'ai', count: 3 }]);
  });

  it('supports multiple topics in one post', () => {
    const report = analyzeTexts(['ai music', 'ai music', 'ai music']);

    expect(report.topics.matchedPosts).toBe(3);
    expect(report.topics.ranking).toEqual([
      { id: 'ai', count: 3 },
      { id: 'music', count: 3 },
    ]);
  });

  it('recognizes Turkish and English keywords', () => {
    const report = analyzeTexts([
      'yapay zekâ',
      'artificial intelligence',
      'AI',
      'müzik',
      'music',
      'şarkı',
    ]);

    expect(report.topics.ranking).toEqual([
      { id: 'ai', count: 3 },
      { id: 'music', count: 3 },
    ]);
  });

  it('excludes URLs and usernames', () => {
    const report = analyzeTexts([
      'hello @spotify https://example.test/ai',
      'hello @spotify https://example.test/ai',
      'hello @spotify https://example.test/ai',
    ]);

    expect(report.topics.matchedPosts).toBe(0);
    expect(report.topics.ranking).toEqual([]);
  });

  it('requires at least three matching posts', () => {
    const report = analyzeTexts(['music', 'music']);

    expect(report.topics.ranking).toEqual([]);
  });

  it('handles empty archives', () => {
    const report = analyzeTexts([]);

    expect(report.topics).toEqual({
      measuredPosts: 0,
      matchedPosts: 0,
      ranking: [],
    });
  });

  it('excludes retweets and posts outside the period', () => {
    const archive = activityDataset([
      ['1', '2026-01-01T09:00:00Z', 'original'],
      ['2', '2026-01-02T09:00:00Z', 'original'],
      ['3', '2026-01-03T09:00:00Z', 'original'],
      ['4', '2026-01-04T09:00:00Z', 'retweet'],
      ['5', '2025-01-01T09:00:00Z', 'original'],
    ]);

    archive.tweets.forEach((tweet) => {
      tweet.text = 'music';
    });

    expect(analyzeText(archive).topics.ranking).toEqual([
      { id: 'music', count: 3 },
    ]);
  });

  it('does not expose raw text in topic results', () => {
    const report = analyzeTexts([
      'music confidentialsample',
      'music confidentialsample',
      'music confidentialsample',
    ]);

    expect(report.topics.ranking).toEqual([{ id: 'music', count: 3 }]);

    expect(JSON.stringify(report.topics)).not.toContain('confidentialsample');
  });
});
