import { fireEvent, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, expect, it, vi } from 'vitest';
import { analyzeActivity } from '../../src/core/analytics/activity';
import { analyzeEngagement } from '../../src/core/analytics/engagement';
import { analyzeWrapped } from '../../src/core/analytics/wrapped';
import { normalizeArchive } from '../../src/core/normalization/normalizeArchive';
import { readArchive } from '../../src/features/archive/archiveReader';
import { createStories } from '../../src/features/stories/createStories';
import { StoryPlayer } from '../../src/features/stories/StoryPlayer';
import { createI18n } from '../../src/i18n';
import { UploadPage } from '../../src/pages/UploadPage';
import { tweetPath, zip } from '../fixtures/synthetic/archive';

const xssMarker = '__EXARTATE_XSS_MARKER__';
const maliciousText = `<img src=x onerror="window.${xssMarker}=1"><script>window.${xssMarker}=2</script>`;
const maliciousAssignment = `window.YTD.tweets.part0 = [{"__proto__":{"polluted":"yes"},"constructor":{"prototype":{"polluted":"yes"}},"tweet":{"id_str":"1","full_text":${JSON.stringify(maliciousText)},"created_at":"Fri Jan 02 09:00:00 +0000 2026","favorite_count":"1","retweet_count":"0","__proto__":{"polluted":"yes"}}}];`;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (globalThis as Record<string, unknown>)[xssMarker];
  delete (Object.prototype as Record<string, unknown>).polluted;
});

async function maliciousReports() {
  const read = await readArchive(
    new Blob([zip({ [tweetPath]: maliciousAssignment })]),
  );
  if (!read.ok) throw new Error(read.code);

  const normalized = normalizeArchive(read.data, { year: 2026 });
  if (!normalized.ok) throw new Error(normalized.code);

  const activity = analyzeActivity(normalized.data);
  const engagement = analyzeEngagement(normalized.data);
  return {
    activity,
    engagement,
    wrapped: analyzeWrapped(normalized.data, activity, engagement),
  };
}

it('drops prototype-pollution keys while projecting archive records', async () => {
  expect(
    (Object.prototype as Record<string, unknown>).polluted,
  ).toBeUndefined();

  const read = await readArchive(
    new Blob([zip({ [tweetPath]: maliciousAssignment })]),
  );

  expect(read.ok).toBe(true);
  if (!read.ok) return;

  expect(read.data.tweets).toEqual([
    {
      id_str: '1',
      full_text: maliciousText,
      created_at: 'Fri Jan 02 09:00:00 +0000 2026',
      favorite_count: '1',
      retweet_count: '0',
    },
  ]);
  expect(Object.hasOwn(read.data.tweets[0], '__proto__')).toBe(false);
  expect(Object.hasOwn(read.data.tweets[0], 'constructor')).toBe(false);
  expect(
    (Object.prototype as Record<string, unknown>).polluted,
  ).toBeUndefined();
});

it('renders malicious archive text without creating executable DOM', async () => {
  const reports = await maliciousReports();
  const stories = createStories(reports);
  const { container } = render(
    <I18nextProvider i18n={createI18n(['en'])}>
      <StoryPlayer reports={reports} stories={stories} onExit={vi.fn()} />
    </I18nextProvider>,
  );

  fireEvent.click(
    screen.getByRole('button', { name: /04Internet Dictionary/ }),
  );

  expect((globalThis as Record<string, unknown>)[xssMarker]).toBeUndefined();
  expect(
    container.querySelector('script, iframe, [onerror], [onload]'),
  ).toBeNull();
});

it('keeps the only external link fixed and protected from opener access', () => {
  const { container } = render(
    <I18nextProvider i18n={createI18n(['en'])}>
      <UploadPage onBack={vi.fn()} onSelect={vi.fn()} />
    </I18nextProvider>,
  );
  const links = container.querySelectorAll('a');

  expect(links).toHaveLength(1);
  expect(links[0]).toHaveAttribute(
    'href',
    'https://x.com/settings/download_your_data',
  );
  expect(links[0]).toHaveAttribute('target', '_blank');
  expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer');
});

it('runs the full local report path without network, redirects or personal logs', async () => {
  const forbidden = vi.fn(() => {
    throw new Error('unexpected external side effect');
  });
  vi.stubGlobal('fetch', forbidden);
  vi.stubGlobal('XMLHttpRequest', forbidden);
  vi.stubGlobal('WebSocket', forbidden);
  vi.stubGlobal('EventSource', forbidden);
  vi.stubGlobal('open', forbidden);
  vi.stubGlobal(
    'navigator',
    Object.assign(Object.create(navigator), { sendBeacon: forbidden }),
  );
  const logs = [
    vi.spyOn(console, 'log').mockImplementation(() => {}),
    vi.spyOn(console, 'info').mockImplementation(() => {}),
    vi.spyOn(console, 'warn').mockImplementation(() => {}),
    vi.spyOn(console, 'error').mockImplementation(() => {}),
  ];

  const reports = await maliciousReports();
  createStories(reports);

  expect(forbidden).not.toHaveBeenCalled();
  for (const log of logs) expect(log).not.toHaveBeenCalled();
});
