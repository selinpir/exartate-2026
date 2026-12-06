import { useTranslation } from 'react-i18next';
import type { AnalysisReports } from '../../../workers/archiveWorker.types';

interface Props {
  reports: AnalysisReports;
}

export function AwardsStory({ reports }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');
  const locale = tr ? 'tr-TR' : 'en-US';

  const { engagement, activity, wrapped } = reports;

  const formatter = new Intl.NumberFormat(locale);

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeZone: activity.period.timezone,
  });

  function n(value: number | string | null | undefined): string {
    if (value == null) return '—';

    return formatter.format(typeof value === 'string' ? BigInt(value) : value);
  }

  const awards = [
    {
      id: 'viral',
      symbol: '★',
      title: tr ? 'Yılın Viral Paylaşımı' : 'Viral Post of the Year',
      description: tr
        ? 'Viral paylaşım ölçütünde öne çıkan gönderin.'
        : 'Your standout post based on the viral-post metric.',
      post: engagement.viral,
      theme: 'gold',
    },
    {
      id: 'liked',
      symbol: '♥',
      title: tr ? 'Timeline’ın Favorisi' : 'Timeline Favorite',
      description: tr
        ? 'En çok beğeni alan paylaşımın.'
        : 'Your most liked post.',
      post: engagement.topLiked,
      theme: 'pink',
    },
    {
      id: 'retweeted',
      symbol: '⇄',
      title: tr ? 'Yılın Yankısı' : 'Echo of the Year',
      description: tr
        ? 'En çok retweet alan paylaşımın.'
        : 'Your most retweeted post.',
      post: engagement.topRetweeted,
      theme: 'green',
    },
    {
      id: 'engagement',
      symbol: '✦',
      title: tr ? 'Etkileşim Şampiyonu' : 'Engagement Champion',
      description: tr
        ? 'Toplam ölçülebilir etkileşimi en yüksek paylaşımın.'
        : 'Your post with the highest measurable engagement.',
      post: engagement.topEngagement,
      theme: 'blue',
    },
  ];

  const achievementLabels = {
    streak_keeper: {
      symbol: '∞',
      tr: 'Timeline Müdavimi',
      en: 'Timeline Regular',
      unitTr: 'günlük seri',
      unitEn: 'day streak',
    },
    encore: {
      symbol: '★',
      tr: 'Yılın Yankı Ödülü',
      en: 'Encore Award',
      unitTr: 'viral paylaşım skoru',
      unitEn: 'viral post score',
    },
    emoji_ink: {
      symbol: '☺',
      tr: 'Emoji Ustası',
      en: 'Emoji Master',
      unitTr: 'emojili paylaşım',
      unitEn: 'posts with emojis',
    },
  };

  const availableAwards = awards.filter((award) => award.post !== null);

  return (
    <div className="awards-story">
      <div className="chapter-label">TIMELINE AWARDS // 2026</div>

      <h1 className="awards-heading">
        Twitter
        <span>{tr ? 'Ödüllerin.' : 'Awards.'}</span>
      </h1>

      <div className="awards-ticket">
        <span>ADMIT ONE</span>
        <strong>2026</strong>
        <span>THE TIMELINE AWARDS</span>
      </div>

      <div className="awards-trophy" aria-hidden="true">
        <svg
          viewBox="0 0 240 180"
          className="awards-trophy-svg"
          focusable="false"
        >
          {Array.from({ length: 24 }, (_, index) => {
            const angle = (index * Math.PI) / 12;

            return (
              <line
                key={index}
                x1={120 + 66 * Math.cos(angle)}
                y1={78 + 66 * Math.sin(angle)}
                x2={120 + 82 * Math.cos(angle)}
                y2={78 + 82 * Math.sin(angle)}
                stroke="#14171a"
                strokeWidth="1.5"
              />
            );
          })}

          <path
            d="M72 30H42V61Q42 94 83 94"
            fill="none"
            stroke="#14171a"
            strokeWidth="12"
          />

          <path
            d="M168 30H198V61Q198 94 157 94"
            fill="none"
            stroke="#14171a"
            strokeWidth="12"
          />

          <path
            d="M72 30H42V61Q42 94 83 94"
            fill="none"
            stroke="#ffd84d"
            strokeWidth="7"
          />

          <path
            d="M168 30H198V61Q198 94 157 94"
            fill="none"
            stroke="#ffd84d"
            strokeWidth="7"
          />

          <path
            d="M68 18H172V59Q172 114 120 120Q68 114 68 59Z"
            fill="#ffd84d"
            stroke="#14171a"
            strokeWidth="3"
          />

          <path
            d="M120 35L129 55L151 57L135 72L139 94L120 83L101 94L105 72L89 57L111 55Z"
            fill="#ffffff"
            stroke="#14171a"
            strokeWidth="2"
          />

          <rect
            x="109"
            y="118"
            width="22"
            height="23"
            fill="#ffd84d"
            stroke="#14171a"
            strokeWidth="3"
          />

          <rect
            x="87"
            y="141"
            width="66"
            height="12"
            fill="#ffd84d"
            stroke="#14171a"
            strokeWidth="3"
          />

          <rect x="73" y="153" width="94" height="22" fill="#14171a" />

          <text
            x="120"
            y="168"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="11"
            fontWeight="bold"
            fill="#c5ff36"
          >
            WRAPPED 26
          </text>
        </svg>
      </div>

      {availableAwards.length === 0 && (
        <p className="awards-empty">
          {tr
            ? 'Paylaşım ödüllerini belirlemek için yeterli etkileşim verisi bulunamadı.'
            : 'There is not enough engagement data to determine your post awards.'}
        </p>
      )}

      <section className="awards-list">
        {availableAwards.map((award) => {
          const post = award.post;

          if (!post) return null;

          return (
            <article
              key={award.id}
              className={`award-card award-${award.theme}`}
            >
              <header className="award-card-header">
                <span className="award-symbol" aria-hidden="true">
                  {award.symbol}
                </span>

                <div>
                  <small>{tr ? '2026 ÖDÜLLERİ' : '2026 AWARDS'}</small>

                  <h2>{award.title}</h2>
                </div>
              </header>

              <p>{award.description}</p>

              <div className="award-score">
                <strong>{n(post.score)}</strong>

                <small>
                  {award.id === 'liked'
                    ? tr
                      ? 'BEĞENİ'
                      : 'LIKES'
                    : award.id === 'retweeted'
                      ? tr
                        ? 'RETWEET'
                        : 'RETWEETS'
                      : tr
                        ? 'SKOR'
                        : 'SCORE'}
                </small>
              </div>

              <footer className="award-card-footer">
                <time dateTime={new Date(post.timestamp).toISOString()}>
                  {dateFormatter.format(post.timestamp)}
                </time>
              </footer>
            </article>
          );
        })}
      </section>

      <details className="awards-details">
        <summary>
          {tr
            ? 'Onur listesi ve ödül detayları'
            : 'Hall of fame and award details'}
        </summary>

        {wrapped.creative.awards.length > 0 && (
          <section className="awards-achievements">
            <h2 className="achievements-heading">
              {tr ? 'Onur Listesi' : 'Hall of Fame'}
            </h2>

            <div className="achievements-list">
              {wrapped.creative.awards.map((award) => {
                const label = achievementLabels[award.id];

                return (
                  <div className="achievement-item" key={award.id}>
                    <div className="achievement-icon" aria-hidden="true">
                      {label.symbol}
                    </div>

                    <div className="achievement-content">
                      <strong>{tr ? label.tr : label.en}</strong>

                      <small>
                        {n(award.value)} {tr ? label.unitTr : label.unitEn}
                      </small>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <p>
          {tr
            ? 'Ödüller yalnızca arşivinde bulunan ölçülebilir veriler üzerinden hesaplanır. Aynı paylaşım birden fazla ödül kazanabilir.'
            : 'Awards are calculated using measurable data available in your archive. A single post may win multiple awards.'}
        </p>

        <p>
          {tr
            ? 'Görüntülenme ve yorum sayıları gibi arşivde bulunmayan metrikler tahmin edilmez.'
            : 'Unavailable metrics such as impressions and reply counts are not estimated.'}
        </p>
      </details>

      <p className="awards-footnote">
        {tr
          ? 'Etkileşimler arşiv oluşturulduğundaki değerleri yansıtır.'
          : 'Engagement reflects values recorded when the archive was generated.'}
      </p>
    </div>
  );
}
