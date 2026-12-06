import { useTranslation } from 'react-i18next';
import type { AnalysisReports } from '../../../workers/archiveWorker.types';

interface Props {
  reports: AnalysisReports;
}

const characterLabels: Record<string, readonly [string, string]> = {
  ghost: ['Hayalet', 'Ghost'],
  reply_goblin: ['Reply Goblini', 'Reply Goblin'],
  rt_curator: ['RT Küratörü', 'Repost Curator'],
  midnight_philosopher: ['Gece Filozofu', 'Midnight Philosopher'],
  chaos_envoy: ['Kaos Elçisi', 'Chaos Envoy'],
  chronicler: ['Günlükçü', 'Chronicler'],
};

const auraLabels: Record<string, readonly [string, string]> = {
  ghost: ['Hayalet', 'Ghost'],
  observer: ['Gözlemci', 'Observer'],
  familiar_face: ['Tanıdık Yüz', 'Familiar Face'],
  timeline_star: ['Timeline Yıldızı', 'Timeline Star'],
  internet_icon: ['İnternet İkonu', 'Internet Icon'],
};

export function PassportStory({ reports }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');
  const languageIndex = tr ? 0 : 1;

  const { passport } = reports.wrapped.creative;
  const { bingo, text } = reports.wrapped;

  const formatter = new Intl.NumberFormat(tr ? 'tr-TR' : 'en-US');

  const unavailable = tr ? 'Veri yetersiz' : 'Insufficient data';

  function n(value: number | string | null | undefined): string {
    if (value == null) return '—';

    return formatter.format(typeof value === 'string' ? BigInt(value) : value);
  }

  const character = passport.character
    ? (characterLabels[passport.character]?.[languageIndex] ?? unavailable)
    : unavailable;

  const aura = passport.auraLevel
    ? (auraLabels[passport.auraLevel]?.[languageIndex] ?? unavailable)
    : unavailable;

  const emojiSignature =
    text.emojis?.slice(0, 3).map((item) => item.value) ?? [];

  const fields = [
    {
      id: 'citizenship',
      label: tr ? 'Vatandaşlık' : 'Citizenship',
      value: tr ? 'İnternet' : 'Internet',
    },
    {
      id: 'character',
      label: tr ? 'Twitter karakteri' : 'Twitter character',
      value: character,
    },
    {
      id: 'aura',
      label: tr ? 'Aura seviyesi' : 'Aura level',
      value: aura,
    },
    {
      id: 'year',
      label: tr ? 'Dönem' : 'Edition',
      value: String(passport.year),
    },
  ];

  const statistics = [
    {
      id: 'posts',
      label: tr ? 'Paylaşım' : 'Posts',
      value: n(passport.posts),
    },
    {
      id: 'days',
      label: tr ? 'Aktif gün' : 'Active days',
      value: n(passport.activeDays),
    },
    {
      id: 'bingo',
      label: tr ? 'Bingo kutusu' : 'Bingo squares',
      value: `${passport.bingoCompleted}/${bingo.cells.length}`,
    },
    {
      id: 'words',
      label: tr ? 'Kelime' : 'Words',
      value: n(text.totals?.words),
    },
  ];

  return (
    <div className="passport-story">
      <div className="chapter-label passport-chapter">
        INTERNET CITIZENSHIP OFFICE // 2026
      </div>

      <h1 className="passport-heading">
        {tr ? 'İnternet' : 'Internet'}
        <span>{tr ? 'Pasaportun.' : 'Passport.'}</span>
      </h1>

      <p className="passport-intro">
        {tr
          ? 'Bir yıl, binlerce küçük an ve sana ait bir internet hikâyesi.'
          : 'One year, countless little moments, and an internet story of your own.'}
      </p>

      <section className="passport-book">
        <header className="passport-cover-header">
          <span>THE INTERNET REPUBLIC</span>
          <span>TW / {passport.year}</span>
        </header>

        <div className="passport-cover">
          <svg
            viewBox="0 0 160 160"
            className="passport-emblem"
            aria-hidden="true"
            focusable="false"
          >
            <circle
              cx="80"
              cy="80"
              r="66"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="3 5"
            />

            <circle
              cx="80"
              cy="80"
              r="53"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />

            <ellipse
              cx="80"
              cy="80"
              rx="25"
              ry="53"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />

            <ellipse
              cx="80"
              cy="80"
              rx="53"
              ry="25"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />

            <path
              d="M27 80H133 M80 27V133"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />

            <circle
              cx="80"
              cy="80"
              r="23"
              fill="#14171a"
              stroke="currentColor"
              strokeWidth="2"
            />

            <text
              x="80"
              y="89"
              textAnchor="middle"
              fontSize="28"
              fontWeight="bold"
              fontFamily="monospace"
              fill="currentColor"
            >
              @
            </text>

            {[0, 1, 2, 3].map((index) => {
              const angle = (index * Math.PI) / 2;

              return (
                <circle
                  key={index}
                  cx={80 + Math.cos(angle) * 66}
                  cy={80 + Math.sin(angle) * 66}
                  r="3"
                  fill="currentColor"
                />
              );
            })}
          </svg>

          <strong>INTERNET PASSPORT</strong>
          <small>EXARTATE {passport.year}</small>
        </div>

        <div className="passport-document">
          <div className="passport-document-header">
            <span>{tr ? 'DİJİTAL KİMLİK' : 'DIGITAL IDENTITY'}</span>

            <span>TYPE / TW</span>
          </div>

          <div className="passport-identity">
            <div className="passport-avatar" aria-hidden="true">
              <svg viewBox="0 0 100 120" focusable="false">
                <rect width="100" height="120" fill="#e8f5fd" />

                {Array.from({ length: 11 }, (_, index) => (
                  <path
                    key={`vertical-${index}`}
                    d={`M${index * 10} 0V120`}
                    stroke="#1da1f2"
                    strokeWidth="0.4"
                    opacity="0.3"
                  />
                ))}

                {Array.from({ length: 13 }, (_, index) => (
                  <path
                    key={`horizontal-${index}`}
                    d={`M0 ${index * 10}H100`}
                    stroke="#1da1f2"
                    strokeWidth="0.4"
                    opacity="0.3"
                  />
                ))}

                <rect x="30" y="20" width="40" height="45" fill="#14171a" />

                <rect x="20" y="70" width="60" height="35" fill="#14171a" />

                <rect x="10" y="90" width="80" height="20" fill="#14171a" />

                <rect x="38" y="36" width="6" height="8" fill="#c5ff36" />

                <rect x="56" y="36" width="6" height="8" fill="#c5ff36" />

                <path d="M40 54H60" stroke="#c5ff36" strokeWidth="3" />
              </svg>

              <span>ANONYMOUS</span>
            </div>

            <div className="passport-fields">
              {fields.map((field) => (
                <div className="passport-field" key={field.id}>
                  <small>{field.label}</small>
                  <strong>{field.value}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="passport-statistics">
            {statistics.map((stat) => (
              <div key={stat.id} className="passport-stat">
                <small>{stat.label}</small>
                <strong>{stat.value}</strong>
              </div>
            ))}
          </div>

          <div className="passport-signature">
            <small>{tr ? 'EMOJİ İMZAN' : 'YOUR EMOJI SIGNATURE'}</small>

            <strong>
              {emojiSignature.length > 0 ? emojiSignature.join(' ') : '—'}
            </strong>
          </div>

          <div className="passport-machine-lines">
            <span>TWITTER&lt;WRAPPED&lt;2026</span>
            <span>LOCAL&lt;PRIVATE&lt;ANONYMOUS</span>
          </div>
        </div>
      </section>

      <details className="passport-details">
        <summary>
          {tr ? 'Pasaport damgaları ve final' : 'Passport stamps and finale'}
        </summary>

        <section className="passport-stamps">
          <div className="passport-stamp passport-stamp-blue">
            <small>INTERNET</small>
            <strong>{passport.year}</strong>
            <small>EDITION</small>
          </div>

          <div className="passport-stamp passport-stamp-pink">
            <small>TWITTER</small>
            <strong>WRAPPED</strong>
            <small>YEAR IN REVIEW</small>
          </div>

          <div className="passport-stamp passport-stamp-green">
            <small>PRIVACY</small>
            <strong>LOCAL</strong>
            <small>ANALYSIS</small>
          </div>
        </section>

        <section className="passport-finale">
          <small>END OF TRANSMISSION // 2026</small>

          <h2>
            {tr
              ? 'Bir sonraki timeline’da görüşürüz.'
              : 'See you on the next timeline.'}
          </h2>

          <p>
            {tr
              ? 'İnternet değişir. Timeline değişir. Bu yılın hikâyesi ise sana ait.'
              : 'The internet changes. The timeline changes. But this year’s story belongs to you.'}
          </p>

          <div className="passport-final-cursor" aria-hidden="true">
            &gt; EOF_
          </div>
        </section>

        <p className="passport-footnote">
          {tr
            ? 'Bu pasaport eğlence amaçlı dijital bir özettir. Resmî bir kimlik belgesi değildir. Kişisel hesap bilgileri içermez.'
            : 'This passport is a playful digital summary, not an official identity document. It contains no personal account identifiers.'}
        </p>
      </details>
    </div>
  );
}
