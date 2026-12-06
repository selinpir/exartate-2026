import { zipSync, strToU8 } from 'fflate';

export function syntheticArchive(): Blob {
  const data = (name: string, rows: unknown[]) =>
    strToU8('window.YTD.' + name + '.part0 = ' + JSON.stringify(rows) + ';');
  return new Blob([
    zipSync({
      'data/tweets.js': data('tweets', [
        {
          tweet: {
            id_str: '101',
            full_text: 'Günaydın! kahve molası ☕ #kahve',
            created_at: 'Mon Jan 05 09:00:00 +0000 2026',
            favorite_count: '7',
            retweet_count: '2',
          },
        },
        {
          tweet: {
            id_str: '102',
            full_text: 'kahve molası mı kanka? ☕',
            created_at: 'Wed Jan 07 14:00:00 +0000 2026',
            favorite_count: '3',
            in_reply_to_user_id_str: '7001',
          },
        },
        {
          tweet: {
            id_str: '103',
            full_text: 'good morning! music 🎶 #music',
            created_at: 'Mon Feb 02 15:00:00 +0000 2026',
            quoted_status_id_str: '88',
            favorite_count: '0',
            retweet_count: '4',
          },
        },
      ]),
      'data/follower.js': data('follower', [
        { follower: { accountId: '7002' } },
      ]),
      'data/mute.js': data('mute', []),
    }),
  ]);
}
