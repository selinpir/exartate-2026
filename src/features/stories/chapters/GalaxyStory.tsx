import { useTranslation } from 'react-i18next';
import type { AnalysisReports } from '../../../workers/archiveWorker.types';

interface Props {
  reports: AnalysisReports;
}

export function GalaxyStory({ reports }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');

  const { galaxy } = reports.wrapped.creative;
  const { snapshot } = reports.engagement;

  const formatter = new Intl.NumberFormat(tr ? 'tr-TR' : 'en-US');

  function n(value: number | string | null | undefined): string {
    if (value == null) return '—';

    return formatter.format(typeof value === 'string' ? BigInt(value) : value);
  }

  const edges = [...galaxy.edges]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 12);

  const maxWeight = Math.max(1, ...edges.map((edge) => edge.weight));

  const nodes = edges.map((edge, index) => {
    const angle = (index / edges.length) * Math.PI * 2 - Math.PI / 2;

    const radius = index % 2 === 0 ? 112 : 88;

    return {
      ...edge,
      x: 160 + Math.cos(angle) * radius,
      y: 160 + Math.sin(angle) * radius,
      size: 5 + (edge.weight / maxWeight) * 10,
    };
  });

  const socialStats = [
    {
      id: 'followers',
      symbol: '+',
      label: tr ? 'Takipçilerin' : 'Followers',
      value: snapshot.counts.follower,
      theme: 'blue',
    },
    {
      id: 'following',
      symbol: '@',
      label: tr ? 'Takip ettiklerin' : 'Following',
      value: snapshot.counts.following,
      theme: 'white',
    },
    {
      id: 'blocked',
      symbol: '×',
      label: tr ? 'Engellediklerin' : 'Blocked accounts',
      value: snapshot.counts.block,
      theme: 'pink',
    },
    {
      id: 'muted',
      symbol: '···',
      label: tr ? 'Sessize aldıkların' : 'Muted accounts',
      value: snapshot.counts.mute,
      theme: 'acid',
    },
  ];

  return (
    <div className="galaxy-story">
      <div className="chapter-label galaxy-label">SOCIAL UNIVERSE // 2026</div>

      <h1 className="galaxy-heading">
        Twitter
        <span>{tr ? 'Galaksin.' : 'Galaxy.'}</span>
      </h1>

      <section className="galaxy-window">
        <header className="report-window-header">
          <span>social_universe.exe</span>
          <span aria-hidden="true">□ ×</span>
        </header>

        <div className="galaxy-map">
          <svg
            viewBox="0 0 320 320"
            className="galaxy-visual"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <pattern
                id="galaxy-grid"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M20 0H0V20"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="0.5"
                  opacity="0.08"
                />
              </pattern>
            </defs>

            <rect width="320" height="320" fill="url(#galaxy-grid)" />

            {Array.from({ length: 45 }, (_, index) => (
              <rect
                key={index}
                x={(index * 67 + 17) % 320}
                y={(index * 43 + 31) % 320}
                width={index % 5 === 0 ? 2 : 1}
                height={index % 5 === 0 ? 2 : 1}
                fill="#ffffff"
                opacity={index % 3 === 0 ? 0.65 : 0.2}
              />
            ))}

            {[60, 90, 120, 145].map((radius) => (
              <circle
                key={radius}
                cx="160"
                cy="160"
                r={radius}
                fill="none"
                stroke="#657786"
                strokeWidth="0.8"
                strokeDasharray="3 6"
                opacity="0.65"
              />
            ))}

            <path
              d="M160 10V310 M10 160H310"
              stroke="#657786"
              strokeWidth="0.5"
              opacity="0.4"
            />

            {nodes.map((node) => (
              <line
                key={node.target}
                x1="160"
                y1="160"
                x2={node.x}
                y2={node.y}
                stroke="#1da1f2"
                strokeWidth={0.5 + (node.weight / maxWeight) * 3}
                opacity="0.65"
              />
            ))}

            {nodes.map((node, index) => (
              <g key={node.target}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.size + 5}
                  fill="none"
                  stroke="#1da1f2"
                  strokeWidth="1"
                  opacity="0.3"
                />

                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.size}
                  fill={index === 0 ? '#c5ff36' : '#1da1f2'}
                  stroke="#14171a"
                  strokeWidth="1.5"
                />
              </g>
            ))}

            <circle
              cx="160"
              cy="160"
              r="41"
              fill="none"
              stroke="#c5ff36"
              strokeDasharray="3 4"
            />

            <circle
              cx="160"
              cy="160"
              r="30"
              fill="#c5ff36"
              stroke="#14171a"
              strokeWidth="2"
            />

            <text
              x="160"
              y="170"
              textAnchor="middle"
              fontSize="30"
              fontWeight="bold"
              fontFamily="monospace"
              fill="#14171a"
            >
              @
            </text>

            <text
              x="160"
              y="215"
              textAnchor="middle"
              fontSize="10"
              fontFamily="monospace"
              fill="#c5ff36"
            >
              {tr ? 'SEN' : 'YOU'}
            </text>
          </svg>

          <div className="galaxy-map-caption">
            <span>● {tr ? 'SEN' : 'YOU'}</span>

            <span>{tr ? '● ANONİM HESAPLAR' : '● ANONYMOUS ACCOUNTS'}</span>
          </div>

          {nodes.length === 0 && (
            <p className="galaxy-empty">
              {tr
                ? 'Görselleştirilebilir yanıt bağlantısı bulunamadı.'
                : 'No reply connections available to visualize.'}
            </p>
          )}
        </div>
      </section>

      <div className="galaxy-connections">
        <strong>{n(galaxy.observedTargets)}</strong>

        <span>
          {tr
            ? 'Yanıt verdiğin tespit edilebilen farklı hesap'
            : 'Distinct identifiable accounts you replied to'}
        </span>
      </div>

      <section className="galaxy-social-grid">
        {socialStats.map((item) => (
          <div
            key={item.id}
            className={`galaxy-stat galaxy-stat-${item.theme}`}
          >
            <div className="galaxy-stat-header">
              <span aria-hidden="true">{item.symbol}</span>
              <small>{item.label}</small>
            </div>

            <strong>{n(item.value)}</strong>
          </div>
        ))}
      </section>

      <details className="galaxy-details">
        <summary>
          {tr ? 'Galaksim nasıl oluşturuldu?' : 'How was my galaxy created?'}
        </summary>

        <p>
          {tr
            ? 'Her gezegen, yanıt verdiğin tespit edilebilen anonim bir hesabı temsil eder. Gezegen boyutu yanıt sayısına göre değişir.'
            : 'Each planet represents an anonymous identifiable account you replied to. Planet size reflects the number of replies.'}
        </p>

        <p>
          {tr
            ? 'Görselde en fazla 12 hesap gösterilir. Konumlar dekoratiftir; hesaplar arasındaki ilişkileri veya yakınlığı temsil etmez.'
            : 'The visualization shows up to 12 accounts. Positions are decorative and do not represent relationships or closeness between accounts.'}
        </p>

        <p>
          {tr
            ? 'Tespit edilebilen yanıt bağlantıları:'
            : 'Identifiable reply connections:'}{' '}
          {n(galaxy.identifiedReplies)}
          {' / '}
          {n(galaxy.replyReferences)}
        </p>

        <p>
          {tr
            ? 'Takipçi, takip, engelleme ve sessize alma sayıları arşiv anındaki durumu gösterir; yalnızca 2026 içerisinde gerçekleşen işlemleri göstermez.'
            : 'Follower, following, block and mute counts reflect the archive snapshot, not actions performed exclusively during 2026.'}
        </p>
      </details>

      <p className="galaxy-footnote">
        {tr
          ? 'Kullanıcı adları ve hesap kimlikleri gösterilmez.'
          : 'Usernames and account identifiers are not displayed.'}
      </p>
    </div>
  );
}
