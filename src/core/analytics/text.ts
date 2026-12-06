import type { NormalizedArchive } from '../normalization/types';
import stopwords from './dictionaries/stopwords.json';

const topicRules = {
  ai: /\b(?:ai|llm|gpt|chatgpt|artificial intelligence)\b|yapay zek[âa]/iu,
  technology:
    /\b(?:software|coding|javascript|python|programming|technology|github)\b|yazılım|teknoloji|kodlama/iu,
  music:
    /\b(?:music|spotify|album|song|playlist|concert)\b|müzik|şarkı|albüm|konser/iu,
  cinema:
    /\b(?:movie|movies|cinema|netflix|letterboxd|series)\b|film|sinema|dizi/iu,
  gaming:
    /\b(?:gaming|steam|minecraft|playstation|xbox)\b|video oyun|bilgisayar oyun/iu,
  sports:
    /\b(?:football|basketball|fitness|gym|workout)\b|futbol|basketbol|antrenman|egzersiz/iu,
  career:
    /\b(?:career|job search|interview|internship)\b|iş arayışı|iş ilan|mülakat|kariyer|staj/iu,
  food: /\b(?:coffee|pizza|food|cooking|recipe|chocolate)\b|kahve|yemek|çikolata|tarif/iu,
  books: /\b(?:book|books|reading|novel|literature)\b|kitap|roman|edebiyat/iu,
  travel:
    /\b(?:travel|vacation|holiday|airport|flight)\b|seyahat|tatil|havaalanı/iu,
  fashion: /\b(?:fashion|outfit|style|makeup)\b|moda|kombin|makyaj/iu,
  internet:
    /\b(?:twitter|tiktok|instagram|meme|memes|brainrot)\b|sosyal medya/iu,
} as const;

export type TopicId = keyof typeof topicRules;

const stop = new Set(
  [
    ...stopwords.tr,
    ...stopwords.en,
    ...stopwords.platform,
    ...stopwords.noise,
  ].map(fold),
);

const preserved = new Set(stopwords.preserve.map(fold));

const slang = new Set(
  [
    'lol',
    'lmao',
    'rofl',
    'omg',
    'bruh',
    'tbh',
    'imo',
    'ngl',
    'idk',
    'wtf',
    'kanka',
    'aynen',
    'valla',
    'harbi',
    'abi',
    'aga',
    'aq',
    'amk',
    'mk',
    'lan',
    'oha',
    'cringe',
    'based',
    'slay',
    'delulu',
    'brainrot',
  ].map(fold),
);

// Unrecognized title-case words can be names.
// Retain common neutral sentence starters.
const neutral = new Set([
  ...stop,
  ...slang,
  ...preserved,
  ...'hello good morning night today tomorrow great music coffee merhaba selam günaydın bugün yarın iyi gece kahve müzik'.split(
    ' ',
  ),
]);

const word = /#?[\p{L}][\p{L}\p{M}]*(?:['’][\p{L}\p{M}]+)*/gu;

const segmenter = new Intl.Segmenter('und', {
  granularity: 'grapheme',
});

const emoji = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;

const onlyEmojiParts =
  /^[\p{Extended_Pictographic}\p{Emoji_Component}\uFE0E\uFE0F]+$/u;

function fold(value: string): string {
  return (
    /[çğıöşüÇĞİÖŞÜ]/u.test(value)
      ? value.toLocaleLowerCase('tr')
      : value.toLowerCase()
  )
    .replaceAll('’', "'")
    .normalize('NFC');
}

