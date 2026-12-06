import { useTranslation } from 'react-i18next';
import type { Story } from '../stories/StoryPlayer';
import type { AnalysisReports } from '../../workers/archiveWorker.types';
import type { ShareFormat } from './pngExport';

export type ShareContent = 'current' | 'summary';

interface Props {
  content: ShareContent;
  format: ShareFormat;
  reports: AnalysisReports;
  story: Story;
}

interface ShareItem {
  label: string;
  value: string;
  note?: string;
}

const characterKeys = {
  ghost: 'sharing.characters.ghost',
  reply_goblin: 'sharing.characters.reply_goblin',
  rt_curator: 'sharing.characters.rt_curator',
  midnight_philosopher: 'sharing.characters.midnight_philosopher',
  chaos_envoy: 'sharing.characters.chaos_envoy',
  chronicler: 'sharing.characters.chronicler',
} as const;

const auraKeys = {
  ghost: 'sharing.auras.ghost',
  observer: 'sharing.auras.observer',
  familiar_face: 'sharing.auras.familiar_face',
  timeline_star: 'sharing.auras.timeline_star',
  internet_icon: 'sharing.auras.internet_icon',
} as const;

const reportSubjectKeys = {
  activity: 'sharing.reportSubjects.activity',
  streak: 'sharing.reportSubjects.streak',
  engagement: 'sharing.reportSubjects.engagement',
} as const;

const awardKeys = {
  streak_keeper: 'sharing.awards.streak_keeper',
  encore: 'sharing.awards.encore',
  emoji_ink: 'sharing.awards.emoji_ink',
} as const;

function hasKey<T extends object>(
  value: string,
  record: T,
): value is Extract<keyof T, string> {
  return value in record;
}

