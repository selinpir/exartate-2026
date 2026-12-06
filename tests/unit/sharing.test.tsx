import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { analyzeActivity } from '../../src/core/analytics/activity';
import { analyzeEngagement } from '../../src/core/analytics/engagement';
import { analyzeWrapped } from '../../src/core/analytics/wrapped';
import { createStories } from '../../src/features/stories/createStories';
import { StoryPlayer } from '../../src/features/stories/StoryPlayer';
import { createI18n } from '../../src/i18n';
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

function reportsWithData() {
  const archive = activityDataset([
    ['18446744073709551615', '2026-01-01T09:00:00Z', 'original'],
    ['2', '2026-02-02T02:00:00Z', 'reply'],
    ['3', '2026-02-03T18:00:00Z', 'quote'],
  ]);
  archive.tweets[0].text = 'synthetic private sentence 🧿';
  archive.tweets[0].metrics.likeCount = 100;
  archive.tweets[0].metrics.retweetCount = 20;
  archive.tweets[1].inReplyToUserId = 'private-target-id';
  archive.tweets[1].metrics.likeCount = 2;
  archive.tweets[1].metrics.retweetCount = 0;

  const activity = analyzeActivity(archive);
  const engagement = analyzeEngagement(archive);
  return {
    activity,
    engagement,
    wrapped: analyzeWrapped(archive, activity, engagement),
  };
}

function renderPlayer(language = 'en') {
  const reports = reportsWithData();
  return render(
    <I18nextProvider i18n={createI18n([language])}>
      <StoryPlayer
        reports={reports}
        stories={createStories(reports)}
        onExit={vi.fn()}
      />
    </I18nextProvider>,
  );
}

beforeEach(() => {
  exportSharePng.mockReset();
  exportSharePng.mockResolvedValue(new Blob(['png'], { type: 'image/png' }));
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:share-preview');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.stubGlobal(
    'navigator',
    Object.assign(Object.create(navigator), {
      canShare: vi.fn(() => false),
      share: vi.fn(),
    }),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('generates story and square previews and offers the summary card', async () => {
  const { container } = renderPlayer();

  fireEvent.click(screen.getByRole('button', { name: 'Open sharing panel' }));

  expect(
    await screen.findByAltText(/preview of the share card/i),
  ).toHaveAttribute('src', 'blob:share-preview');
  expect(exportSharePng).toHaveBeenLastCalledWith(
    expect.any(HTMLElement),
    'story',
  );
  expect(screen.getByRole('button', { name: 'Share' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Save as PNG' })).toBeEnabled();

  fireEvent.click(screen.getByLabelText('Square post (1:1)'));
  await waitFor(() =>
    expect(exportSharePng).toHaveBeenLastCalledWith(
      expect.any(HTMLElement),
      'square',
    ),
  );

  fireEvent.click(screen.getByLabelText('Overall Wrapped summary'));
  await screen.findByText('Your 2026 Twitter Summary');

  const exportSurface = container.querySelector('[data-share-export-surface]');
  expect(exportSurface).toHaveAttribute('data-share-story', 'summary');
  expect(exportSurface?.textContent).not.toContain('18446744073709551615');
  expect(exportSurface?.textContent).not.toContain('private-target-id');
  expect(exportSurface?.textContent).not.toContain(
    'synthetic private sentence',
  );
});

it('uses Web Share only after canShare confirms file support', async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal(
    'navigator',
    Object.assign(Object.create(navigator), {
      canShare: vi.fn(() => true),
      share,
    }),
  );
  renderPlayer('tr');

  fireEvent.click(screen.getByRole('button', { name: 'Paylaşım panelini aç' }));
  const shareButton = await screen.findByRole('button', { name: 'Paylaş' });
  await waitFor(() => expect(shareButton).toBeEnabled());
  fireEvent.click(shareButton);

  await waitFor(() =>
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ files: [expect.any(File)] }),
    ),
  );
});

it('shows loading and error states without starting concurrent jobs', async () => {
  let rejectExport: (error: Error) => void = () => {};
  exportSharePng.mockImplementation(
    () =>
      new Promise<Blob>((_resolve, reject) => {
        rejectExport = reject;
      }),
  );
  renderPlayer();

  fireEvent.click(screen.getByRole('button', { name: 'Open sharing panel' }));

  expect(screen.getByRole('status')).toHaveTextContent(
    'Preparing the PNG in your browser',
  );
  expect(screen.getByLabelText('Square post (1:1)')).toBeDisabled();
  expect(exportSharePng).toHaveBeenCalledOnce();

  rejectExport(new Error('synthetic failure'));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'The PNG could not be created',
  );
});

it('revokes temporary object URLs when the panel closes', async () => {
  renderPlayer();
  fireEvent.click(screen.getByRole('button', { name: 'Open sharing panel' }));
  await screen.findByAltText(/preview of the share card/i);

  fireEvent.click(screen.getByRole('button', { name: 'Close sharing panel' }));

  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:share-preview');
});

it('revokes the temporary object URL after native sharing and panel cleanup', async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal(
    'navigator',
    Object.assign(Object.create(navigator), {
      canShare: vi.fn(() => true),
      share,
    }),
  );
  renderPlayer();
  fireEvent.click(screen.getByRole('button', { name: 'Open sharing panel' }));

  const shareButton = await screen.findByRole('button', { name: 'Share' });
  await waitFor(() => expect(shareButton).toBeEnabled());
  fireEvent.click(shareButton);
  await waitFor(() => expect(share).toHaveBeenCalledOnce());
  fireEvent.click(screen.getByRole('button', { name: 'Close sharing panel' }));

  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:share-preview');
});
