**Türkçe** | [English](README.en.md)

# eXartate 2026

**How attached were you?**

Twitter/X kullanıcılarının yıl boyunca bıraktıkları dijital izleri keşfedebilecekleri, kişiselleştirilmiş bir yıl sonu özeti.

eXartate, Twitter/X arşivlerindeki verileri analiz ederek paylaşım alışkanlıklarını, etkileşimleri ve internet kültürünü 12 farklı interaktif hikâyeye dönüştürür.

Uygulamanın görsel tasarımı klasik Twitter ve retro internet arayüzlerinden ilham alır.

## Özellikler

| Hikâye | İçerik |
|---|---|
| Hoş Geldin | İnternet yılının başlangıcı |
| Twitter Karnen | Aktivite ve etkileşim istatistikleri |
| Twitter Dönemlerin | Yıl içerisindeki aktivite değişimleri |
| İnternet Sözlüğün | En sık kullanılan kelimeler, ifadeler ve emojiler |
| Yılın Takıntısı | Kelime ve ifade eşleştirmesine dayanan konu analizi |
| Twitter DNA | Paylaşım alışkanlıklarına dayanan eğlenceli karakter analizi |
| Twitter Auran | Aktiviteye dayalı dijital aura |
| Twitter Galaksin | Etkileşimlerin görselleştirilmesi |
| Twitter Ödüllerin | Kişiselleştirilmiş başarılar |
| Twitter Bingo | Paylaşım alışkanlıklarına dayalı bingo tablosu |
| İnternet Pasaportun | Kişisel dijital pasaport |
| Extended Wrapped | Altı ek analiz ve kurgusal 2027 senaryosu |

### Paylaşım

- Orijinal hikâye tasarımlarıyla PNG indirme
- Genel yıl özeti oluşturma
- 1080 × 1920 hikâye formatı
- 1080 × 1080 kare format
- Mobil uyumlu arayüz
- Türkçe ve İngilizce dil desteği

## Kullanılan Teknolojiler

| Teknoloji | Kullanım Alanı |
|---|---|
| React | Kullanıcı arayüzü |
| TypeScript | Tip güvenli uygulama geliştirme |
| Vite | Geliştirme ve derleme |
| Web Workers | Arşiv işleme ve analiz |
| i18next | Çoklu dil desteği |
| html-to-image | PNG oluşturma |
| Vitest | Otomatik testler |
| Testing Library | Bileşen testleri |
| axe-core | Erişilebilirlik testleri |
| ESLint & Prettier | Kod kalitesi ve biçimlendirme |

## Sistem Mimarisi

```text
Twitter/X Arşivi
        |
        v
Dosya Doğrulama ve Ayrıştırma
        |
        v
Veri Normalizasyonu
        |
        v
Analiz Motoru (Web Worker)
        |
        v
Yapılandırılmış Analiz Raporları
        |
        v
İnteraktif Hikâyeler
        |
        v
PNG Oluşturma
```

Arşivlerin ayrıştırılması, normalizasyonu ve analiz edilmesi tarayıcı içerisinde gerçekleştirilir.

Uygulama herhangi bir backend, veritabanı, kullanıcı hesabı, Twitter API entegrasyonu veya harici yapay zekâ servisi kullanmaz.

## Gizlilik Yaklaşımı

Proje, Privacy by Design ve Data Minimization prensipleri gözetilerek geliştirilmiştir.

- Arşivlerin istemci tarafında işlenmesi
- İzin verilen dosya ve veri alanlarının kullanılması
- Geçici tarayıcı belleği
- Kalıcı arşiv depolaması yapılmaması
- Uygulama seviyesinde kullanıcı takibi yapılmaması
- Paylaşım görsellerinin cihaz üzerinde oluşturulması

Eksik arşiv verileri için istatistik uydurulmaz. Konu analizi önceden tanımlanmış kelime kategorilerine dayanır. Karakter analizleri ve gelecek senaryoları eğlence amaçlıdır.

Metin filtreleri tüm kişisel bilgileri tespit etmeyi garanti etmediğinden paylaşım görselleri yayımlanmadan önce kontrol edilmelidir.

## Kurulum

Node.js LTS ve npm gereklidir.

```bash
npm ci
npm run dev
```

Terminalde belirtilen yerel adres üzerinden uygulamaya erişilebilir.

### Production Build

```bash
npm run build
npm run preview
```

Derlenen uygulama dosyaları `dist` klasöründe oluşturulur.

## Testler

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm audit
```

Proje kapsamında arşiv ayrıştırma, normalizasyon, analiz algoritmaları, güvenlik, gizlilik, erişilebilirlik ve PNG oluşturma testleri bulunmaktadır.

## Performans

Önceki sürümde sentetik verilerle gerçekleştirilen yerel performans ölçümleri:

| Ölçüm | Sonuç |
|---|---:|
| Analiz edilen kayıt | 50.000 |
| Veri boyutu | 8,25 MB |
| Analiz süresi | 213,5 ms |
| Örneklenen heap artışı | 0,7 MiB |
| Worker iptal testi | 200.000 kayıt |

Bu sonuçlar test ortamına özgüdür ve güncel sürüm veya farklı cihazlar için performans garantisi oluşturmaz.

## Teknik Dokümantasyon

- [Sistem Mimarisi](docs/ARCHITECTURE.md)
- [Arşiv Formatı](docs/ARCHIVE_FORMAT.md)
- [Veri Modeli](docs/DATA_MODEL.md)
- [Analiz Metrikleri](docs/METRICS.md)
- [Güvenlik](docs/SECURITY.md)
- [Performans ve Erişilebilirlik](docs/PERFORMANCE.md)
- [Çoklu Dil Desteği](docs/I18N.md)
- [Geliştirme Standartları](docs/DEVELOPMENT.md)
- [Hukuki Dokümantasyon](docs/LEGAL.md)
- [Yol Haritası](docs/ROADMAP.md)

## Yayın

Uygulama Cloudflare Workers üzerinde statik olarak barındırılmak üzere tasarlanmıştır.

Arşivlerin yerel analizi, barındırma sağlayıcısının teknik erişim verilerini işlemesinden bağımsızdır.

Canlı ortam güvenlik kontrolleri, ek tarayıcı ve cihaz testleri ile nihai hukuki değerlendirme henüz tamamlanmamıştır.

## Bağımsız Proje Beyanı

eXartate bağımsız bir kişisel projedir. X Corp., Twitter veya Spotify ile resmî bir bağlantısı bulunmamaktadır.

Üçüncü taraf markalar ilgili hak sahiplerine aittir.

## Lisans

Copyright © 2026 Selin Pir. Tüm hakları saklıdır.

Kaynak kodlarının herkese açık olması, açık kaynak lisansı verildiği anlamına gelmez.

Üçüncü taraf bileşenlerin lisans ve telif bildirimleri [THIRD_PARTY_LICENSES.txt](public/THIRD_PARTY_LICENSES.txt) dosyasında bulunmaktadır.

---

**eXartate 2026 | How attached were you?**# exartate-2026
# exartate-2026
