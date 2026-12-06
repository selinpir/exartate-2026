import { fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { I18nextProvider } from 'react-i18next';
import { expect, it, vi } from 'vitest';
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

function reports() {
  const archive = activityDataset([
    ['1', '2026-01-02T09:00:00Z', 'original'],
    ['2', '2026-02-03T18:00:00Z', 'reply'],
    ['3', '2026-03-04T22:00:00Z', 'quote'],
  ]);
  archive.tweets[0].text = 'privacy design 🧿';
  const activity = analyzeActivity(archive);
  const engagement = analyzeEngagement(archive);
  return {
    activity,
    engagement,
    wrapped: analyzeWrapped(archive, activity, engagement),
  };
}

async function expectNoAxeViolations(container: HTMLElement) {
  const result = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: false },
    },
  });
  expect(
    result.violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map(({ html, target }) => ({ html, target })),
    })),
  ).toEqual([]);
}

it('passes axe for story navigation and the sharing dialog', async () => {
  exportSharePng.mockResolvedValue(new Blob(['png'], { type: 'image/png' }));
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:axe-preview');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  Object.defineProperties(navigator, {
    canShare: { configurable: true, value: vi.fn(() => false) },
    share: { configurable: true, value: vi.fn() },
  });
  const data = reports();
  const { container } = render(
    <I18nextProvider i18n={createI18n(['en'])}>
      <StoryPlayer
        reports={data}
        stories={createStories(data)}
        onExit={vi.fn()}
      />
    </I18nextProvider>,
  );

  await expectNoAxeViolations(container);

  const trigger = screen.getByRole('button', { name: 'Open sharing panel' });
  fireEvent.click(trigger);
  const close = await screen.findByRole('button', {
    name: 'Close sharing panel',
  });
  expect(close).toHaveFocus();
  expect(container.querySelector('.story-canvas')).toHaveAttribute('inert');
  await expectNoAxeViolations(container);

  fireEvent.keyDown(window, { key: 'Escape' });
  expect(trigger).toHaveFocus();
});
