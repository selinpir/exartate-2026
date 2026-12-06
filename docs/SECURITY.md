# Güvenlik

## Güvenlik modeli

Uygulamanın temel güvenlik varsayımı, Twitter/X arşivinin güvenilmeyen girdi olduğudur. Ham arşiv tarayıcıyı terk etmemeli; kullanıcı verisi yalnızca geçici çalışma belleğinde ve ihtiyaç duyulan en dar kapsamda işlenmelidir.

Yerel arşiv motorunun uyguladığı kontroller, format kapsamı ve test sınırları [arşiv biçimi belgesinde](ARCHIVE_FORMAT.md) açıklanır.

## Güvenli arşiv ayrıştırma

Ayrıştırıcı tam yol ve atama adına göre veri seçer. Arşivdeki `.js` metninden ayrılan JSON kayıtlarını alan bazında doğrular. `eval()`, `new Function()`, dinamik script ekleme ve güvenilmeyen HTML render etme yasaktır.

## Veri minimizasyonu

Özel mesajlar, telefon numaraları, e-posta adresleri, IP ve konum geçmişi ile adres defteri işlenmeyecektir. Bir istatistik için gerekmeyen alanlar mümkün olan en erken aşamada elenecektir. Kullanıcı verisi URL'lere, loglara, hata metinlerine veya telemetry'ye dahil edilmeyecektir.

## XSS

Arşiv metinleri güvenilmeyen düz metin olarak ele alınmalıdır. React'in varsayılan escaping davranışı korunmalı; `dangerouslySetInnerHTML` veya eşdeğer ham HTML yolları kullanılmamalıdır. Paylaşım kartı üretimi de script/HTML çalıştırmadan yerel olarak yapılır.

## ZIP bomb ve kaynak tüketimi

Merkezi sınırlar sıkıştırılmış giriş, seçilmiş dosyaların gerçek çıktısı, oran, kayıt, dizin ve işlem süresine uygulanır. Güvensiz yollar, çakışmalar ve sembolik bağlantılar reddedilir. İç içe arşivlerin içerikleri açılmaz. Verinin fiziksel bellekten geri kazanılma zamanı tarayıcıya bağlıdır.

## Bağımlılık güvenliği

Bağımlılıklar asgari tutulmalı, `package-lock.json` repository'de korunmalı ve güncellemeler inceleme ile yapılmalıdır. Güvenlik taramaları bulgu ürettiğinde etkilenen çalışma zamanı, sömürülebilirlik ve düzeltmenin geriye dönük uyumluluğu değerlendirilmelidir.

## Ağ trafiği

Uygulama çalışma zamanında harici görsel, font, script, analytics veya kullanıcı verisine bağlı ağ isteği oluşturmamalıdır. Statik uygulama dosyaları Cloudflare Workers'den alınır; arşiv içeriği herhangi bir endpoint'e gönderilmez. `public/_headers`, production için `connect-src 'none'`, `default-src 'none'`, `frame-ancestors 'none'` ve `X-Frame-Options: DENY` uygular.

Hikâyeler arşivden gelen tweet veya hesap kimlikleriyle dış bağlantı üretmez. Arşiv indirme ayarlarına giden sabit yardım bağlantısı kullanıcı eylemiyle açılabilir; URL arşiv verisi içermez.

## Kalıcı depolama

Ham veri ve analiz sonuçları LocalStorage, SessionStorage, IndexedDB, Cache Storage veya çerezlere yazılamaz. Service Worker veya tarayıcı cache davranışı eklenirse kullanıcı verisi içeren response ya da türetilmiş çıktıların cache'e girmediği doğrulanmalıdır.

## PNG paylaşımı

Paylaşım kartları ham tweet metni, kullanıcı adı, hesap/tweet kimliği, konum veya saat dilimi içermez; yalnızca minimize edilmiş `AnalysisReports` değerlerini kullanır. PNG, `html-to-image` ile tarayıcıda üretilir; font gömme kapalıdır ve harici kaynak alınmaz. Blob ve object URL yalnızca panel açıkken tutulur, yeni üretimde, panel kapanışında veya analiz akışı sıfırlandığında revoke edilerek bırakılır. Web Share API yalnızca kullanıcı eylemiyle ve `navigator.canShare({ files })` doğrulamasından sonra çağrılır; hiçbir içerik otomatik paylaşılmaz veya sunucuya gönderilmez.

