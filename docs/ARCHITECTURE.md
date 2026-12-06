# Mimari

## Genel yaklaşım

eXartate 2026, Cloudflare Workers üzerinde statik olarak sunulması hedeflenen React + TypeScript + Vite uygulamasıdır. Uygulamanın çalışma zamanı tamamen tarayıcıdadır; backend, veritabanı veya kullanıcı verisi alan bir API katmanı bulunmaz.

## Veri akışı

1. Kullanıcı Twitter/X arşivini kendi cihazında seçer.
2. Arşiv güvenlik ve boyut kontrollerinden geçirilir.
3. İzin verilen arşiv girdileri veri olarak okunur; arşivdeki JavaScript hiçbir zaman çalıştırılmaz.
4. Parser katmanı kaynak biçimini güvenli, tipli şemalara dönüştürür.
5. Normalization katmanı sürüm ve biçim farklılıklarını ortak modele taşır.
6. Analytics katmanı yalnızca gerekli, minimize edilmiş veri üzerinde istatistik üretir.
7. UI, analiz sonuçlarını Extended Wrapped finali dahil 12 hikâyelik `StoryPlayer` akışında gösterir.
8. Kullanıcı isterse mevcut hikâye veya genel özet için ayrı 1080×1920 ya da 1080×1080 render yüzeyi oluşturulur; PNG dönüşümü lazy-load edilen istemci modülünde yapılır.
9. Sekme kapandığında veya akış sıfırlandığında ham veri, sonuçlar ve geçici paylaşım kaynakları çalışma belleğinden bırakılır.

Adım 2–6, yerel File/Blob alan Worker API’sinde uygulanmıştır. Okuyucu `ArchiveData`, normalizasyon `NormalizedArchive`, analiz hattı `AnalysisReports` üretir. [Arşiv biçimi](ARCHIVE_FORMAT.md) · [Veri modeli](DATA_MODEL.md)

## Katmanlar

- `src/app`: uygulama kabuğu ve üst düzey bağlama
- `src/components`: tekrar kullanılabilir sunum bileşenleri
- `src/pages`: sayfa düzeyindeki UI bileşimi
- `src/features`: ürün özelliklerinin kendi sınırları içindeki modülleri
- `src/core/parsers`: güvenli arşiv ve kaynak biçimi ayrıştırma
- `src/core/schemas`: çalışma zamanı doğrulama şemaları ve veri sözleşmeleri
- `src/core/normalization`: ortak veri modeline dönüşüm
- `src/core/analytics`: UI'dan bağımsız analiz fonksiyonları
- `src/core/security`: dosya ve içerik güvenliği kontrolleri
- `src/workers`: hesaplama yoğun işleri yürütecek Web Worker girişleri
- `src/i18n`: merkezi Türkçe ve İngilizce kullanıcı metinleri

## Web Worker yaklaşımı

Her işlem kendi Worker’ında yürür. İstemci okuma, normalizasyon ve analiz için ortak süre sınırını ve iptali yönetir. İstenen moda göre tek bir sonuç gönderilir. Analiz modüllerinin girdisi dönem tweetleri, tarihi bilinmeyen beğeniler, hesap snapshot’ı, veri yeterliliği ve kalite raporudur.

`REPORTS` ve `REPORTS_FILES` komutları okuma, normalizasyon, aktivite, etkileşim ve Wrapped analizlerini aynı geçici Worker görevi içinde tamamlar. UI yalnızca tipli `AnalysisReports` sonucunu alır; ham arşiv React bileşenlerine taşınmaz.

## Hikâye yerleşimi

`StoryPlayer`, navigasyon kontrollerini `data-share-surface="story"` ile işaretlenen hikâye render yüzeyinden ayırır. Canvas dinamik viewport yüksekliğini ve safe-area değerlerini kullanır; uzun veya büyütülmüş içerik kaybolmak yerine hikâye içindeki erişilebilir kaydırma alanında kalır. İkincil günlük takvim, ayrıntılı sıralama, hesaplama açıklaması ve sonuç listeleri doğal `details` panellerinde sunulur.

Paylaşım paneli ekrandaki kaydırma alanını görüntülemez. `AnalysisReports` içindeki minimize edilmiş birincil verilerden kişisel kimlik, ham metin, navigasyon ve açılır kontroller içermeyen sabit boyutlu `ShareCard` üretir. `html-to-image` yalnızca kullanıcı paneli açtığında yüklenir; aynı anda tek PNG işi çalışır. Web Share dosya desteği `navigator.canShare` ile doğrulanır, aksi durumda yerel indirme kullanılır.

## Sınırlar

Analiz mantığı React bileşenlerinden bağımsız, saf ve test edilebilir TypeScript fonksiyonları olarak tutulur. UI dili ile tweet dili ayrı kavramlardır. Ağ, kalıcı depolama ve arşiv içeriği çalıştırma mimarinin güven sınırının dışındadır.
