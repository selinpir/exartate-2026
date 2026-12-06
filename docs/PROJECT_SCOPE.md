# Proje Kapsamı

## Amaç

eXartate 2026, kullanıcıların Twitter/X arşivlerinden kişiselleştirilmiş, eğlenceli ve paylaşılabilir yıllık istatistikler üretmesini sağlayacak responsive bir web uygulamasıdır. Ürün tamamen ücretsiz, mobile-first ve Türkçe/İngilizce destekli olacaktır.

Uygulama privacy-first bir client-side social media analytics engine olarak tasarlanır: ham arşiv ve analiz sonuçları sunucuya gönderilmez, kalıcı olarak saklanmaz ve tüm analiz kullanıcının tarayıcısında yapılır.

## Uygulanan özellikler

- Yıllık aktivite istatistikleri
- Tweet, reply, retweet ve quote dağılımları
- Günlük ve aylık aktivite analizleri
- Viral tweet ve etkileşim istatistikleri
- En çok konuşulan tweet
- Sosyal çevre istatistikleri
- Kelime ve emoji analizleri
- Twitter Auran / Twitter Aura (`twitterAura`, Aura Skoru / Aura Score)
- Twitter DNA
- Twitter karakter tipleri
- Twitter Bingo
- Twitter Eras
- Twitter Galaxy
- Twitter Awards
- Twitter Report Card
- Twitter Museum
- Internet Passport
- Yerel PNG paylaşım kartları

## Mevcut implementasyon

Metin analizi, Yılın Takıntısı, Twitter Auran, Twitter DNA, karakter tipi, Twitter Bingo, Twitter Eras, Twitter Galaxy, Twitter Awards, Twitter Report Card, Internet Passport ve Extended Wrapped analizleri istemci tarafında uygulanmıştır. `StoryPlayer`, açılış dahil 12 hikâyeyi Türkçe ve İngilizce sunar; eksik ölçümler tahmin edilmez ve veri yeterliliğine göre boş/erişilemez durumları gösterilir.

Mevcut hikâye ve genel özet için 1080×1920 ve 1080×1080 PNG kartları cihazda oluşturulur. Yerel performans, erişilebilirlik, güvenlik, gizlilik ve hukuki dokümantasyon denetimleri tamamlanmıştır; gerçek WebKit/cihaz, production Cloudflare edge ve bazı hukuki doğrulamalar beklemektedir. Deployment yapılmamıştır.

## Kapsam dışı

- Backend, veritabanı ve sunucu tarafı veri işleme
- Üyelik, giriş sistemi ve OAuth
- Twitter API veya harici içerik üretim/çıkarım servisleri
- Analytics, telemetry veya kullanıcı takip servisleri
- Twitter ikizi ve kullanıcı eşleştirme sistemleri
- Siyasi görüş, din, etnik köken, cinsel yönelim, sağlık veya psikolojik durum çıkarımları
- Özel mesaj analizi
- Romantik ilişki veya kişiler arası yakınlık tahminleri
