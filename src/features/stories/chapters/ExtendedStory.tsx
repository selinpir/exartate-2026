import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AnalysisReports } from '../../../workers/archiveWorker.types';

interface Props {
  reports: AnalysisReports;
}

const predictions = {
  midnight_philosopher: {
    tr: {
      title: 'Gece Vardiyasının Yıldızı',
      story:
        '2027 yılında herkes uyurken sen timeline’ın en beklenmedik fikirlerini paylaşacaksın. Gece yarısı başlayan bir düşünce, sabahın konusu olabilir.',
      motto: 'Uyku geçici, timeline kalıcı.',
    },
    en: {
      title: 'The Midnight Star',
      story:
        'In 2027, while everyone sleeps, you will share the timeline’s most unexpected ideas. A midnight thought might become the morning’s conversation.',
      motto: 'Sleep is temporary. The timeline is forever.',
    },
  },

  reply_goblin: {
    tr: {
      title: 'Yanıtların Başkahramanı',
      story:
        '2027 yılında masum bir yanıtla başlayan sohbetler seni internetin hiç beklemediğin köşelerine götürecek. Bir bakmışsın, başkasının tweetinde başrol olmuşsun.',
      motto: 'Bir yanıtla her şey değişebilir.',
    },
    en: {
      title: 'The Reply Protagonist',
      story:
        'In 2027, innocent replies will take you to unexpected corners of the internet. You might become the main character of someone else’s post.',
      motto: 'One reply changes everything.',
    },
  },

  rt_curator: {
    tr: {
      title: 'İnternetin Küratörü',
      story:
        '2027 yılında timeline’ın internetin en ilginç, komik ve unutulmuş parçalarından oluşan kişisel bir sergiye dönüşecek.',
      motto: 'İnternet unutur, ben retweetlerim.',
    },
    en: {
      title: 'The Internet Curator',
      story:
        'In 2027, your timeline will become a personal exhibition of the internet’s funniest, strangest and forgotten moments.',
      motto: 'The internet forgets. I repost.',
    },
  },

  ghost: {
    tr: {
      title: 'Beklenmedik Geri Dönüş',
      story:
        '2027 yılında bazen haftalarca sessiz kalacak, bazen tek bir tweetle bütün sessizliğini bozacak ve timeline’a beklenmedik girişler yapacaksın.',
      motto: 'Az görün, iz bırak.',
    },
    en: {
      title: 'The Unexpected Comeback',
      story:
        'In 2027, you will sometimes disappear for weeks, only to break the silence with an unexpected post and return to the timeline.',
      motto: 'Appear rarely. Leave a mark.',
    },
  },

  chaos_envoy: {
    tr: {
      title: 'Timeline Kaos Teorisi',
      story:
        '2027 yılında en sıradan düşüncelerinden biri beklenmedik bir internet olayına dönüşebilir. Planların değişebilir ama timeline hiçbir zaman sıkıcı olmayacak.',
      motto: 'Kaos da bir içerik stratejisidir.',
    },
    en: {
      title: 'Timeline Chaos Theory',
      story:
        'In 2027, one of your most ordinary thoughts might become an unexpected internet event. Your plans may change, but the timeline will never be boring.',
      motto: 'Chaos is a content strategy.',
    },
  },

  chronicler: {
    tr: {
      title: 'Timeline Otobiyografisi',
      story:
        '2027 yılında günlük hayatının küçük detaylarını, büyük düşüncelerini ve ani duygu değişimlerini timeline’a taşımaya devam edeceksin. Yıl sonunda ortaya istemeden yazılmış bir dijital otobiyografi çıkabilir.',
      motto: 'Yaşadım, düşündüm, tweetledim.',
    },
    en: {
      title: 'The Timeline Autobiography',
      story:
        'In 2027, you will keep documenting everyday details, big thoughts and sudden changes of mood. By the end of the year, you might have written an accidental digital autobiography.',
      motto: 'I lived, I thought, I posted.',
    },
  },
} as const;

