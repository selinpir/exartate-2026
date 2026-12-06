# eXartate 2026 — Geliştirme Standartları

Bu belge, eXartate projesinin geliştirme standartlarını ve mimari kurallarını tanımlar.

## Privacy and Security

- Ham Twitter arşivleri hiçbir koşulda sunucuya gönderilemez.
- Kullanıcı verileri ve analiz sonuçları yalnızca geçici çalışma belleğinde işlenebilir.
- Kullanıcı verileri LocalStorage, SessionStorage, IndexedDB, Cache Storage veya çerezlerde saklanamaz.
- Kullanıcı verileri URL, console log, hata mesajı veya telemetry içerisine yazılamaz.
- Özel mesajlar, telefon numaraları, e-posta adresleri, IP geçmişi, konum geçmişi ve adres defteri işlenemez.
- Arşiv içerisindeki JavaScript dosyaları çalıştırılamaz.
- Arşiv okuyucusunda yalnızca belgelenmiş tam dosya yolları ve alanlar kullanılabilir. Gerçek açılmış baytlar merkezi güvenlik limitleriyle denetlenmelidir.
- `eval()`, `new Function()` ve güvenilmeyen HTML çalıştırma yöntemleri kullanılamaz.
- Harici görseller, fontlar, scriptler veya kullanıcı verilerine bağlı ağ istekleri oluşturulamaz.
- Gerçek kişisel veri veya Twitter arşivi Git repository'sine eklenemez.
- Testlerde yalnızca sentetik ve anonim örnek veriler kullanılabilir.
- Hassas kişisel niteliklere ilişkin çıkarım yapılamaz.

## Architecture

- Backend veya veritabanı oluşturma.
- Analiz mantığını UI bileşenlerinden ayır.
- Modüler ve test edilebilir TypeScript fonksiyonları kullan.
- TypeScript strict mode'u koru.
- Gereksiz `any` kullanımından kaçın.
- Gereksiz bağımlılık ekleme.
- Kullanılmayan kod veya dosyalar üretme.
- Eksik veriler için sahte istatistikler oluşturma.
- Eksik veriyi sıfır olarak değerlendirme.

## Internationalization

- Türkçe ve İngilizce desteği zorunludur.
- İki dil için bütün kullanıcıya dönük metinler merkezi olarak yönetilmelidir.
- Kullanıcının tweet dili ile arayüz dili birbirinden bağımsızdır.
- Çeviri için harici servis kullanılmamalıdır.
- Dil tercihi yalnızca çalışma belleğinde tutulmalı, kalıcı depolamaya yazılmamalıdır.
- Analiz katmanı çevrilmiş metin yerine dil bağımsız ve kararlı kimlikler üretmelidir.

## UI and Design

- Mobile-first yaklaşım uygulanmalıdır.
- Telefon, tablet ve masaüstü uyumluluğu sağlanmalıdır.
- Erişilebilirlik gereksinimleri dikkate alınmalıdır.
- Tasarım uygulama kararları, kullanıcının onayladığı tasarım yönü içinde geliştirici tarafından belirlenebilir.
- Açıkça istenmedikçe nihai renk paleti, tipografi, logo veya animasyon tasarlanmayacaktır.
- Spotify veya X'in görsel kimliği birebir kopyalanmayacaktır.

## Design Quality Policy

Proje özgün retro internet tasarım kimliğini korumalı ve jenerik arayüz şablonlarından kaçınmalıdır.

### Avoid

- Generic template aesthetics.
- Unnecessary purple and blue gradients.
- Excessive glassmorphism, glow effects and shadows.
- Repetitive rounded card layouts.
- Excessive pills, badges and decorative icons.
- Generic SaaS landing page compositions.
- Random decorative illustrations.
- Excessive emojis.
- Generic marketing copy.
- Repetitive bento grids.
- Direct imitation of Spotify Wrapped.
- Decorative elements without a meaningful visual or functional purpose.

### Design Principles

- Original, intentional and human-designed visual identity.
- Editorial and experimental graphic design.
- Strong typographic hierarchy.
- Custom data visualizations.
- Intentional whitespace.
- Distinct visual compositions for individual Wrapped stories.
- Meaningful motion and transitions.
- Mobile-first composition.
- High-quality, shareable poster-like visual outputs.
- Accessible contrast and readable typography.
- Consistent visual identity without repetitive layouts.
- Authentic Turkish and English copywriting.

### Design Baseline

- Mevcut retro internet görsel kimliği, renk paleti, tipografi ve hikâye kompozisyonları onaylı temel tasarımdır.
- Açık bir tasarım görevi verilmeden genel arayüzü yeniden tasarlama.
- Büyük estetik değişiklikleri ayrı inceleme ve onay olmadan uygulama.
- Bu kurallar sonraki tüm geliştirme aşamalarında geçerlidir.

## Development Workflow

- Yalnızca mevcut görev kapsamında çalış.
- Sonraki aşamaları kendiliğinden uygulama.
- İlgisiz dosyaları değiştirme.
- Mevcut çalışan özellikleri bozma.
- Yeni özellikler için uygun testler yaz.
- Test hatalarını gizleme veya testleri devre dışı bırakma.
- Her aşamada lint, typecheck, test ve build kontrollerini çalıştır.
- Açıkça istenmedikçe Git commit veya push yapma.
- Tamamlanan ve tamamlanamayan işlemleri dürüstçe raporla.
