import { useTranslation } from 'react-i18next';

export function IntroStory() {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');

  return (
    <div className="intro-story">
      <div className="intro-stamp">ARCHIVE FOUND ✓</div>

      <p className="intro-greeting">
        {tr ? 'MERHABA, İNTERNET İNSANI.' : 'HELLO, INTERNET PERSON.'}
      </p>

      <div className="intro-year">2026</div>

      <h1 className="intro-heading">
        {tr ? (
          <>
            Senin
            <br />
            internet
            <br />
            yılın.
          </>
        ) : (
          <>
            Your
            <br />
            internet
            <br />
            year.
          </>
        )}
      </h1>

      <p className="intro-description">
        {tr
          ? 'Tweetlerin, kelimelerin, etkileşimlerin ve internette bıraktığın izler.'
          : 'Your tweets, words, interactions and the traces you left online.'}
      </p>

      <div className="intro-period">01.01.2026 — 01.12.2026</div>
    </div>
  );
}