// Filter stopwords, platform artifacts and keyboard noise.
// Meaningful slang and explicitly preserved terms remain available.
function isNoiseWord(value: string): boolean {
  const token = fold(value);

  if (preserved.has(token) || slang.has(token)) {
    return false;
  }

  if (stop.has(token)) {
    return true;
  }

  const letters = token.replace(/[^\p{L}]/gu, '');
  const characters = Array.from(letters);
  const length = characters.length;

  // Short tokens that are not explicitly preserved.
  if (length < 3) {
    return true;
  }

  // Repeated single characters: aaaaa, eeeee.
  if (/^(\p{L})\1{2,}$/u.test(letters)) {
    return true;
  }

  // Repeated two-character sequences: asasas, sjsjsj.
  if (/^(\p{L}{2})\1{2,}$/u.test(letters)) {
    return true;
  }

  // Repeated three-character sequences.
  if (/^(\p{L}{3})\1{2,}$/u.test(letters)) {
    return true;
  }

  // Common keyboard-smash prefixes.
  if (
    length >= 5 &&
    /^(?:asdf|sdfg|dfgh|qwer|wert|zxcv|xcvb|hjkl|jkl|şlk)/u.test(letters)
  ) {
    return true;
  }

  // Long consonant-only keyboard noise.
  if (length >= 6 && !/[aeıioöuüyâîû]/u.test(letters)) {
    return true;
  }

  // Excessive repeated letters within a token.
  if (/(\p{L})\1{4,}/u.test(letters)) {
    return true;
  }

  // Common keyboard sequences.
  if (
    length >= 5 &&
    /^(?:[asdfghjklş]+|[qwertyuıopğü]+|[zxcvbnmöç]+)$/u.test(letters) &&
    !/[aeıioöuü]/u.test(letters)
  ) {
    return true;
  }

  // HTML entities and platform artifacts.
  if (/^(?:amp|nbsp|quot|apos)$/u.test(token)) {
    return true;
  }

  return false;
}

