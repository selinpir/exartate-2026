import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/app/App';
import { createI18n } from '../../src/i18n';

const TR_TAGLINE =
  'Bir yıl boyunca internete ne bıraktın? Timeline’ının hikâyesini keşfet.';

const EN_TAGLINE =
  'What did you leave on the internet this year? Discover the story of your timeline.';

function renderApp(preferredLanguages: readonly string[]) {
  const i18n = createI18n(preferredLanguages);

  return {
    i18n,
    ...render(
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>,
    ),
  };
}

describe('App', () => {
  beforeEach(() => {
    document.documentElement.lang = '';
  });

  it('renders the new Wrapped landing page', () => {
    renderApp(['en-US']);

    expect(
      screen.getByRole('heading', {
        name: /exartate/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('2026')).toBeInTheDocument();

    expect(screen.getByText(EN_TAGLINE)).toBeInTheDocument();

    expect(
      screen.getByRole('button', {
        name: /create your wrapped/i,
      }),
    ).toBeInTheDocument();
  });

  it('renders Turkish for a Turkish browser language', () => {
    renderApp(['tr-TR']);

    expect(screen.getByText(TR_TAGLINE)).toBeInTheDocument();

    expect(document.documentElement).toHaveAttribute('lang', 'tr');
  });

  it('renders English for an English browser language', () => {
    renderApp(['en-GB']);

    expect(screen.getByText(EN_TAGLINE)).toBeInTheDocument();

    expect(document.documentElement).toHaveAttribute('lang', 'en');
  });

  it('falls back to English for unsupported browser languages', () => {
    renderApp(['de-DE']);

    expect(screen.getByText(EN_TAGLINE)).toBeInTheDocument();

    expect(document.documentElement).toHaveAttribute('lang', 'en');
  });

  it('switches from Turkish to English without a page reload', () => {
    renderApp(['tr']);

    fireEvent.click(screen.getByRole('button', { name: 'İngilizce' }));

    expect(screen.getByText(EN_TAGLINE)).toBeInTheDocument();

    expect(document.documentElement).toHaveAttribute('lang', 'en');
  });

  it('switches from English to Turkish and marks the active language', () => {
    renderApp(['en']);

    fireEvent.click(screen.getByRole('button', { name: 'Turkish' }));

    expect(screen.getByText(TR_TAGLINE)).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Türkçe' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    expect(document.documentElement).toHaveAttribute('lang', 'tr');
  });

  it('does not use persistent storage while switching languages', () => {
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem');

    try {
      renderApp(['en']);

      fireEvent.click(screen.getByRole('button', { name: 'Turkish' }));

      expect(storageSpy).not.toHaveBeenCalled();
    } finally {
      storageSpy.mockRestore();
    }
  });

  it('preserves React state while switching languages', () => {
    const i18n = createI18n(['en']);

    function StatefulHarness() {
      const [value, setValue] = useState('kept in memory');

      return (
        <I18nextProvider i18n={i18n}>
          <input
            aria-label="state probe"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />

          <App />
        </I18nextProvider>
      );
    }

    render(<StatefulHarness />);

    fireEvent.change(screen.getByLabelText('state probe'), {
      target: { value: 'still here' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Turkish' }));

    expect(screen.getByLabelText('state probe')).toHaveValue('still here');
  });

  it('opens the archive selection page', () => {
    renderApp(['en']);

    fireEvent.click(
      screen.getByRole('button', {
        name: /create your wrapped/i,
      }),
    );

    expect(
      screen.getByRole('heading', {
        name: 'Bring your timeline.',
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('Select data folder')).toBeInTheDocument();

    expect(screen.getByText('Select individual files')).toBeInTheDocument();
  });

  it('returns to the landing page from archive selection', () => {
    renderApp(['en']);

    fireEvent.click(
      screen.getByRole('button', {
        name: /create your wrapped/i,
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: /back/i }));

    expect(
      screen.getByRole('button', {
        name: /create your wrapped/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('heading', {
        name: 'Bring your timeline.',
      }),
    ).not.toBeInTheDocument();
  });

  it('displays privacy and independence information', () => {
    renderApp(['en']);

    expect(
      screen.getByText('NO LOGIN · NO UPLOAD · NO TRACKING'),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        'An independent internet project. Not affiliated with X or Twitter.',
      ),
    ).toBeInTheDocument();
  });

  it('preserves the current page when switching languages', () => {
    renderApp(['en']);

    fireEvent.click(
      screen.getByRole('button', {
        name: /create your wrapped/i,
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Turkish' }));

    expect(
      screen.getByRole('heading', {
        name: 'Timeline’ını getir.',
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('Data klasörünü seç')).toBeInTheDocument();

    expect(document.documentElement).toHaveAttribute('lang', 'tr');
  });
});