function isPredictionPrompt(value: string): value is keyof typeof predictions {
  return Object.prototype.hasOwnProperty.call(predictions, value);
}

export function ExtendedStory({ reports }: Props) {
  const { t, i18n } = useTranslation();

  const tr = i18n.language.startsWith('tr');
  const language = tr ? 'tr' : 'en';
  const locale = tr ? 'tr-TR' : 'en-US';

  const [predictionOpen, setPredictionOpen] = useState(false);

  const { creative } = reports.wrapped;

  const unavailable = t('extended.unavailable');

  const number = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
  });

  const postDate = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: reports.activity.period.timezone,
  });

  const calendarDate = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  });

  const first = creative.museum.find((item) => item.roles.includes('first'));

  const last = creative.museum.find((item) => item.roles.includes('last'));

  const peakHour = creative.bodyClock.peakHour;

  const clockAngle = (((peakHour ?? 0) % 12) * 30 - 90) * (Math.PI / 180);

  const handX = 50 + Math.cos(clockAngle) * 23;
  const handY = 50 + Math.sin(clockAngle) * 23;

  const emojiSignature =
    creative.emojiSignature?.map((item) => item.value) ?? [];

  const busiestDay =
    creative.chaosCalendar?.reduce<{
      date: string;
      count: number;
    } | null>((currentPeak, day) => {
      if (day.count === null) return currentPeak;

      if (!currentPeak || day.count > currentPeak.count) {
        return {
          date: day.date,
          count: day.count,
        };
      }

      return currentPeak;
    }, null) ?? null;

  const prediction = creative.prediction;

  const scenario =
    prediction && isPredictionPrompt(prediction.prompt)
      ? predictions[prediction.prompt][language]
      : null;

  const formatTimestamp = (timestamp: number | undefined) =>
    timestamp === undefined ? unavailable : postDate.format(timestamp);

  return (
    <div className="extended-story">
      <header className="extended-header">
        <div className="chapter-label">BONUS LEVEL // 6-IN-1</div>

        <h1>{t('extended.title')}</h1>

        <p>{t('extended.subtitle')}</p>
      </header>

      <div className="extended-grid">
        <article className="extended-card extended-museum">
          <span className="extended-card-number">01</span>

          <h2>{t('extended.museum.title')}</h2>

          <dl>
            <div>
              <dt>{t('extended.museum.first')}</dt>

              <dd>{formatTimestamp(first?.timestamp)}</dd>
            </div>

            <div>
              <dt>{t('extended.museum.last')}</dt>

              <dd>{formatTimestamp(last?.timestamp)}</dd>
            </div>
          </dl>
        </article>

        <article className="extended-card extended-novel">
          <span className="extended-card-number">02</span>

          <h2>{t('extended.novel.title')}</h2>

          <strong className="extended-big-value">
            {creative.novel.words === null
              ? unavailable
              : number.format(creative.novel.words)}
          </strong>

          <span>{t('extended.novel.words')}</span>

          <p>
            {creative.novel.pages === null
              ? unavailable
              : `${number.format(creative.novel.pages)} ${t('extended.novel.pages')}`}
          </p>
        </article>

        <article className="extended-card extended-clock">
          <span className="extended-card-number">03</span>

          <h2>{t('extended.clock.title')}</h2>

          <div className="extended-clock-layout">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="43" />

              <path d="M50 10v8M90 50h-8M50 90v-8M10 50h8" />

              {peakHour !== null ? (
                <line x1="50" y1="50" x2={handX} y2={handY} />
              ) : null}

              <circle cx="50" cy="50" r="4" />
            </svg>

            <div>
              <strong>
                {peakHour === null
                  ? '—'
                  : `${String(peakHour).padStart(2, '0')}:00`}
              </strong>

              <span>
                {peakHour === null ? unavailable : t('extended.clock.peak')}
              </span>
            </div>
          </div>
        </article>

        <article className="extended-card extended-chaos">
          <span className="extended-card-number">04</span>

          <h2>{t('extended.chaos.title')}</h2>

          {busiestDay ? (
            <>
              <time dateTime={busiestDay.date}>
                {calendarDate.format(new Date(`${busiestDay.date}T12:00:00Z`))}
              </time>

              <strong>{number.format(busiestDay.count)}</strong>

              <span>{t('extended.chaos.posts')}</span>
            </>
          ) : (
            <strong className="extended-unavailable">{unavailable}</strong>
          )}
        </article>

        <article className="extended-card extended-emoji">
          <span className="extended-card-number">05</span>

          <h2>{t('extended.emoji.title')}</h2>

          {emojiSignature.length > 0 ? (
            <div
              className="extended-emoji-row"
              aria-label={emojiSignature.join(' ')}
            >
              {emojiSignature.map((emoji, index) => (
                <span key={`${emoji}-${index}`} aria-hidden="true">
                  {emoji}
                </span>
              ))}
            </div>
          ) : (
            <strong className="extended-unavailable">{unavailable}</strong>
          )}
        </article>

        <article className="extended-card extended-prediction">
          <span className="extended-card-number">06</span>

          <h2>{t('extended.prediction.title')}</h2>

          <p>{scenario?.title ?? unavailable}</p>

          {scenario && (
            <button
              type="button"
              className="prediction-open-button"
              aria-expanded={predictionOpen}
              aria-controls="prediction-scenario"
              onClick={() => setPredictionOpen((previous) => !previous)}
            >
              {predictionOpen
                ? tr
                  ? 'SENARYOYU KAPAT ×'
                  : 'CLOSE SCENARIO ×'
                : tr
                  ? '2027 SENARYONU KEŞFET ↗'
                  : 'EXPLORE YOUR 2027 ↗'}
            </button>
          )}

          <small>{t('extended.prediction.notice')}</small>
        </article>
      </div>

      {predictionOpen && scenario && (
        <section
          id="prediction-scenario"
          className="prediction-scenario"
          aria-labelledby="prediction-scenario-title"
        >
          <header className="prediction-scenario-header">
            <span>2027_SIMULATOR.EXE</span>

            <button
              type="button"
              onClick={() => setPredictionOpen(false)}
              aria-label={tr ? 'Senaryoyu kapat' : 'Close scenario'}
            >
              ×
            </button>
          </header>

          <div className="prediction-scenario-body">
            <span className="prediction-scenario-kicker">
              FICTIONAL TIMELINE // 2027
            </span>

            <h2 id="prediction-scenario-title">{scenario.title}</h2>

            <p className="prediction-scenario-text">{scenario.story}</p>

            <div className="prediction-scenario-motto">
              <small>{tr ? '2027 MOTTON' : 'YOUR 2027 MOTTO'}</small>

              <strong>{scenario.motto}</strong>
            </div>

            <div className="prediction-scenario-stats">
              <div>
                <small>{tr ? '2026 PAYLAŞIM SAYIN' : 'YOUR 2026 POSTS'}</small>

                <strong>
                  {reports.activity.metrics?.total == null
                    ? '—'
                    : number.format(reports.activity.metrics.total)}
                </strong>
              </div>

              <div>
                <small>
                  {tr ? '2026 EN AKTİF SAATİN' : 'YOUR 2026 PEAK HOUR'}
                </small>

                <strong>
                  {peakHour === null
                    ? '—'
                    : `${String(peakHour).padStart(2, '0')}:00`}
                </strong>
              </div>
            </div>

            {emojiSignature.length > 0 && (
              <div className="prediction-scenario-emojis">
                <small>
                  {tr
                    ? '2027 İÇİN EMOJİ İMZAN'
                    : 'YOUR EMOJI SIGNATURE FOR 2027'}
                </small>

                <strong>{emojiSignature.join(' ')}</strong>
              </div>
            )}

            <footer>
              {tr
                ? 'Bu senaryo 2026 paylaşım alışkanlıklarından esinlenen eğlencelik bir kurgudur. Gerçek bir gelecek tahmini değildir.'
                : 'This scenario is playful fiction inspired by your 2026 posting habits. It is not an actual prediction of the future.'}
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
