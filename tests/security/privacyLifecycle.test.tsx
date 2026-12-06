import { act, fireEvent, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import { analyzeActivity } from '../../src/core/analytics/activity';
import { analyzeEngagement } from '../../src/core/analytics/engagement';
import { analyzeWrapped } from '../../src/core/analytics/wrapped';
import { createI18n } from '../../src/i18n';
import { ArchiveWorkerClient } from '../../src/workers/archiveWorkerClient';
import { processArchiveRequest } from '../../src/workers/archiveWorkerTask';
import type {
  WorkerReply,
  WorkerRequest,
} from '../../src/workers/archiveWorker.types';
import { activityDataset } from '../fixtures/synthetic/activity';

const { exportSharePng } = vi.hoisted(() => ({
  exportSharePng: vi.fn(),
}));

vi.mock('../../src/features/sharing/pngExport', () => ({
  exportSharePng,
  shareDimensions: {
    story: { width: 1080, height: 1920 },
    square: { width: 1080, height: 1080 },
  },
}));

class LoopbackWorker {
  static instances: LoopbackWorker[] = [];
  onmessage: ((event: { data: WorkerReply }) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onmessageerror: (() => void) | null = null;
  terminate = vi.fn();

  constructor() {
    LoopbackWorker.instances.push(this);
  }

  postMessage(command: WorkerRequest) {
    void processArchiveRequest(command, (reply) =>
      this.onmessage?.({ data: reply }),
    );
  }
}

const privateMarker = 'synthetic-private-archive-marker';

function syntheticFile() {
  return new File(
    [
      'window.YTD.tweets.part0 = ' +
        JSON.stringify([
          {
            tweet: {
              id_str: '1001',
              full_text: privateMarker,
              created_at: 'Fri Jan 02 09:00:00 +0000 2026',
              favorite_count: '5',
              retweet_count: '1',
            },
          },
        ]),
    ],
    'tweets.js',
    { type: 'text/javascript' },
  );
}

function reports() {
  const archive = activityDataset([['1', '2026-01-02T09:00:00Z', 'original']]);
  archive.tweets[0].text = privateMarker;
  const activity = analyzeActivity(archive);
  const engagement = analyzeEngagement(archive);
  return {
    activity,
    engagement,
    wrapped: analyzeWrapped(archive, activity, engagement),
  };
}

function renderApp() {
  const i18n = createI18n(['en']);
  return render(
    <I18nextProvider i18n={i18n}>
      <App />
    </I18nextProvider>,
  );
}

function selectSyntheticFile(container: HTMLElement) {
  const input = container.querySelector<HTMLInputElement>(
    '.secondary-upload input[type="file"]',
  );
  if (!input) throw new Error('file input missing');
  fireEvent.change(input, { target: { files: [syntheticFile()] } });
}

beforeEach(() => {
  LoopbackWorker.instances = [];
  vi.stubGlobal('Worker', LoopbackWorker);
  exportSharePng.mockReset();
  exportSharePng.mockResolvedValue(new Blob(['png'], { type: 'image/png' }));
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:privacy-preview');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('keeps archive analysis in memory and clears results, worker and Blob URLs on exit and reload', async () => {
  const persistentAccess = vi.fn(() => {
    throw new Error('persistent storage access');
  });
  const storageSpies = [
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(persistentAccess),
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(persistentAccess),
    vi
      .spyOn(Storage.prototype, 'removeItem')
      .mockImplementation(persistentAccess),
    vi.spyOn(Storage.prototype, 'clear').mockImplementation(persistentAccess),
  ];
  const cookieGet = vi.spyOn(document, 'cookie', 'get');
  const cookieSet = vi.spyOn(document, 'cookie', 'set');
  vi.stubGlobal('indexedDB', {
    open: persistentAccess,
    deleteDatabase: persistentAccess,
    databases: persistentAccess,
  });
  vi.stubGlobal('caches', {
    open: persistentAccess,
    match: persistentAccess,
    delete: persistentAccess,
  });
  const registerServiceWorker = vi.fn(persistentAccess);
  vi.stubGlobal(
    'navigator',
    Object.assign(Object.create(navigator), {
      serviceWorker: { register: registerServiceWorker },
    }),
  );

  const first = renderApp();
  fireEvent.click(screen.getByRole('button', { name: /create your wrapped/i }));
  selectSyntheticFile(first.container);

  expect(
    await screen.findByRole('button', { name: 'Open sharing panel' }),
  ).toBeInTheDocument();
  expect(LoopbackWorker.instances[0].terminate).toHaveBeenCalledOnce();

  fireEvent.click(screen.getByRole('button', { name: 'Open sharing panel' }));
  await screen.findByAltText(/preview of the share card/i);
  fireEvent.click(screen.getByRole('button', { name: 'Exit Wrapped' }));

  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:privacy-preview');
  expect(
    screen.getByRole('heading', { name: 'Bring your timeline.' }),
  ).toBeInTheDocument();
  expect(document.body.textContent).not.toContain(privateMarker);

  first.unmount();
  renderApp();
  expect(
    screen.getByRole('button', { name: /create your wrapped/i }),
  ).toBeInTheDocument();
  expect(screen.queryByText(privateMarker)).toBeNull();

  expect(persistentAccess).not.toHaveBeenCalled();
  expect(registerServiceWorker).not.toHaveBeenCalled();
  expect(cookieGet).not.toHaveBeenCalled();
  expect(cookieSet).not.toHaveBeenCalled();
  for (const spy of storageSpies) expect(spy).not.toHaveBeenCalled();
});

it('cancels a pending analysis and ignores its late result', async () => {
  let finish: (
    value: Awaited<ReturnType<ArchiveWorkerClient['startReportsFromFiles']>>,
  ) => void = () => {};
  vi.spyOn(
    ArchiveWorkerClient.prototype,
    'startReportsFromFiles',
  ).mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const cancel = vi.spyOn(ArchiveWorkerClient.prototype, 'cancel');

  const view = renderApp();
  fireEvent.click(screen.getByRole('button', { name: /create your wrapped/i }));
  selectSyntheticFile(view.container);
  fireEvent.click(screen.getByRole('button', { name: 'CANCEL ANALYSIS ×' }));

  await act(async () => finish({ ok: true, data: reports() }));

  expect(cancel).toHaveBeenCalled();
  expect(
    screen.getByRole('heading', { name: 'Bring your timeline.' }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Open sharing panel' }),
  ).toBeNull();
  expect(document.body.textContent).not.toContain(privateMarker);
});
