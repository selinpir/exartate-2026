import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { previewCopy } from '../i18n/devPreview';
import { normalizeLanguage } from '../i18n/config';
import { ArchiveWorkerClient } from '../workers/archiveWorkerClient';
import type { ArchiveErrorCode } from '../features/archive/archiveErrors';
import type { AnalysisReports } from '../workers/archiveWorker.types';
import { createStories } from '../features/stories/createStories';
import { StoryPlayer } from '../features/stories/StoryPlayer';
import { PreviewResults } from './PreviewResults';
import { syntheticArchive } from './syntheticArchive';
import './preview.css';

type State =
  | { type: 'idle' | 'loading' }
  | { type: 'error'; code: ArchiveErrorCode }
  | {
      type: 'ready';
      source: 'synthetic' | 'local';
      reports: AnalysisReports;
    };

export function DevPreview() {
  const { i18n, t } = useTranslation();

  const locale =
    normalizeLanguage(i18n.resolvedLanguage ?? i18n.language) ?? 'en';

  const l = previewCopy[locale];
  const tr = locale === 'tr';

  const [client] = useState(() => new ArchiveWorkerClient());
  const [state, setState] = useState<State>({ type: 'idle' });
  const [storyMode, setStoryMode] = useState(false);
  const run = useRef(0);

  useEffect(
    () => () => {
      run.current++;
      client.cancel();
    },
    [client],
  );

  function clear() {
    run.current++;
    client.cancel();
    setStoryMode(false);
    setState({ type: 'idle' });
  }

  async function read(input: Blob | File[], source: 'local' | 'synthetic') {
    const id = ++run.current;
    setState({ type: 'loading' });

    try {
      const result = Array.isArray(input)
        ? await client.startReportsFromFiles(input, { year: 2026 })
        : await client.startReports(input, { year: 2026 });

      if (id === run.current) {
        setState(
          result.ok
            ? { type: 'ready', source, reports: result.data }
            : { type: 'error', code: result.code },
        );
      }
    } catch {
      if (id === run.current) {
        setState({ type: 'error', code: 'WORKER_ERROR' });
      }
    }
  }

  if (storyMode && state.type === 'ready') {
    return (
      <StoryPlayer
        reports={state.reports}
        stories={createStories(state.reports)}
        onExit={() => setStoryMode(false)}
      />
    );
  }

  return (
    <main className="dev-preview">
      <LanguageSwitcher />

      <h1>{l.title}</h1>
      <p>{l.privacy}</p>

      <div className="preview-controls">
        <button
          type="button"
          onClick={() => void read(syntheticArchive(), 'synthetic')}
        >
          {l.sample}
        </button>

        <label>
          {tr ? 'Data klasörünü seç' : 'Select data folder'}

          <input
            type="file"
            multiple
            ref={(element) => {
              element?.setAttribute('webkitdirectory', '');
            }}
            onChange={(e) => {
              const files = Array.from(e.currentTarget.files ?? []);
              e.currentTarget.value = '';

              if (files.length) void read(files, 'local');
            }}
          />
        </label>

        <label>
          {tr ? 'JS dosyalarını seç' : 'Select JS files'}

          <input
            type="file"
            accept=".js"
            multiple
            onChange={(e) => {
              const files = Array.from(e.currentTarget.files ?? []);
              e.currentTarget.value = '';

              if (files.length) void read(files, 'local');
            }}
          />
        </label>

        <button type="button" disabled={state.type === 'idle'} onClick={clear}>
          {l.clear}
        </button>
      </div>

      <p>
        {tr
          ? 'Twitter arşivindeki data klasörünü veya gerekli JS dosyalarını seç. Medya ve özel mesaj dosyaları okunmaz.'
          : 'Select your Twitter data folder or the required JS files. Media and private messages are not read.'}
      </p>

      <details>
        <summary>
          {tr ? 'Hangi dosyaları seçmeliyim?' : 'Which files should I select?'}
        </summary>

        <h3>{tr ? 'Gerekli dosyalar' : 'Required files'}</h3>

        <ul>
          <li>
            <strong>tweets.js</strong>
            {' — '}
            {tr ? 'Paylaşım geçmişin' : 'Your posting history'}
          </li>

          <li>
            <strong>tweets-part1.js, tweets-part2.js...</strong>
            {' — '}
            {tr
              ? 'Varsa tüm tweet parçalarını seç'
              : 'Select all tweet parts if available'}
          </li>
        </ul>

        <h3>{tr ? 'İsteğe bağlı dosyalar' : 'Optional files'}</h3>

        <ul>
          <li>
            <strong>like.js</strong>
            {' — '}
            {tr ? 'Beğenilen tweetler' : 'Liked posts'}
          </li>

          <li>
            <strong>follower.js</strong>
            {' — '}
            {tr ? 'Takipçi sayısı' : 'Follower count'}
          </li>

          <li>
            <strong>following.js</strong>
            {' — '}
            {tr ? 'Takip edilen hesaplar' : 'Following count'}
          </li>

          <li>
            <strong>block.js</strong>
            {' — '}
            {tr ? 'Engellenen hesaplar' : 'Blocked accounts'}
          </li>

          <li>
            <strong>mute.js</strong>
            {' — '}
            {tr ? 'Sessize alınan hesaplar' : 'Muted accounts'}
          </li>
        </ul>

        <p>
          {tr
            ? 'İsteğe bağlı dosyaları seçmeden de temel Wrapped analizlerini oluşturabilirsin.'
            : 'You can generate basic Wrapped analyses without selecting optional files.'}
        </p>

        <p>
          {tr
            ? 'Fotoğraf, video ve özel mesaj dosyalarını seçmen gerekmez.'
            : 'You do not need to select photos, videos or private messages.'}
        </p>
      </details>

      <p>
        {tr
          ? 'Analiz dönemi: 1 Ocak – 1 Aralık 2026'
          : 'Analysis period: January 1 – December 1, 2026'}
      </p>

      <p role="status" aria-live="polite">
        {state.type === 'loading'
          ? l.working
          : state.type === 'ready'
            ? l[state.source]
            : ''}
      </p>

      {state.type === 'error' && (
        <p role="alert">{t(`archive.errors.${state.code}`)}</p>
      )}

      {state.type === 'ready' && (
        <>
          <button
            type="button"
            className="preview-stories-button"
            onClick={() => setStoryMode(true)}
          >
            {l.stories}
          </button>

          <PreviewResults reports={state.reports} l={l} locale={locale} />
        </>
      )}
    </main>
  );
}
