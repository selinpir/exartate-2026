import { useTranslation } from 'react-i18next';
import type { AnalysisReports } from '../../../workers/archiveWorker.types';

interface Props {
  reports: AnalysisReports;
}

const cellLabels = {
  three_posts: ['500 paylaşım', '500 posts'],

  three_days: ['100 aktif gün', '100 active days'],

  weekend_post: ['50 hafta sonu tweeti', '50 weekend posts'],

  night_post: ['25 gece tweeti', '25 night posts'],

  three_day_streak: ['15 günlük seri', '15-day streak'],

  busy_day: ['Bir günde 25 tweet', '25 posts in one day'],

  two_months: ['10 farklı ayda tweet', 'Posts in 10 months'],

  morning_post: ['50 sabah tweeti', '50 morning posts'],

  reply_post: ['100 yanıt', '100 replies'],

  quote_post: ['25 alıntı tweet', '25 quote posts'],

  two_targets: ['30 farklı hesaba yanıt', 'Replies to 30 accounts'],

  five_likes: ['Bir tweette 100 beğeni', '100 likes on one post'],

  reposted_once: ['Bir tweette 20 RT', '20 reposts on one post'],

  question_post: ['50 soru işaretli tweet', '50 posts with questions'],

  emoji_post: ['100 emojili tweet', '100 posts with emojis'],

  exclamation_post: ['50 ünlemli tweet', '50 posts with exclamations'],
} as const;

export function BingoStory({ reports }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');
  const languageIndex = tr ? 0 : 1;

  const { bingo } = reports.wrapped;

  const total = bingo.cells.length;
  const completed = bingo.completed;
  const unknown = bingo.unknown;
  const completedLines = bingo.completedLines;

  const formatter = new Intl.NumberFormat(tr ? 'tr-TR' : 'en-US', {
    maximumFractionDigits: 1,
  });

  const winningCells = new Set<number>();

  for (const line of bingo.lines) {
    if (line.state !== 'met') continue;

    for (let i = 0; i < bingo.size; i++) {
      if (line.direction === 'row') {
        winningCells.add(line.index * bingo.size + i);
      } else if (line.direction === 'column') {
        winningCells.add(i * bingo.size + line.index);
      } else {
        winningCells.add(
          line.index === 0 ? i * (bingo.size + 1) : (i + 1) * (bingo.size - 1),
        );
      }
    }
  }

  const stateLabels = {
    met: tr ? 'Tamamlandı' : 'Completed',
    unmet: tr ? 'Gözlenmedi' : 'Not observed',
    unavailable: tr ? 'Veri yetersiz' : 'Insufficient data',
  };

  const symbols = {
    met: '✓',
    unmet: '·',
    unavailable: '?',
  };

  const headline =
    completed === total
      ? tr
        ? 'FULL BINGO!'
        : 'FULL BINGO!'
      : completedLines > 0
        ? 'BINGO!'
        : tr
          ? 'Timeline Karnavalı'
          : 'Timeline Carnival';

  return (
    <div className="bingo-story">
      <div className="chapter-label">INTERNET GAME CLUB // 2026</div>

      <h1 className="bingo-heading">
        Twitter
        <span>Bingo.</span>
      </h1>

      <p className="bingo-description">
        {tr
          ? 'Bir yıl boyunca timeline’da neler yaptın? Kutular senin yerine arşivin tarafından işaretlendi.'
          : 'What did you do on the timeline this year? Your archive marked the squares for you.'}
      </p>

      <section className="bingo-window">
        <header className="report-window-header">
          <span>twitter_bingo.exe</span>
          <span aria-hidden="true">□ ×</span>
        </header>

        <div className="bingo-window-body">
          <div className="bingo-board-title">
            {'BINGO'.split('').map((letter, index) => (
              <span key={index}>{letter}</span>
            ))}
          </div>

          <div
            className="bingo-board"
            aria-label={tr ? 'Bingo tahtası' : 'Bingo board'}
          >
            {bingo.cells.map((cell, index) => {
              const label = cellLabels[cell.id][languageIndex];

              return (
                <div
                  key={cell.id}
                  className={[
                    'bingo-cell',
                    `bingo-cell-${cell.state}`,
                    winningCells.has(index) ? 'bingo-cell-winning' : '',
                  ].join(' ')}
                  aria-label={`${label}: ${stateLabels[cell.state]}`}
                >
                  <span className="bingo-cell-number">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <span className="bingo-cell-symbol" aria-hidden="true">
                    {symbols[cell.state]}
                  </span>

                  <strong className="bingo-cell-label">{label}</strong>
                </div>
              );
            })}
          </div>

          <div className="bingo-board-footer">
            <span>2026 EDITION</span>
            <span>4 × 4</span>
          </div>
        </div>
      </section>

      <details className="bingo-details">
        <summary>
          {tr ? 'Bingo sonuçları ve detayları' : 'Bingo results and details'}
        </summary>

        <div className="bingo-result-stamp">
          <strong>{headline}</strong>

          <small>
            {completedLines > 0
              ? tr
                ? `${completedLines} TAMAMLANAN ÇİZGİ`
                : `${completedLines} COMPLETED LINES`
              : tr
                ? 'HENÜZ TAMAMLANAN ÇİZGİ YOK'
                : 'NO COMPLETED LINES YET'}
          </small>
        </div>

        <div className="bingo-stats">
          <div className="bingo-stat">
            <strong>
              {completed}/{total}
            </strong>
            <small>{tr ? 'Tamamlanan kutu' : 'Completed squares'}</small>
          </div>

          <div className="bingo-stat">
            <strong>
              {completedLines}/{bingo.lines.length}
            </strong>
            <small>{tr ? 'Bingo çizgisi' : 'Bingo lines'}</small>
          </div>

          <div className="bingo-stat">
            <strong>{unknown}</strong>
            <small>{tr ? 'Verisi yetersiz' : 'Insufficient data'}</small>
          </div>
        </div>

        <div className="bingo-legend">
          {(['met', 'unmet', 'unavailable'] as const).map((state) => (
            <div key={state}>
              <span
                className={`bingo-legend-symbol bingo-cell-${state}`}
                aria-hidden="true"
              >
                {symbols[state]}
              </span>

              <small>{stateLabels[state]}</small>
            </div>
          ))}
        </div>

        <div className="bingo-detail-list">
          {bingo.cells.map((cell) => (
            <div className="bingo-detail-row" key={cell.id}>
              <div>
                <strong>{cellLabels[cell.id][languageIndex]}</strong>

                <small>{stateLabels[cell.state]}</small>
              </div>

              <span>
                {cell.value == null ? '—' : formatter.format(cell.value)}
                {' / '}
                {formatter.format(cell.threshold)}
              </span>
            </div>
          ))}
        </div>
      </details>

      <p className="bingo-footnote">
        {tr
          ? 'Her satır, sütun ve çapraz dört kutudan oluşur. Sonuçlar arşivde gözlemlenebilen davranışlara dayanır.'
          : 'Each row, column and diagonal contains four squares. Results reflect observable behavior in your archive.'}
      </p>
    </div>
  );
}
