import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Story } from '../stories/StoryPlayer';
import type { AnalysisReports } from '../../workers/archiveWorker.types';
import { exportSharePng, type ShareFormat } from './pngExport';
import { ShareCard, type ShareContent } from './ShareCard';
import './sharing.css';

interface Props {
  onClose: () => void;
  reports: AnalysisReports;
  story: Story;
}

type ExportState = 'loading' | 'ready' | 'error';

export function SharePanel({ onClose, reports, story }: Props) {
  const { t, i18n } = useTranslation();
  const [format, setFormat] = useState<ShareFormat>('story');
  const [content, setContent] = useState<ShareContent>('current');
  const [state, setState] = useState<ExportState>('loading');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [shareError, setShareError] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const blobRef = useRef<Blob | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    const node = cardRef.current?.firstElementChild;
    let cancelled = false;

    if (!(node instanceof HTMLElement)) {
      setState('error');
      return;
    }

    setState('loading');
    setCanNativeShare(false);
    setShareError(false);

    void exportSharePng(node, format)
      .then((blob) => {
        if (cancelled) return;

        if (urlRef.current) URL.revokeObjectURL(urlRef.current);

        const url = URL.createObjectURL(blob);
        const file = makeShareFile(blob, content, format);
        let shareSupported: boolean;

        try {
          shareSupported =
            typeof navigator.share === 'function' &&
            typeof navigator.canShare === 'function' &&
            navigator.canShare({ files: [file] });
        } catch {
          shareSupported = false;
        }

        blobRef.current = blob;
        urlRef.current = url;
        setPreviewUrl(url);
        setCanNativeShare(shareSupported);
        setState('ready');
      })
      .catch(() => {
        if (cancelled) return;

        if (urlRef.current) {
          URL.revokeObjectURL(urlRef.current);
          urlRef.current = null;
        }

        blobRef.current = null;
        setPreviewUrl(null);
        setState('error');
      });

    return () => {
      cancelled = true;
    };
  }, [content, format, i18n.language, story.id]);

  useEffect(
    () => () => {
      blobRef.current = null;

      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    },
    [],
  );

  const disabled = state === 'loading';
  const filename = `exartate-2026-${content}-${format}.png`;

  function download() {
    if (!urlRef.current || !blobRef.current) return;

    const link = document.createElement('a');
    link.href = urlRef.current;
    link.download = filename;
    link.click();
  }

  async function share() {
    const blob = blobRef.current;
    if (!blob || !canNativeShare) return;

    try {
      await navigator.share({
        files: [makeShareFile(blob, content, format)],
        title: 'eXartate 2026',
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setShareError(true);
      }
    }
  }

  return (
    <div className="share-panel-backdrop">
      <section
        className="share-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-panel-title"
      >
        <header className="share-panel-header">
          <div>
            <span>EXPORT_WIZARD.EXE</span>
            <h2 id="share-panel-title">{t('sharing.panelTitle')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('sharing.close')}
            autoFocus
          >
            ×
          </button>
        </header>

        <div className="share-panel-body">
          <div className="share-panel-options">
            <fieldset disabled={disabled}>
              <legend>{t('sharing.contentLabel')}</legend>
              <label>
                <input
                  type="radio"
                  name="share-content"
                  checked={content === 'current'}
                  onChange={() => setContent('current')}
                />
                {t('sharing.currentStory')}
              </label>
              <label>
                <input
                  type="radio"
                  name="share-content"
                  checked={content === 'summary'}
                  onChange={() => setContent('summary')}
                />
                {t('sharing.summary')}
              </label>
            </fieldset>

            <fieldset disabled={disabled}>
              <legend>{t('sharing.formatLabel')}</legend>
              <label>
                <input
                  type="radio"
                  name="share-format"
                  checked={format === 'story'}
                  onChange={() => setFormat('story')}
                />
                {t('sharing.storyFormat')}
              </label>
              <label>
                <input
                  type="radio"
                  name="share-format"
                  checked={format === 'square'}
                  onChange={() => setFormat('square')}
                />
                {t('sharing.squareFormat')}
              </label>
            </fieldset>
          </div>

          <div
            className={`share-preview share-preview--${format}`}
            aria-live="polite"
          >
            {state === 'loading' ? (
              <div className="share-preview-status" role="status">
                <span className="share-loading-blocks" aria-hidden="true" />
                {t('sharing.generating')}
              </div>
            ) : null}
            {state === 'error' ? (
              <div className="share-preview-status" role="alert">
                {t('sharing.error')}
              </div>
            ) : null}
            {state === 'ready' && previewUrl ? (
              <img src={previewUrl} alt={t('sharing.previewAlt')} />
            ) : null}
          </div>

          <p className="share-support-note">
            {canNativeShare
              ? t('sharing.shareSupported')
              : t('sharing.shareFallback')}
          </p>

          {shareError ? (
            <p className="share-action-error" role="alert">
              {t('sharing.shareError')}
            </p>
          ) : null}

          <div className="share-panel-actions">
            <button
              type="button"
              onClick={download}
              disabled={state !== 'ready'}
            >
              {t('sharing.save')}
            </button>
            <button
              type="button"
              className="share-native-button"
              onClick={() => void share()}
              disabled={state !== 'ready' || !canNativeShare}
            >
              {t('sharing.share')}
            </button>
          </div>
        </div>
      </section>

      <div className="share-export-host" ref={cardRef} aria-hidden="true" inert>
        {content === 'current' ? (
          <article
            className={`original-share-card original-share-card--${format} theme-${story.theme ?? 'light'}`}
            data-share-export-surface
            data-share-story={story.id}
          >
            <header className="original-share-header">
              <strong>eXartate 2026</strong>
              <span>YEAR IN REVIEW</span>
            </header>

            <div className="original-share-content">
              <div className="story-render-surface" data-story-id={story.id}>
                {story.content}
              </div>
            </div>

            <footer className="original-share-footer">
              <strong>@exartate</strong>

              <span>How attached were you?</span>
            </footer>
          </article>
        ) : (
          <ShareCard
            content={content}
            format={format}
            reports={reports}
            story={story}
          />
        )}
      </div>
    </div>
  );
}

function makeShareFile(blob: Blob, content: ShareContent, format: ShareFormat) {
  return new File([blob], `exartate-2026-${content}-${format}.png`, {
    type: 'image/png',
  });
}
