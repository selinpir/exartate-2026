import { fireEvent, render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { expect, it, vi } from 'vitest';
import { analyzeActivity } from '../../src/core/analytics/activity';
import { analyzeEngagement } from '../../src/core/analytics/engagement';
import { analyzeWrapped } from '../../src/core/analytics/wrapped';
import { createStories } from '../../src/features/stories/createStories';
import { StoryPlayer } from '../../src/features/stories/StoryPlayer';
import { createI18n } from '../../src/i18n';
import type { NormalizedArchive } from '../../src/core/normalization/types';
import { activityDataset } from '../fixtures/synthetic/activity';

function reportsFor(archive: NormalizedArchive) {
  const activity = analyzeActivity(archive);
  const engagement = analyzeEngagement(archive);

  return {
    activity,
    engagement,
    wrapped: analyzeWrapped(archive, activity, engagement),
  };
}

function observedReports() {
  const archive = activityDataset([
    ['18446744073709551615', '2026-01-01T09:00:00Z', 'original'],
    ['2', '2026-01-02T02:00:00Z', 'reply'],
    ['3', '2026-02-03T18:00:00Z', 'quote'],
  ]);

  archive.tweets[0].text = 'tasarım privacy lol 🧿?';
  archive.tweets[0].metrics.likeCount = 100;
  archive.tweets[0].metrics.retweetCount = 20;
  archive.tweets[1].text = 'kahve müzik!';
  archive.tweets[1].inReplyToUserId = 'private-target-id';
  archive.tweets[1].metrics.likeCount = 2;
  archive.tweets[1].metrics.retweetCount = 0;
  archive.tweets[2].text = null;

  return reportsFor(archive);
}

function missingReports() {
  const archive = activityDataset([]);
  archive.capabilities.sources.tweets = 'missing';
  archive.tweets = [];

  return reportsFor(archive);
}

function renderStories(reports = observedReports(), onExit = vi.fn()) {
  const stories = createStories(reports);
  const view = render(
    <I18nextProvider i18n={createI18n(['en'])}>
      <StoryPlayer reports={reports} stories={stories} onExit={onExit} />
    </I18nextProvider>,
  );

  const position = () =>
    view.container.querySelector('.story-meta')?.textContent?.trim();

  return { ...view, stories, onExit, position };
}

it('creates the eleven main stories and the Extended Wrapped finale', () => {
  const { stories, container } = renderStories();

  expect(stories.map(({ id }) => id)).toEqual([
    'intro',
    'report-card',
    'eras',
    'vocabulary',
    'obsession',
    'dna',
    'twitter-aura',
    'galaxy',
    'awards',
    'bingo',
    'passport',
    'extended',
  ]);

  expect(
    container.querySelector('[data-share-surface="story"]'),
  ).toHaveAttribute('data-story-id', 'intro');
  expect(container.querySelector('[data-story-scroll-region]')).not.toBeNull();
});

it('navigates with controls, keyboard and the mobile chapter menu', () => {
  const { position, onExit } = renderStories();

  expect(position()).toBe('01 / 12');
  expect(screen.getByRole('button', { name: 'Previous story' })).toBeDisabled();

  fireEvent.click(screen.getByRole('button', { name: 'Next story' }));
  expect(position()).toBe('02 / 12');

  fireEvent.click(screen.getByRole('button', { name: 'CHAPTERS' }));
  const extendedButtons = screen.getAllByRole('button', {
    name: /12Extended Wrapped/,
  });
  fireEvent.click(extendedButtons.at(-1)!);
  expect(position()).toBe('12 / 12');
  expect(screen.getByRole('button', { name: 'Next story' })).toBeDisabled();

  fireEvent.keyDown(window, { key: 'ArrowLeft' });
  expect(position()).toBe('11 / 12');

  fireEvent.click(screen.getByRole('button', { name: 'Exit Wrapped' }));
  expect(onExit).toHaveBeenCalledOnce();
});

it('keeps detail-panel keyboard use separate from story navigation', () => {
  const { position } = renderStories();

  fireEvent.click(screen.getByRole('button', { name: /03Twitter Eras/ }));
  expect(position()).toBe('03 / 12');

  const summary = screen.getByText('View daily activity calendar');
  const details = summary.closest('details');

  expect(details).not.toHaveAttribute('open');
  summary.focus();
  fireEvent.click(summary);
  expect(details).toHaveAttribute('open');

  fireEvent.keyDown(summary, { key: 'ArrowRight' });
  expect(position()).toBe('03 / 12');

  fireEvent.click(summary);
  expect(details).not.toHaveAttribute('open');
  expect(summary).toHaveFocus();
});

it('renders every story without crashing when archive data is unavailable', () => {
  const { position } = renderStories(missingReports());
  const next = screen.getByRole('button', { name: 'Next story' });

  for (let index = 2; index <= 12; index++) {
    fireEvent.click(next);
    expect(position()).toBe(`${String(index).padStart(2, '0')} / 12`);
  }

  expect(
    screen.getByRole('heading', { name: 'Extended Wrapped' }),
  ).toBeInTheDocument();
  expect(screen.getAllByText('Insufficient data').length).toBeGreaterThan(0);
});

it('renders Extended Wrapped from creative reports without exposing identifiers', () => {
  const { container } = renderStories();

  fireEvent.click(screen.getByRole('button', { name: /12Extended Wrapped/ }));

  expect(
    screen.getByRole('heading', { name: 'Twitter Museum' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Twitter Novel' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Twitter Body Clock' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Chaos Calendar' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Emoji Signature' }),
  ).toBeInTheDocument();
  expect(screen.getByText(/not a real prediction/i)).toBeInTheDocument();
  expect(container.textContent).not.toContain('18446744073709551615');
  expect(container.textContent).not.toContain('private-target-id');
});

it('does not expose archive identifiers in text or user-dependent links', () => {
  const { container } = renderStories();

  fireEvent.click(screen.getByRole('button', { name: /09Twitter Awards/ }));

  expect(container.textContent).not.toContain('18446744073709551615');
  expect(container.textContent).not.toContain('private-target-id');
  expect(container.querySelector('a[href*="x.com/i/web/status"]')).toBeNull();
});
