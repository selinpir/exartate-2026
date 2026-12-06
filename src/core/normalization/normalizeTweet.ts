import { isTwitterId } from '../schemas/archiveFields';
import { normalizeDate, normalizeCount } from './values';
import type { NormalizedTweet } from './types';

function classify(
  text: string | null,
  retweeted: unknown,
  quote: string | null,
  reply: boolean,
  invalid: boolean,
): Pick<
  NormalizedTweet,
  'kind' | 'estimatedKind' | 'classificationConfidence'
> {
  if (!invalid) {
    if (quote)
      return {
        kind: 'quote',
        estimatedKind: null,
        classificationConfidence: 'confirmed',
      };
    if (reply)
      return {
        kind: 'reply',
        estimatedKind: null,
        classificationConfidence: 'confirmed',
      };
    if (text && /^RT @[A-Za-z0-9_]{1,15}:/u.test(text))
      return {
        kind: 'unknown',
        estimatedKind: 'retweet',
        classificationConfidence: 'estimated',
      };
    if (retweeted === false && text?.trim() && !/^\s*(?:RT\b|@)/iu.test(text))
      return {
        kind: 'unknown',
        estimatedKind: 'original',
        classificationConfidence: 'estimated',
      };
  }
  return {
    kind: 'unknown',
    estimatedKind: null,
    classificationConfidence: 'unknown',
  };
}

export function normalizeTweet(raw: Record<string, unknown>, id: string) {
  const date = normalizeDate(raw.created_at);
  const like = normalizeCount(raw.favorite_count),
    retweet = normalizeCount(raw.retweet_count);
  let invalidRelation = false;
  function relation(value: unknown, refersToTweet: boolean) {
    if (value == null) return null;
    if (isTwitterId(value) && !(refersToTweet && value === id)) return value;
    invalidRelation = true;
    return null;
  }
  const inReplyToTweetId = relation(raw.in_reply_to_status_id_str, true);
  const inReplyToUserId = relation(raw.in_reply_to_user_id_str, false);
  const quotedTweetId = relation(raw.quoted_status_id_str, true);
  const text =
    typeof raw.full_text === 'string' && raw.full_text.length
      ? raw.full_text
      : null;
  const tweet: NormalizedTweet = {
    id,
    timestamp: date.value,
    text,
    ...classify(
      text,
      raw.retweeted,
      quotedTweetId,
      !!(inReplyToUserId || inReplyToTweetId),
      invalidRelation,
    ),
    inReplyToTweetId,
    inReplyToUserId,
    quotedTweetId,
    retweetedTweetId: null,
    mentions: null,
    hashtags: null,
    metrics: {
      likeCount: like.value,
      retweetCount: retweet.value,
      replyCount: null,
      quoteCount: null,
      impressionCount: null,
    },
  };
  return {
    tweet,
    dateState: date.state,
    likeState: like.state,
    retweetState: retweet.state,
    invalidRelation,
  };
}
