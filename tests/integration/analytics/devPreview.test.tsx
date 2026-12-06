import { fireEvent, render, screen, act } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, expect, it, vi } from 'vitest';
import { DevPreview } from '../../../src/dev/DevPreview';
import { createI18n } from '../../../src/i18n';
import { ArchiveWorkerClient } from '../../../src/workers/archiveWorkerClient';
import { processArchiveRequest } from '../../../src/workers/archiveWorkerTask';
import type {
  WorkerRequest,
  WorkerReply,
} from '../../../src/workers/archiveWorker.types';

function preview() {
  render(
    <I18nextProvider i18n={createI18n(['tr'])}>
      <DevPreview />
    </I18nextProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('reads selected JS files, translates results and clears them', async () => {
  class LoopbackWorker {
    onmessage: ((e: { data: WorkerReply }) => void) | null = null;

    terminate() {}

    postMessage(command: WorkerRequest) {
      void processArchiveRequest(command, (r) => this.onmessage?.({ data: r }));
    }
  }

  vi.stubGlobal('Worker', LoopbackWorker);

  preview();

  const tweets = [
    {
      tweet: {
        id_str: '1001',
        full_text: 'hello world',
        created_at: 'Fri Jan 02 09:00:00 +0000 2026',
        favorite_count: '5',
        retweet_count: '0',
      },
    },
    {
      tweet: {
        id_str: '1002',
        full_text: 'kahve zamanı',
        created_at: 'Sat Jan 03 10:00:00 +0000 2026',
        favorite_count: '8',
        retweet_count: '0',
      },
    },
  ];

  const file = new File(
    ['window.YTD.tweets.part0 = ' + JSON.stringify(tweets)],
    'tweets.js',
    { type: 'text/javascript' },
  );

  const ignoredFile = new File(
    ['private-synthetic-content'],
    'private-synthetic-name.js',
  );

  fireEvent.change(screen.getByLabelText('JS dosyalarını seç'), {
    target: { files: [file, ignoredFile] },
  });

  expect(
    await screen.findByRole('heading', { name: 'Etkileşim' }),
  ).toBeInTheDocument();

  expect(
    screen.getByText('Gözlenen dönemde takvim günü başına paylaşım'),
  ).toBeInTheDocument();

  expect(screen.getAllByText('6,5').length).toBeGreaterThan(0);

  expect(document.body.textContent).not.toContain(ignoredFile.name);
  expect(document.body.textContent).not.toContain('private-synthetic-content');

  fireEvent.click(screen.getByRole('button', { name: 'Hikâyeleri önizle' }));

  expect(document.querySelector('.story-player')).not.toBeNull();
  expect(
    document.querySelector('[data-share-surface="story"]'),
  ).toHaveAttribute('data-story-id', 'intro');

  fireEvent.click(screen.getByRole('button', { name: 'Wrapped’dan çık' }));

  fireEvent.click(screen.getByRole('button', { name: 'İngilizce' }));

  expect(
    screen.getAllByText('No received reply counter', {
      selector: 'dd',
    }),
  ).toHaveLength(2);

  expect(
    screen.getByRole('heading', { name: 'Engagement' }),
  ).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Clear and cancel' }));

  expect(screen.queryByRole('heading', { name: 'Engagement' })).toBeNull();
});

it('drops a late result after clearing a pending job', async () => {
  let finish: () => void = () => {};

  vi.spyOn(ArchiveWorkerClient.prototype, 'startReports').mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = () => resolve({ ok: false, code: 'WORKER_ERROR' });
      }),
  );

  preview();

  fireEvent.click(
    screen.getByRole('button', { name: 'Sentetik örneği çalıştır' }),
  );

  fireEvent.click(screen.getByRole('button', { name: 'Temizle ve iptal et' }));

  await act(async () => finish());

  expect(screen.queryByRole('alert')).toBeNull();
});
