import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

interface Props {
  onBack: () => void;
}

const OPERATOR = 'Selin Pir';
const CONTACT_EMAIL = 'exartateex@gmail.com';

const sections = {
  tr: [
    {
      title: '01. Gizlilik Politikası',
      paragraphs: [
        'eXartate 2026, Twitter/X arşivlerinden kişisel yıl sonu istatistikleri oluşturan bağımsız bir internet projesidir.',
        'Seçtiğiniz arşiv dosyaları tarayıcınızda yerel olarak analiz edilir. Mevcut uygulama akışı arşiv içeriğini proje sahibine, Cloudflare’a veya başka bir uygulama sunucusuna göndermez ve kalıcı olarak saklamaz.',
        'Analiz sonuçları geçici olarak tarayıcı belleğinde tutulur. Analizi sıfırladığınızda, uygulamadan çıktığınızda veya sayfayı kapattığınızda veri referansları bırakılır; fiziksel belleğin geri kazanılma zamanı tarayıcıya bağlıdır.',
        'Cloudflare Workers Free (Static Assets) yalnızca statik uygulama dosyalarını sunmak için kullanılacaktır. Uygulama Pages Functions, KV, veritabanı, Cloudflare Web Analytics veya benzeri bir sunucu tarafı depolama ya da izleme özelliği kullanmaz.',
        'Siteye eriştiğinizde Cloudflare, statik dosyaları sunmak ve ağı işletmek için IP adresi, trafik yönlendirme verisi, sistem yapılandırması ve istek bilgileri gibi teknik erişim verilerini işleyebilir. Bu işlem, arşiv içeriğinin cihazınızdaki yerel analizinden ayrıdır.',
        'Uygulama kullanıcı hesabı, Twitter/X şifresi veya API erişim anahtarı talep etmez.',
        'Uygulama kodunda reklam, davranışsal takip veya ziyaretçi analiz sistemi kullanılmaz.',
        'PNG paylaşım kartları cihazınızda oluşturulur. İndirdiğiniz dosyalar cihazınızda kalabilir. Başka platformlarda paylaşmayı seçtiğiniz içerikler ilgili platformun gizlilik koşullarına tabidir.',
        'Kelime analizinde uygulanan filtreler tüm kişisel bilgilerin tespit edilmesini garanti etmez. Paylaşmadan önce oluşturulan görselleri kontrol ediniz.',
      ],
    },
    {
      title: '02. KVKK ve GDPR Aydınlatma Metni',
      paragraphs: [
        `Veri sorumlusu: ${OPERATOR}.`,
        `İletişim adresi: ${CONTACT_EMAIL}.`,
        'Arşiv analizi kapsamında paylaşım metinleri, tarihler, etkileşim sayıları ve desteklenen hesap istatistikleri yalnızca cihazınızda işlenir. Amaç kişisel Wrapped raporunu oluşturmaktır; uygulama bu içeriği proje sahibine veya barındırma sağlayıcısına iletmez.',
        'Web sitesine erişim sırasında barındırma ve ağ sağlayıcısı Cloudflare tarafından IP adresi, trafik yönlendirme verisi, sistem yapılandırması, HTTP istekleri ve güvenlik kayıtları gibi teknik veriler işlenebilir.',
        'Teknik erişim verilerinin işlenme amaçları web sitesinin sunulması, güvenliğinin sağlanması, kötüye kullanımın önlenmesi ve teknik sorunların giderilmesidir.',
        'Teknik erişim verileri bakımından öngörülen hukuki dayanak, gerekli ve ölçülü olduğu durumlarda veri sorumlusunun meşru menfaatidir (KVKK m.5/2-f ve uygulanabilir olduğunda GDPR m.6/1-f). Bu dayanak yayın öncesinde değerlendirilmelidir.',
        'Teknik veriler, barındırma ve güvenlik hizmetleri kapsamında Cloudflare ve alt hizmet sağlayıcıları tarafından işlenebilir. Cloudflare’ın rolü ve uygulanabilir sözleşme hükümleri, kullanılan hizmet ve proje hesabı bakımından yayın öncesinde doğrulanmalıdır.',
        'Teknik erişim kayıtlarının kesin saklama süresi doğrulanmamıştır. Süre, Cloudflare Workers Free (Static Assets) hesabının güncel yapılandırması ve bağlayıcı hizmet koşulları üzerinden yayın öncesinde belirlenmelidir.',
        'Teknik verilerin yurt dışına aktarımında uygulanacak ülke, alıcı, hukuki mekanizma ve ek güvenceler doğrulanmamıştır. Cloudflare sözleşmesi/DPA durumu ile KVKK ve uygulanabildiği ölçüde GDPR gerekleri yayın öncesinde değerlendirilmelidir.',
        'KVKK kapsamında kişisel verilerinizin işlenip işlenmediğini öğrenme, işleme hakkında bilgi isteme, işleme amacını öğrenme, aktarıldığı üçüncü kişileri bilme, düzeltme, silme veya yok edilmesini isteme ve Kanunun 11. maddesindeki diğer haklara sahipsiniz.',
        'GDPR uygulanıyorsa erişim, düzeltme, silme, işlemenin sınırlandırılması, veri taşınabilirliği, itiraz ve yetkili denetim makamına şikâyet hakları ilgili koşullar çerçevesinde kullanılabilir.',
        `Kişisel verilerinizle ilgili taleplerinizi ${CONTACT_EMAIL} adresine iletebilirsiniz.`,
        'Bu metin mutlak güvenlik, anonimlik veya mevzuata uyum garantisi vermez; proje yapılandırması ve uygulanabilir hukuk değiştikçe güncellenmelidir.',
      ],
    },
    {
      title: '03. Kullanım Koşulları',
      paragraphs: [
        'Uygulamayı yalnızca kullanmaya yetkili olduğunuz arşiv dosyalarıyla kullanınız.',
        'Başka kişilere ait arşivleri yetkisiz şekilde işlemeyiniz ve hukuka aykırı içerik paylaşmayınız.',
        'Analizler arşivde bulunan ve ölçülebilen verilere dayanır. Eksik arşivler, platform değişiklikleri veya teknik sınırlamalar nedeniyle sonuçlar eksik veya hatalı olabilir.',
        'Twitter Auran, Twitter DNA, Twitter Bingo ve 2027 senaryosu eğlence amaçlı özelliklerdir. Bilimsel kişilik değerlendirmesi, psikolojik analiz veya gerçek gelecek tahmini değildir.',
        'Bingo eşikleri ve Aura puanları platform genelindeki doğrulanmış kullanıcı ortalamalarına dayanmamaktadır.',
        'Oluşturulan paylaşım kartlarını yayımlamadan önce içeriklerini kontrol ediniz.',
        'Hizmetin kesintisiz veya hatasız çalışacağı garanti edilmez. Emredici mevzuattan doğan haklarınız saklıdır.',
        'Uygulamanın güvenliğini bozmayı, yetkisiz erişim sağlamayı veya hizmeti kötüye kullanmayı amaçlayan işlemlere izin verilmez.',
      ],
    },
    {
      title: '04. Bağımsız Proje Beyanı',
      paragraphs: [
        'eXartate 2026 bağımsız bir projedir. X Corp., Twitter veya Spotify tarafından geliştirilmemiş, desteklenmemiş veya onaylanmamıştır.',
        'Twitter, X, Spotify ve diğer üçüncü taraf marka adları ilgili hak sahiplerine aittir.',
        'Proje, Twitter/X arşivleri üzerinden eğlence amaçlı kişisel istatistikler üretir. Resmî bir Twitter/X hizmeti değildir.',
      ],
    },
    {
      title: '05. Kısa SSS',
      paragraphs: [
        'Arşivim yükleniyor mu? Mevcut uygulama akışında hayır. Seçilen dosyalar Web Worker içinde cihazınızda işlenir ve bir uygulama sunucusuna gönderilmez.',
        'Cloudflare hangi verileri görebilir? Arşiv içeriğini değil; siteyi sunmak için gerekli IP adresi ve istek/bağlantı meta verileri gibi teknik erişim verilerini işleyebilir.',
        'Tam anonimlik veya güvenlik garanti ediliyor mu? Hayır. Yerel işleme veri aktarımını azaltır ancak mutlak anonimlik, güvenlik veya mevzuata uyum garantisi değildir.',
        'PNG dosyası nerede kalır? Tarayıcınızda oluşturulur; indirdiğiniz veya başka bir platformda paylaştığınız kopyaların yönetimi size ve ilgili platforma aittir.',
      ],
    },
    {
      title: '06. Üçüncü Taraf Lisansları',
      paragraphs: [
        'Açık kaynak bileşenlere ait üçüncü taraf telif ve lisans bildirimleri THIRD_PARTY_LICENSES.txt dosyasında yayımlanır ve geçerliliğini korur.',
      ],
    },
  ],

  en: [
    {
      title: '01. Privacy Policy',
      paragraphs: [
        'eXartate 2026 is an independent internet project that generates personal year-in-review statistics from Twitter/X archives.',
        'Selected archive files are analyzed locally in your browser. The current application flow does not send archive content to the project operator, Cloudflare or another application server, and does not persist it.',
        'Analysis results are held temporarily in browser memory. Data references are released when you reset the analysis, exit the application or close the page; the browser controls when physical memory is reclaimed.',
        'Cloudflare Workers Free (Static Assets) will be used only to serve static application files. The application does not use Pages Functions, KV, a database, Cloudflare Web Analytics or a similar server-side storage or tracking feature.',
        'When you access the site, Cloudflare may process technical access data such as IP addresses, traffic-routing data, system configuration and request information to serve static files and operate its network. This is separate from local archive analysis on your device.',
        'The application does not request user accounts, Twitter/X passwords or API access keys.',
        'The application code does not include advertising, behavioral tracking or visitor analytics systems.',
        'PNG sharing cards are generated on your device. Downloaded files may remain on your device. Content you choose to share is subject to the privacy terms of the receiving platform.',
        'Vocabulary filters cannot guarantee detection of all personal information. Review generated images before sharing them.',
      ],
    },
    {
      title: '02. KVKK and GDPR Privacy Notice',
      paragraphs: [
        `Data controller: ${OPERATOR}.`,
        `Contact: ${CONTACT_EMAIL}.`,
        'Archive analysis processes post text, dates, engagement counts and supported account statistics only on your device to generate your personal Wrapped report. The application does not transmit this content to the operator or hosting provider.',
        'When you access the website, Cloudflare, the hosting and network provider, may process technical data including IP addresses, traffic-routing data, system configuration, HTTP requests and security logs.',
        'Technical access data may be processed to deliver and secure the website, prevent abuse and resolve technical problems.',
        'The proposed legal basis for necessary and proportionate technical data processing is the controller’s legitimate interests under Article 5(2)(f) of the Turkish Personal Data Protection Law and, where applicable, Article 6(1)(f) GDPR. This basis must be assessed before publication.',
        'Technical data may be processed by Cloudflare and its subprocessors for hosting and security purposes. Cloudflare’s role and the applicable contractual terms must be verified for the selected service and project account before publication.',
        'The exact retention period for technical access logs has not been verified. It must be determined before publication from the current Cloudflare Workers Free (Static Assets) account configuration and binding service terms.',
        'The destination, recipient, legal mechanism and supplementary safeguards for international transfers of technical data have not been verified. The Cloudflare contract/DPA status and the requirements of KVKK and, where applicable, GDPR must be assessed before publication.',
        'Under the Turkish Personal Data Protection Law (KVKK), you have the rights specified in Article 11, including requesting information about processing, recipients, correction, deletion and other applicable remedies.',
        'Where GDPR applies, you may exercise applicable rights of access, rectification, erasure, restriction, data portability, objection and complaint to a competent supervisory authority.',
        `Privacy-related requests may be submitted to ${CONTACT_EMAIL}.`,
        'This notice does not guarantee absolute security, anonymity or legal compliance and must be updated when the project configuration or applicable law changes.',
      ],
    },
    {
      title: '03. Terms of Use',
      paragraphs: [
        'Use the application only with archive files you are authorized to use.',
        'Do not process other people’s archives without authorization or share unlawful content.',
        'Results depend on measurable information available in the archive. Missing data, platform changes and technical limitations may result in incomplete or inaccurate statistics.',
        'Twitter Aura, Twitter DNA, Twitter Bingo and the 2027 scenario are entertainment features. They are not scientific personality assessments, psychological analyses or actual predictions.',
        'Bingo thresholds and Aura scores are not based on verified platform-wide user averages.',
        'Review generated sharing cards before publishing them.',
        'Uninterrupted or error-free operation is not guaranteed. Your mandatory statutory rights remain unaffected.',
        'Activities intended to compromise application security, gain unauthorized access or abuse the service are prohibited.',
      ],
    },
    {
      title: '04. Independent Project Disclaimer',
      paragraphs: [
        'eXartate 2026 is an independent project. It is not developed, sponsored or endorsed by X Corp., Twitter or Spotify.',
        'Twitter, X, Spotify and other third-party brand names belong to their respective owners.',
        'The project generates personal entertainment statistics from Twitter/X archives. It is not an official Twitter/X service.',
      ],
    },
    {
      title: '05. Short FAQ',
      paragraphs: [
        'Is my archive uploaded? Not in the current application flow. Selected files are processed on your device inside a Web Worker and are not sent to an application server.',
        'What can Cloudflare see? Not the archive content; it may process technical access data such as IP addresses and request/connection metadata needed to serve the site.',
        'Is complete anonymity or security guaranteed? No. Local processing reduces data transfers but is not a guarantee of absolute anonymity, security or legal compliance.',
        'Where does the PNG remain? It is generated in your browser; copies you download or share to another platform are managed by you and the receiving platform.',
      ],
    },
    {
      title: '06. Third-Party Licenses',
      paragraphs: [
        'Third-party copyright and license notices for open-source components are published in THIRD_PARTY_LICENSES.txt and remain applicable.',
      ],
    },
  ],
};

export function LegalPage({ onBack }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');

  const content = sections[tr ? 'tr' : 'en'];

  return (
    <main className="wrapped-home legal-page">
      <header className="retro-header">
        <span className="brand">@exartate</span>

        <LanguageSwitcher />
      </header>

      <section className="legal-container">
        <button type="button" className="legal-back-button" onClick={onBack}>
          ← {tr ? 'GERİ DÖN' : 'GO BACK'}
        </button>

        <div className="legal-window">
          <header className="legal-window-header">
            <span>LEGAL_NOTICE.TXT</span>
            <span aria-hidden="true">□ ×</span>
          </header>

          <div className="legal-window-body">
            <div className="legal-kicker">PRIVACY FIRST // 2026</div>

            <h1>{tr ? 'Gizlilik ve Kullanım Koşulları' : 'Privacy & Terms'}</h1>

            {content.map((section) => (
              <section className="legal-section" key={section.title}>
                <h2>{section.title}</h2>

                {section.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </section>
            ))}
          </div>
        </div>
      </section>

      <footer className="retro-footer">
        <div className="checkerboard" />

        <p>EXARTATE 2026 · INDEPENDENT PROJECT</p>
      </footer>
    </main>
  );
}
