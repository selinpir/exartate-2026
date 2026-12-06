import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

interface Props {
  onBack: () => void;
  onSelect: (files: File[]) => void;
  onLegal?: () => void;
}

export function UploadPage({ onBack, onSelect, onLegal }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');

  return (
    <main className="wrapped-home">
      <header className="retro-header">
        <button type="button" className="retro-back" onClick={onBack}>
          ← {tr ? 'Geri' : 'Back'}
        </button>

        <LanguageSwitcher />
      </header>

      <section className="upload-page">
        <div className="system-label">STEP 01 // ARCHIVE</div>

        <h1 className="upload-title">
          {tr ? 'Timeline’ını getir.' : 'Bring your timeline.'}
        </h1>

        <p>
          {tr
            ? '2026 internet geçmişini birlikte keşfedelim.'
            : 'Let’s rediscover your 2026 internet history.'}
        </p>

        <article className="archive-guide">
          <h2>{tr ? 'Arşivin nerede?' : 'Where is your archive?'}</h2>

          <ol>
            <li>{tr ? 'X ayarlarını aç.' : 'Open X settings.'}</li>

            <li>
              {tr
                ? 'Verilerinin arşivini indir.'
                : 'Download an archive of your data.'}
            </li>

            <li>{tr ? 'ZIP dosyasını aç.' : 'Extract the ZIP file.'}</li>

            <li>{tr ? 'data klasörünü bul.' : 'Locate the data folder.'}</li>
          </ol>

          <a
            href="https://x.com/settings/download_your_data"
            target="_blank"
            rel="noopener noreferrer"
          >
            {tr ? 'X arşiv ayarları' : 'X archive settings'} ↗
          </a>
        </article>

        <article
          className="archive-privacy-notice"
          aria-labelledby="archive-privacy-title"
        >
          <div className="archive-privacy-kicker">
            PRIVACY FIRST // LOCAL PROCESSING
          </div>

          <h2 id="archive-privacy-title">
            {tr ? 'Arşivin sende kalır.' : 'Your archive stays yours.'}
          </h2>

          <p>
            {tr
              ? 'Seçtiğin dosyalar tarayıcında analiz edilir. Uygulama arşiv içeriğini Cloudflare’a veya başka bir uygulama sunucusuna göndermez ve kalıcı olarak saklamaz.'
              : 'Selected files are analyzed in your browser. The application does not send archive content to Cloudflare or another application server, and does not persist it.'}
          </p>

          <p>
            {tr
              ? 'Cloudflare Workers Free (Static Assets) statik site dosyalarını sunarken IP adresi ve istek meta verileri gibi teknik erişim verilerini işleyebilir. Bu, cihazındaki arşiv analizinden ayrı bir işlemdir.'
              : 'Cloudflare Workers Free (Static Assets) may process technical access data such as IP addresses and request metadata while serving the static site. This is separate from archive analysis on your device.'}
          </p>

          <p>
            {tr
              ? 'Yalnızca kullanmaya yetkili olduğun arşivleri seç. Paylaşım kartlarını yayımlamadan önce kontrol et.'
              : 'Only select archives you are authorized to use. Review your sharing cards before publishing them.'}
          </p>

          {onLegal && (
            <button
              type="button"
              className="archive-legal-button"
              onClick={onLegal}
            >
              {tr
                ? 'Gizlilik, KVKK ve kullanım koşulları'
                : 'Privacy, data protection and terms'}{' '}
              ↗
            </button>
          )}
        </article>

        <label className="upload-option">
          <span className="upload-symbol" aria-hidden="true">
            [DIR]
          </span>

          <strong>{tr ? 'Data klasörünü seç' : 'Select data folder'}</strong>

          <small>{tr ? 'Önerilen yöntem' : 'Recommended method'}</small>

          <input
            type="file"
            multiple
            ref={(element) => {
              element?.setAttribute('webkitdirectory', '');
            }}
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);

              event.currentTarget.value = '';

              if (files.length) onSelect(files);
            }}
          />
        </label>

        <label className="upload-option secondary-upload">
          <span className="upload-symbol" aria-hidden="true">
            [.JS]
          </span>

          <strong>
            {tr ? 'Dosyaları kendin seç' : 'Select individual files'}
          </strong>

          <small>tweets.js, tweets-part1.js...</small>

          <input
            type="file"
            accept=".js"
            multiple
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);

              event.currentTarget.value = '';

              if (files.length) onSelect(files);
            }}
          />
        </label>

        <details className="archive-guide">
          <summary>
            {tr ? 'Hangi dosyalar gerekli?' : 'Which files are required?'}
          </summary>

          <p>
            {tr
              ? 'Gerekli: tweets.js ve varsa tüm tweet parçaları.'
              : 'Required: tweets.js and all available tweet parts.'}
          </p>

          <p>{tr ? 'İsteğe bağlı:' : 'Optional:'}</p>

          <code>like.js, follower.js, following.js, block.js, mute.js</code>
        </details>

        <p className="privacy-label">
          {tr
            ? 'Dosyaların cihazından ayrılmaz. Analiz tarayıcında yapılır.'
            : 'Your files stay on your device. Analysis runs in your browser.'}
        </p>
      </section>
    </main>
  );
}
