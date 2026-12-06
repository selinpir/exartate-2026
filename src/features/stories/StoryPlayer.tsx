import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import type { AnalysisReports } from '../../workers/archiveWorker.types';
import { SharePanel } from '../sharing/SharePanel';
import './stories.css';

export interface Story {
  id: string;
  title: {
    tr: string;
    en: string;
  };
  theme?: 'blue' | 'light' | 'dark' | 'acid' | 'white';
  content: ReactNode;
}

interface Props {
  reports: AnalysisReports;
  stories: Story[];
  onExit: () => void;
  onExtended?: () => void;
}

export function StoryPlayer({ reports, stories, onExit, onExtended }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');

  const [index, setIndex] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const [visited, setVisited] = useState<Set<number>>(() => new Set([0]));

  const shareButtonRef = useRef<HTMLButtonElement>(null);
  const restoreShareFocus = useRef(false);

  const touchStart = useRef<{
    x: number;
    y: number;
  } | null>(null);

  const total = stories.length;
  const story = stories[index];

  function goTo(next: number) {
    if (shareOpen || next < 0 || next >= total) {
      return;
    }

    setIndex(next);

    setVisited((previous) => new Set([...previous, next]));

    setMenuOpen(false);
    setShareOpen(false);
  }

  function openSharePanel() {
    touchStart.current = null;
    setMenuOpen(false);
    setShareOpen(true);
  }

  function closeSharePanel() {
    restoreShareFocus.current = true;
    setShareOpen(false);
  }

  useEffect(() => {
    if (!shareOpen && restoreShareFocus.current) {
      restoreShareFocus.current = false;
      shareButtonRef.current?.focus();
    }
  }, [shareOpen]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (shareOpen) return;

      const target = event.target;

      if (event.key === 'Escape') {
        setMenuOpen(false);
        return;
      }

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ['A', 'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'SUMMARY'].includes(
            target.tagName,
          ) ||
          target.closest('[role="button"]'))
      ) {
        return;
      }

      let next = index;

      if (event.key === 'ArrowRight') {
        next++;
      } else if (event.key === 'ArrowLeft') {
        next--;
      } else {
        return;
      }

      if (next >= 0 && next < total) {
        event.preventDefault();

        setIndex(next);

        setVisited((previous) => new Set([...previous, next]));

        setMenuOpen(false);
      }
    }

    window.addEventListener('keydown', handleKey);

    return () => {
      window.removeEventListener('keydown', handleKey);
    };
  }, [index, total, shareOpen]);

  if (!story) return null;

  function renderNavigation() {
    return (
      <nav aria-label={tr ? 'Hikâyeler' : 'Stories'}>
        {stories.map((item, position) => (
          <button
            key={item.id}
            type="button"
            className={`story-index-item ${
              position === index ? 'is-current' : ''
            }`}
            aria-current={position === index ? 'step' : undefined}
            onClick={() => goTo(position)}
            disabled={shareOpen}
          >
            <span className="story-index-number">
              {String(position + 1).padStart(2, '0')}
            </span>

            <span>{tr ? item.title.tr : item.title.en}</span>

            {visited.has(position) && (
              <span className="story-visited" aria-hidden="true">
                ✓
              </span>
            )}
          </button>
        ))}
      </nav>
    );
  }

  return (
    <main className="wrapped-home story-player">
      <header className="retro-header" inert={shareOpen}>
        <span className="brand">@exartate</span>

        <div className="story-header-actions">
          <LanguageSwitcher />

          <button
            type="button"
            className="story-exit"
            onClick={onExit}
            aria-label={tr ? 'Wrapped’dan çık' : 'Exit Wrapped'}
          >
            ×
          </button>
        </div>
      </header>

      <div className="story-layout">
        <aside className="story-sidebar" inert={shareOpen}>
          <div className="story-sidebar-title">
            {tr ? 'SENİN 2026 YILIN' : 'YOUR 2026'}
          </div>

          {renderNavigation()}
        </aside>

        <section className="story-main">
          <div
            className={`story-canvas theme-${story.theme ?? 'light'}`}
            inert={shareOpen}
            onTouchStart={(event) => {
              if (shareOpen) return;

              const target = event.target;

              if (
                target instanceof Element &&
                target.closest(
                  'button, a, input, textarea, select, summary, details, [role="button"]',
                )
              ) {
                touchStart.current = null;
                return;
              }

              const touch = event.touches[0];

              if (touch) {
                touchStart.current = {
                  x: touch.clientX,
                  y: touch.clientY,
                };
              }
            }}
            onTouchEnd={(event) => {
              const start = touchStart.current;
              const touch = event.changedTouches[0];

              touchStart.current = null;

              if (shareOpen || !start || !touch) {
                return;
              }

              const dx = touch.clientX - start.x;
              const dy = touch.clientY - start.y;

              if (Math.abs(dx) < 60) return;

              if (Math.abs(dx) <= Math.abs(dy)) {
                return;
              }

              goTo(index + (dx < 0 ? 1 : -1));
            }}
            onTouchCancel={() => {
              touchStart.current = null;
            }}
          >
            <div
              className="story-progress"
              role="progressbar"
              aria-label={`${index + 1} / ${total}`}
              aria-valuemin={1}
              aria-valuemax={total}
              aria-valuenow={index + 1}
            >
              {stories.map((item, position) => (
                <span
                  key={item.id}
                  className={position <= index ? 'progress-filled' : ''}
                />
              ))}
            </div>

            <div className="story-meta">
              {String(index + 1).padStart(2, '0')} / {total}
            </div>

            <div
              className="story-content"
              key={story.id}
              data-story-scroll-region
            >
              <div
                className="story-render-surface"
                data-story-id={story.id}
                data-share-surface="story"
              >
                {story.content}
              </div>
            </div>

            <div className="story-signature">EXARTATE · 2026</div>
          </div>

          <div className="story-controls" inert={shareOpen}>
            <button
              ref={shareButtonRef}
              type="button"
              className="story-control story-share-toggle"
              onClick={openSharePanel}
              aria-haspopup="dialog"
              aria-expanded={shareOpen}
              aria-label={tr ? 'Paylaşım panelini aç' : 'Open sharing panel'}
            >
              {tr ? 'PAYLAŞ' : 'SHARE'}
            </button>

            <button
              type="button"
              className="story-control"
              disabled={index === 0 || shareOpen}
              onClick={() => goTo(index - 1)}
              aria-label={tr ? 'Önceki hikâye' : 'Previous story'}
            >
              ←
            </button>

            <button
              type="button"
              className="story-control story-menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="story-mobile-menu"
              onClick={() => setMenuOpen(!menuOpen)}
              disabled={shareOpen}
            >
              {tr ? 'BÖLÜMLER' : 'CHAPTERS'}
            </button>

            <button
              type="button"
              className="story-control story-next"
              disabled={index === total - 1 || shareOpen}
              onClick={() => goTo(index + 1)}
              aria-label={tr ? 'Sonraki hikâye' : 'Next story'}
            >
              →
            </button>
          </div>

          {menuOpen && !shareOpen && (
            <section id="story-mobile-menu" className="story-mobile-menu">
              <div className="story-menu-heading">
                <strong>timeline_index.exe</strong>

                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label={tr ? 'Menüyü kapat' : 'Close menu'}
                >
                  ×
                </button>
              </div>

              {renderNavigation()}
            </section>
          )}

          {shareOpen && (
            <SharePanel
              reports={reports}
              story={story}
              onClose={closeSharePanel}
            />
          )}

          {index === total - 1 && onExtended && !shareOpen && (
            <button
              type="button"
              className="start-button extended-button"
              onClick={onExtended}
            >
              {tr ? 'DAHA FAZLASINI KEŞFET' : 'EXPLORE MORE'}

              <span>↗</span>
            </button>
          )}
        </section>
      </div>
    </main>
  );
}
