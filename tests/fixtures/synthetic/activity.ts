import { normalizeArchive } from '../../../src/core/normalization/normalizeArchive';
import { analysisPeriod } from '../../../src/core/normalization/analysisPeriod';
import type {
  PeriodOptions,
  TweetKind,
} from '../../../src/core/normalization/types';
import { projected, sampleTweet } from './normalization';

export type ExamplePost = [id: string, utc: string, kind?: TweetKind];
export function activityDataset(
  posts: ExamplePost[],
  options: PeriodOptions = { timezone: 'UTC' },
) {
  const result = normalizeArchive(projected([sampleTweet()]), {
    timezone: 'UTC',
  });
  if (!result.ok) throw Error(result.code);
  const template = result.data.tweets[0];
  result.data.period = analysisPeriod(options);
  result.data.tweets = posts.map(([id, utc, kind = 'unknown']) => ({
    ...template,
    id,
    timestamp: Date.parse(utc),
    kind,
  }));
  return result.data;
}