export function ShareCard({ content, format, reports, story }: Props) {
  const { t, i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');
  const locale = tr ? 'tr-TR' : 'en-US';
  const numbers = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const unavailable = t('sharing.unavailable');
  const { metrics } = reports.activity;
  const { engagement, wrapped } = reports;

  const formatValue = (value: number | string | null | undefined) => {
    if (value === null || value === undefined) return unavailable;
    return numbers.format(typeof value === 'string' ? BigInt(value) : value);
  };

  const character = wrapped.dna.character;
  const characterLabel =
    character && hasKey(character, characterKeys)
      ? t(characterKeys[character])
      : unavailable;
  const auraLevel = wrapped.aura.level;
  const auraLabel =
    auraLevel && hasKey(auraLevel, auraKeys)
      ? t(auraKeys[auraLevel])
      : unavailable;
  const emojis = wrapped.creative.emojiSignature?.map((item) => item.value);
  const emojiLabel = emojis?.length ? emojis.join(' ') : unavailable;
  const activeMonth = metrics?.peak.month
    ? new Intl.DateTimeFormat(locale, {
        month: 'long',
        timeZone: 'UTC',
      }).format(new Date(Date.UTC(2026, metrics.peak.month - 1, 1)))
    : unavailable;

  const summaryItems: ShareItem[] = [
    {
      label: t('sharing.labels.totalPosts'),
      value: formatValue(metrics?.total),
    },
    {
      label: t('sharing.labels.activeDays'),
      value: formatValue(metrics?.activeDays),
    },
    {
      label: t('sharing.labels.dailyAverage'),
      value: formatValue(metrics?.perCalendarDay),
      note: t('sharing.scope.dailyAverage'),
    },
    { label: t('sharing.labels.activeMonth'), value: activeMonth },
    {
      label: t('sharing.labels.totalLikes'),
      value: formatValue(engagement.totalLikes),
      note: t('sharing.scope.measured', {
        measured: engagement.coverage.withLikes,
        eligible: engagement.coverage.eligible,
      }),
    },
    {
      label: t('sharing.labels.totalRetweets'),
      value: formatValue(engagement.totalRetweets),
      note: t('sharing.scope.measured', {
        measured: engagement.coverage.withRetweets,
        eligible: engagement.coverage.eligible,
      }),
    },
    { label: t('sharing.labels.dna'), value: characterLabel },
    {
      label: t('sharing.labels.aura'),
      value:
        wrapped.aura.score === null
          ? auraLabel
          : `${auraLabel} · ${formatValue(wrapped.aura.score)}/100`,
    },
    {
      label: t('sharing.labels.bingo'),
      value: `${wrapped.bingo.completed}/${wrapped.bingo.cells.length}`,
      note:
        wrapped.bingo.unknown > 0
          ? t('sharing.scope.unknownBingo', { count: wrapped.bingo.unknown })
          : undefined,
    },
    { label: t('sharing.labels.emoji'), value: emojiLabel },
  ];

  const storyItems = currentStoryItems(story.id, reports, {
    t,
    formatValue,
    unavailable,
    characterLabel,
    auraLabel,
    emojiLabel,
    activeMonth,
    locale,
  });
  const items = content === 'summary' ? summaryItems : storyItems;
  const title =
    content === 'summary'
      ? t('sharing.summaryTitle')
      : tr
        ? story.title.tr
        : story.title.en;

  return (
    <article
      className={`share-card share-card--${format} share-card--${content}`}
      data-share-export-surface
      data-share-story={content === 'summary' ? 'summary' : story.id}
    >
      <header className="share-card-header">
        <span>EXARTATE 2026</span>
        <span>{content === 'summary' ? 'ALL.STATS' : 'STORY.MODE'}</span>
      </header>

      <div className="share-card-title-block">
        <span className="share-card-kicker">
          {content === 'summary'
            ? t('sharing.summaryKicker')
            : t('sharing.storyKicker')}
        </span>
        <h1>{title}</h1>
        <div className="share-card-pixel-mark" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>

      <div className="share-card-items">
        {items.map((item, index) => (
          <section className="share-card-item" key={`${item.label}-${index}`}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            {item.note ? <small>{item.note}</small> : null}
          </section>
        ))}
      </div>

      <footer className="share-card-footer">
        <strong>@exartate</strong>
        <span>{t('sharing.independent')}</span>
      </footer>
    </article>
  );
}

interface StoryItemContext {
  t: ReturnType<typeof useTranslation>['t'];
  formatValue: (value: number | string | null | undefined) => string;
  unavailable: string;
  characterLabel: string;
  auraLabel: string;
  emojiLabel: string;
  activeMonth: string;
  locale: string;
}

function currentStoryItems(
  storyId: string,
  reports: AnalysisReports,
  context: StoryItemContext,
): ShareItem[] {
  const { t, formatValue, unavailable } = context;
  const { metrics } = reports.activity;
  const { wrapped } = reports;
  const { creative, text } = wrapped;
  const base = [
    {
      label: t('sharing.labels.totalPosts'),
      value: formatValue(metrics?.total),
    },
    {
      label: t('sharing.labels.activeDays'),
      value: formatValue(metrics?.activeDays),
    },
  ];

  switch (storyId) {
    case 'intro':
      return [
        { label: t('sharing.labels.edition'), value: '2026' },
        ...base,
        { label: t('sharing.labels.privacy'), value: t('sharing.localOnly') },
      ];
    case 'report-card':
      return [
        ...base,
        {
          label: t('sharing.labels.dailyAverage'),
          value: formatValue(metrics?.perCalendarDay),
          note: t('sharing.scope.dailyAverage'),
        },
        {
          label: t('sharing.labels.longestStreak'),
          value: formatValue(metrics?.longestStreak?.days),
        },
        {
          label: t('sharing.labels.totalLikes'),
          value: formatValue(reports.engagement.totalLikes),
          note: t('sharing.scope.measured', {
            measured: reports.engagement.coverage.withLikes,
            eligible: reports.engagement.coverage.eligible,
          }),
        },
        {
          label: t('sharing.labels.totalRetweets'),
          value: formatValue(reports.engagement.totalRetweets),
          note: t('sharing.scope.measured', {
            measured: reports.engagement.coverage.withRetweets,
            eligible: reports.engagement.coverage.eligible,
          }),
        },
      ];
    case 'eras':
      return [
        { label: t('sharing.labels.activeMonth'), value: context.activeMonth },
        ...base,
        {
          label: t('sharing.labels.longestStreak'),
          value: formatValue(metrics?.longestStreak?.days),
        },
      ];
    case 'vocabulary':
      return [
        {
          label: t('sharing.labels.topWords'),
          value:
            text.words
              ?.slice(0, 5)
              .map((item) => item.value)
              .join(' · ') || unavailable,
        },
        {
          label: t('sharing.labels.totalWords'),
          value: formatValue(text.totals?.words),
        },
        { label: t('sharing.labels.emoji'), value: context.emojiLabel },
      ];
    case 'dna':
      return [
        { label: t('sharing.labels.dna'), value: context.characterLabel },
        {
          label: t('sharing.labels.peakHour'),
          value:
            wrapped.dna.peakHour === null
              ? unavailable
              : `${String(wrapped.dna.peakHour).padStart(2, '0')}:00`,
        },
        ...base,
      ];
    case 'twitter-aura':
      return [
        { label: t('sharing.labels.aura'), value: context.auraLabel },
        {
          label: t('sharing.labels.score'),
          value:
            wrapped.aura.score === null
              ? unavailable
              : `${formatValue(wrapped.aura.score)}/100`,
        },
        ...(
          Object.entries(wrapped.aura.components) as [
            keyof typeof reportSubjectKeys,
            number | null,
          ][]
        ).map(([key, value]) => ({
          label: t(reportSubjectKeys[key]),
          value: value === null ? unavailable : `${formatValue(value)}/100`,
        })),
      ];
    case 'galaxy':
      return [
        {
          label: t('sharing.labels.replyTargets'),
          value: formatValue(creative.galaxy.observedTargets),
        },
        {
          label: t('sharing.labels.connections'),
          value: formatValue(creative.galaxy.edges.length),
        },
        {
          label: t('sharing.labels.replyCoverage'),
          value: `${formatValue(creative.galaxy.identifiedReplies)} / ${formatValue(
            creative.galaxy.replyReferences,
          )}`,
        },
      ];
    case 'awards':
      return creative.awards.length
        ? creative.awards.map((award) => ({
            label: t(awardKeys[award.id]),
            value: formatValue(award.value),
          }))
        : [{ label: t('sharing.labels.awards'), value: unavailable }];
    case 'bingo':
      return [
        {
          label: t('sharing.labels.completedSquares'),
          value: `${wrapped.bingo.completed}/${wrapped.bingo.cells.length}`,
        },
        {
          label: t('sharing.labels.completedLines'),
          value: formatValue(wrapped.bingo.completedLines),
        },
        {
          label: t('sharing.labels.unknown'),
          value: formatValue(wrapped.bingo.unknown),
        },
      ];
    case 'passport':
      return [
        { label: t('sharing.labels.dna'), value: context.characterLabel },
        { label: t('sharing.labels.aura'), value: context.auraLabel },
        ...base,
        { label: t('sharing.labels.emoji'), value: context.emojiLabel },
      ];
    case 'extended': {
      const first = creative.museum.find((item) =>
        item.roles.includes('first'),
      );
      const last = creative.museum.find((item) => item.roles.includes('last'));
      const date = new Intl.DateTimeFormat(context.locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: reports.activity.period.timezone,
      });
      return [
        {
          label: t('sharing.labels.firstPost'),
          value: first ? date.format(first.timestamp) : unavailable,
        },
        {
          label: t('sharing.labels.lastPost'),
          value: last ? date.format(last.timestamp) : unavailable,
        },
        {
          label: t('sharing.labels.totalWords'),
          value: formatValue(creative.novel.words),
        },
        { label: t('sharing.labels.emoji'), value: context.emojiLabel },
      ];
    }
    default:
      return base;
  }
}
