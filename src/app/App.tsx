import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { UploadPage } from '../pages/UploadPage';
import { LoadingPage } from '../pages/LoadingPage';
import { LegalPage } from '../pages/LegalPage';
import { ArchiveWorkerClient } from '../workers/archiveWorkerClient';
import type { Progress } from '../features/archive/types';
import type { AnalysisReports } from '../workers/archiveWorker.types';
import type { ArchiveErrorCode } from '../features/archive/archiveErrors';
import { StoryPlayer } from '../features/stories/StoryPlayer';
import { createStories } from '../features/stories/createStories';

type Page = 'home' | 'upload' | 'loading' | 'results' | 'legal';

export function App() {
  const { i18n, t } = useTranslation();
  const tr = i18n.language.startsWith('tr');

  const [page, setPage] = useState<Page>('home');
  const [legalReturnPage, setLegalReturnPage] = useState<'home' | 'upload'>(
    'home',
  );
  const [client] = useState(() => new ArchiveWorkerClient());
  const [progress, setProgress] = useState<Progress | null>(null);
  const [reports, setReports] = useState<AnalysisReports | null>(null);
  const [error, setError] = useState<ArchiveErrorCode | null>(null);

  const run = useRef(0);

  useEffect(
    () => () => {
      run.current++;
      client.cancel();
    },
    [client],
  );

  function cancelAnalysis() {
    run.current++;
    client.cancel();
    setProgress(null);
    setReports(null);
    setError(null);
    setPage('upload');
  }

  async function startAnalysis(files: File[]) {
    if (!files.length) return;

    const id = ++run.current;

    setReports(null);
    setProgress(null);
    setError(null);
    setPage('loading');

    try {
      const result = await client.startReportsFromFiles(
        files,
        { year: 2026 },
        (next) => {
          if (id === run.current) {
            setProgress(next);
          }
        },
      );

      if (id !== run.current) return;

      if (result.ok) {
        setReports(result.data);
        setPage('results');
      } else {
        setError(result.code);
        setPage('upload');
      }
    } catch {
      if (id === run.current) {
        setError('WORKER_ERROR');
        setPage('upload');
      }
    }
  }

  if (page === 'legal') {
    return <LegalPage onBack={() => setPage(legalReturnPage)} />;
  }

  if (page === 'upload') {
    return (
      <>
        {error && <p role="alert">{t(`archive.errors.${error}`)}</p>}

        <UploadPage
          onBack={() => {
            setError(null);
            setPage('home');
          }}
          onSelect={(files) => void startAnalysis(files)}
          onLegal={() => {
            setLegalReturnPage('upload');
            setPage('legal');
          }}
        />
      </>
    );
  }

  if (page === 'loading') {
    return <LoadingPage progress={progress} onCancel={cancelAnalysis} />;
  }

  if (page === 'results' && reports) {
    return (
      <StoryPlayer
        reports={reports}
        stories={createStories(reports)}
        onExit={cancelAnalysis}
      />
    );
  }

  return (
    <main className="wrapped-home">
      <header className="retro-header">
        <span className="brand">@exartate</span>

        <LanguageSwitcher />
      </header>

      <section className="hero">
        <div className="system-label">
          <span className="status-dot" />
          TIMELINE ARCHIVED
        </div>

        <h1 className="hero-title exartate-title">
          <span className="exartate-wordmark">
            e<span className="exartate-x">X</span>artate<span>.</span>
          </span>
        </h1>

        <p className="exartate-tagline">
          {tr ? 'Timeline’ına ne kadar bağlıydın?' : 'How attached were you?'}
        </p>

        <div className="year-banner">2026</div>

        <article className="timeline-post">
          <div className="post-header">
            <div className="post-avatar">@</div>

            <div>
              <strong>{tr ? 'sen' : 'you'}</strong>
              <small>@yourtimeline · 2026</small>
            </div>
          </div>

          <p>
            {tr
              ? 'Bir yıl boyunca internete ne bıraktın? Timeline’ının hikâyesini keşfet.'
              : 'What did you leave on the internet this year? Discover the story of your timeline.'}
          </p>

          <div className="post-actions" aria-hidden="true">
            <span>↩</span>
            <span>⇄</span>
            <span>♡</span>
          </div>
        </article>

        <button
          type="button"
          className="start-button"
          onClick={() => setPage('upload')}
        >
          {tr ? "WRAPPED'INI OLUŞTUR" : 'CREATE YOUR WRAPPED'}

          <span>↗</span>
        </button>

        <div className="period-label">01.01.2026 / 01.12.2026</div>

        <div className="privacy-label">NO LOGIN · NO UPLOAD · NO TRACKING</div>
      </section>

      <footer className="retro-footer">
        <div className="checkerboard" />

        <p>
          {tr
            ? 'Bağımsız bir internet projesi. X veya Twitter ile bağlantılı değildir.'
            : 'An independent internet project. Not affiliated with X or Twitter.'}
        </p>

        <button
          type="button"
          className="legal-footer-link"
          onClick={() => {
            setLegalReturnPage('home');
            setPage('legal');
          }}
        >
          {tr
            ? 'Gizlilik · KVKK · Kullanım Koşulları'
            : 'Privacy · Data Protection · Terms of Use'}
        </button>
      </footer>
    </main>
  );
}