## Repository güvenliği

Gerçek arşivler ve kişisel veri commit edilmemelidir. Testler yalnızca `tests/fixtures/synthetic` altındaki anonim, sentetik fixture'ları kullanabilir. `.gitignore` bir savunma katmanıdır; commit öncesi içerik incelemesinin yerine geçmez.

## Final güvenlik denetimi — 6 Aralık 2026

| Kontrol                                 | Sonuç          | Kanıt / sınır                                                                                                                                                    |
| --------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gerçek tarayıcı XSS                     | PASS           | Production bundle, sentetik `<img onerror>` ve `<script>` payload: işaret çalışmadı; enjekte script/iframe/event niteliği oluşmadı.                              |
| Prototype pollution                     | PASS           | `__proto__` ve `constructor.prototype` girdileri projeksiyonda atıldı; `Object.prototype` değişmedi.                                                             |
| Zararlı bağlantı / otomatik yönlendirme | PASS           | Tek dış bağlantı sabit HTTPS hedefi ve `noopener noreferrer`; kaynakta otomatik yönlendirme sink'i yok; test URL'si değişmedi.                                   |
| Harici sunucuya veri gönderimi          | PASS           | Tam yerel rapor hattında network API'leri fail-closed stub ile çağrılmadı; production CSP `connect-src 'none'`; tarayıcı DOM'unda dış kaynak yok.                |
| Production CSP / clickjacking           | PASS / PENDING | `_headers` ve build kopyası test edildi; `frame-ancestors 'none'` + `DENY` mevcut. Cloudflare edge üzerinde canlı doğrulama deployment yapılmadığı için PENDING. |
| Network trafiğinde arşiv verisi         | PASS / PENDING | Uygulama network sink testleri PASS. Gerçek Cloudflare oturumunda paket/CDP kaydı deployment olmadığı için PENDING.                                              |
| Production loglarında kişisel veri      | PASS           | Sentetik saldırı metniyle production tarayıcı console kaydı boş; uygulama kaynaklarında console sink'i yok.                                                      |
| Supply chain / npm                      | PASS           | `npm audit`: 0; `npm audit --omit=dev`: 0 güvenlik açığı.                                                                                                        |

Güncel repository doğrulaması: TypeScript PASS, ESLint PASS, 26 dosyada 295 test PASS, production build PASS. Yayın öncesi kalan engel Cloudflare üzerinde gerçek response header, iframe ve network kaydı doğrulamasıdır.

## Final gizlilik denetimi — 6 Aralık 2026

| Kontrol                           | Sonuç   | Kanıt / sınır                                                                                                         |
| --------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------- |
| LocalStorage / SessionStorage     | PASS    | Tam sentetik analiz, çıkış ve yeni uygulama örneğinde get/set/remove/clear çağrılmadı.                                |
| IndexedDB / Cache Storage / çerez | PASS    | Fail-closed API stub'ları ve cookie getter/setter çağrılmadı.                                                         |
| Service Worker                    | PASS    | Kayıt API'si çağrılmadı; uygulamada Service Worker kaydı yok.                                                         |
| Arşiv ve analiz verisi kalıcılığı | PASS    | Veri yalnızca Worker ve React belleğinde kaldı; çıkıştan ve yeni uygulama örneğinden sonra sentetik işaret bulunmadı. |
| Worker ve referans temizliği      | PASS    | Başarı, iptal ve timeout yollarında Worker terminate edildi; handler ve watchdog temizlendi; geç sonuç yok sayıldı.   |
| Sayfa yenileme davranışı          | PASS    | Fresh mount ana ekrandan başladı; önceki analiz sonucu geri yüklenmedi.                                               |
| PNG geçici kaynakları             | PASS    | Panel kapanışı, Wrapped çıkışı ve başarılı paylaşım sonrası object URL revoke edildi.                                 |
| Fiziksel bellek geri kazanımı     | PENDING | Referanslar bırakılıyor; tarayıcı garbage collection zamanı deterministik olarak doğrulanamaz.                        |

Güncel repository doğrulaması: TypeScript PASS, ESLint PASS, 26 dosyada 295 test PASS, production build PASS.