// A removed chunk breaks phrases.
// No raw excerpt is ever placed in the report.
function filterText(source: string) {
  return source.normalize('NFC').replace(/\S+/gu, (chunk) => {
    const withoutKeycaps = chunk.replace(/[0-9#*]\uFE0F?\u20E3/gu, '');

    if (
      /[@＠/\\\p{N}\p{Bidi_Control}]|[\p{L}\p{N}]\.[\p{L}\p{N}]|::/u.test(
        withoutKeycaps,
      )
    ) {
      return '\u0000';
    }

    return chunk.replace(word, (token) => {
      const bare = token.replace(/^#/, '');

      if (
        bare.length > 64 ||
        (/\p{Lu}/u.test(bare) &&
          /\p{Ll}/u.test(bare) &&
          !neutral.has(fold(bare)))
      ) {
        return '\u0000';
      }

      return token;
    });
  });
}

export interface Frequency {
  value: string;
  count: number;
}

// If cardinality exceeds the budget, discard this ranking
// rather than bias it towards records read first.
class Frequencies {
  private counts: Map<string, number> | null = new Map();

  add(value: string) {
    const counts = this.counts;

    if (!counts) return;

    counts.set(value, (counts.get(value) ?? 0) + 1);

    if (counts.size > 20_000) {
      this.counts = null;
    }
  }

  top(limit: number, minimum = 1): Frequency[] | null {
    if (!this.counts) return null;

    return [...this.counts]
      .filter(([, count]) => count >= minimum)
      .sort(([a, x], [b, y]) => y - x || (a < b ? -1 : a > b ? 1 : 0))
      .slice(0, limit)
      .map(([value, count]) => ({
        value,
        count,
      }));
  }
}

export function analyzeText(
  archive: NormalizedArchive,
  checkpoint?: () => void,
) {
  const terms = new Frequencies();
  const emojis = new Frequencies();
  const phrases = new Frequencies();
  const tags = new Frequencies();
  const slangWords = new Frequencies();

  const topicCounts = new Map<TopicId, number>();
  let topicMatchedPosts = 0;

  const coverage = {
    eligible: 0,
    measured: 0,
    excludedReposts: 0,
    redactedOnly: 0,
  };

  const totals = {
    words: 0,
    characters: 0,
    questions: 0,
    exclamations: 0,
    uppercase: 0,
    casedLetters: 0,
    emojiPosts: 0,
  };

  let longest: {
    id: string;
    timestamp: number;
    characters: number;
  } | null = null;

  const { period } = archive;
  const source = archive.capabilities.sources.tweets;

  checkpoint?.();

  if (source === 'present' || source === 'partial') {
    for (const [index, post] of archive.tweets.entries()) {
      if (index % 32 === 0) {
        checkpoint?.();
      }

      const { timestamp } = post;

      if (
        timestamp === null ||
        !Number.isSafeInteger(timestamp) ||
        timestamp < period.startInclusive ||
        timestamp >= period.endExclusive
      ) {
        continue;
      }

      if (post.kind === 'retweet' || post.estimatedKind === 'retweet') {
        coverage.excludedReposts++;
        continue;
      }

      coverage.eligible++;

      if (!post.text?.trim()) {
        continue;
      }

      const filtered = filterText(post.text);

      const visible = filtered
        .replaceAll('\u0000', ' ')
        .replace(/\s+/gu, ' ')
        .trim();

      if (!visible) {
        coverage.redactedOnly++;
        continue;
      }

      coverage.measured++;

      const topicText = post.text
        .normalize('NFC')
        .toLowerCase()
        .replaceAll('i\u0307', 'i')
        .replace(/https?:\/\/\S+|www\.\S+|[@＠]\S+/gu, ' ');

      let matchedTopic = false;

      for (const id of Object.keys(topicRules) as TopicId[]) {
        if (topicRules[id].test(topicText)) {
          topicCounts.set(id, (topicCounts.get(id) ?? 0) + 1);
          matchedTopic = true;
        }
      }

      if (matchedTopic) {
        topicMatchedPosts++;
      }

      let characters = 0;
      let hasEmoji = false;

      for (const { segment } of segmenter.segment(visible)) {
        if (++characters % 2048 === 0) {
          checkpoint?.();
        }

        if (
          segment.length <= 64 &&
          emoji.test(segment) &&
          onlyEmojiParts.test(segment)
        ) {
          emojis.add(segment);
          hasEmoji = true;
        }
      }

      totals.characters += characters;
      totals.emojiPosts += Number(hasEmoji);

      totals.questions += Number(
        visible.includes('?') || visible.includes('？'),
      );

      totals.exclamations += Number(
        visible.includes('!') || visible.includes('！'),
      );

      for (const ch of visible) {
        if (/\p{Lu}/u.test(ch)) {
          totals.uppercase++;
          totals.casedLetters++;
        } else if (/\p{Ll}/u.test(ch)) {
          totals.casedLetters++;
        }
      }

      let previous = '';
      let end = 0;

      for (const match of filtered.matchAll(word)) {
        const token = fold(match[0]);

        const adjacent =
          previous && /^\s+$/u.test(filtered.slice(end, match.index));

        end = match.index + match[0].length;

        // Preserve the existing hashtag analysis.
        if (token.startsWith('#')) {
          tags.add(token);
          previous = '';
          continue;
        }

        // Keep total word counting independent from rankings.
        totals.words++;

        // Exclude stopwords and meaningless tokens
        // from vocabulary and phrase rankings.
        if (isNoiseWord(token)) {
          previous = '';
          continue;
        }

        terms.add(token);

        if (slang.has(token)) {
          slangWords.add(token);
        }

        if (adjacent) {
          phrases.add(previous + ' ' + token);
        }

        previous = token;
      }

      if (
        !longest ||
        characters > longest.characters ||
        (characters === longest.characters &&
          (timestamp < longest.timestamp ||
            (timestamp === longest.timestamp && post.id < longest.id)))
      ) {
        longest = {
          id: post.id,
          timestamp,
          characters,
        };
      }
    }
  }
  checkpoint?.();

  const measured = coverage.measured;
  const wordCloud = measured ? terms.top(50) : null;

  return {
    coverage,

    topics: {
      measuredPosts: measured,
      matchedPosts: topicMatchedPosts,
      ranking: [...topicCounts.entries()]
        .filter(([, count]) => count >= 3)
        .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
        .slice(0, 4)
        .map(([id, count]) => ({ id, count })),
    },

    totals: measured ? totals : null,

    longest,

    averageLength: measured ? totals.characters / measured : null,

    uppercaseShare: totals.casedLetters
      ? totals.uppercase / totals.casedLetters
      : null,

    words: wordCloud?.slice(0, 10) ?? null,

    wordCloud,

    emojis: measured ? emojis.top(10) : null,

    phrases: measured ? phrases.top(10, 2) : null,

    slang: measured ? slangWords.top(10) : null,

    estimatedHashtags: measured ? tags.top(10) : null,
  };
}

export type TextReport = ReturnType<typeof analyzeText>;
