# Hukuki Dokümantasyon / Legal Documentation

Son inceleme / Last review: 6 Aralık 2026 / 6 December 2026

Bu belge yayıma hazırlık notudur; hukuki görüş, mutlak güvenlik, anonimlik veya mevzuata uyum garantisi değildir. / This document is a publication-readiness record, not legal advice or a guarantee of absolute security, anonymity or legal compliance.

## Veri sorumlusu / Data controller

- Selin Pir
- `exartateex@gmail.com`

## İşleme katmanlarının ayrımı / Separation of processing layers

1. **Yerel arşiv analizi / Local archive analysis:** Arşiv içeriği ve analiz sonuçları kullanıcının tarayıcısında Web Worker ile işlenir. Mevcut uygulama bu içeriği proje sahibine, Cloudflare'a veya başka bir uygulama sunucusuna göndermez ve kalıcı depolamaya yazmaz.
2. **Statik barındırma / Static hosting:** Cloudflare Workers Free (Static Assets) yalnızca derlenmiş statik dosyaları sunmak için esas alınmıştır. Pages Functions, KV, veritabanı, Web Analytics, uygulama backend'i veya kullanıcı arşivi alan bir endpoint kullanılmaz.
3. **Teknik erişim verileri / Technical access data:** Cloudflare, site isteklerini sunarken IP adresi, trafik yönlendirme verisi, sistem yapılandırması ve istek/güvenlik meta verileri gibi teknik verileri işleyebilir. Bu veriler arşiv içeriği ve yerel analiz sonuçlarından farklıdır.

The archive and derived reports remain in the browser's working memory. Cloudflare may separately process limited technical access data required to serve and secure the static site. These two processing contexts must not be described as the same data flow.

## Politika tutarlılığı / Policy consistency

- Gizlilik politikası, KVKK/GDPR aydınlatması, kullanım koşulları ve yükleme ekranı yerel analiz ile hosting erişim verilerini ayrı açıklar.
- Veri sorumlusu ve iletişim bilgileri korunmuştur.
- Kullanıcı yalnızca kullanmaya yetkili olduğu arşivi seçmeli ve paylaşım kartını yayımlamadan önce incelemelidir.
- Eğlence amaçlı analizler bilimsel değerlendirme veya gerçek tahmin olarak sunulmaz.
- Bağımsız proje ve marka sahipliği beyanları korunmuştur.
- Üçüncü taraf bildirimlerinin kanonik kaynağı `public/THIRD_PARTY_LICENSES.txt` dosyasıdır; dosya değiştirilmemiştir.

## Yayın engelleri / Publication blockers

| Durum   | Konu                                      | Gerekli doğrulama                                                                                                                                                                                                                                                                                           |
| ------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PENDING | Teknik erişim kayıtlarının saklama süresi | Cloudflare Workers Free (Static Assets) proje hesabındaki etkin ürünler, log erişimi/yapılandırması ve bağlayıcı hizmet koşulları üzerinden kesin süre belirlenmeli. Genel Cloudflare metinlerindeki “limited period” ifadesi proje için kesin süre kabul edilmemeli.                                                         |
| PENDING | Yurt dışı aktarım mekanizması             | Aktarım ülkeleri/alıcıları, Cloudflare ve alt işleyen rolleri, güncel Self-Serve sözleşmesi ile DPA'nın proje hesabına uygulanması ve KVKK/GDPR kapsamındaki mekanizma/ek güvenceler doğrulanmalı. DPA'da bir mekanizmanın bulunması, proje için kendiliğinden yeterli veya uygulanabilir kabul edilmemeli. |
| PENDING | Nihai hukuki dayanak değerlendirmesi      | Teknik erişim verileri için meşru menfaat değerlendirmesi ve gerektiğinde dengeleme testi, gerçek production alan adı/yapılandırması üzerinden tamamlanmalı.                                                                                                                                                |

Bu PENDING maddeler tamamlanmadan hukuki metinler “nihai” veya “mevzuata tam uyumlu” olarak sunulmamalıdır.

## Kısa SSS / Short FAQ

- **Arşiv yükleniyor mu? / Is the archive uploaded?** Mevcut uygulama akışında hayır; analiz cihazdaki Web Worker içinde yapılır. / Not in the current flow; analysis runs in a Web Worker on the device.
- **Cloudflare ne işliyor? / What does Cloudflare process?** Arşivi değil, statik siteyi sunmaya ilişkin sınırlı teknik erişim verilerini işleyebilir. / Not the archive; it may process limited technical access data used to serve the static site.
- **Tam anonimlik veya güvenlik garantisi var mı? / Is anonymity or security guaranteed?** Hayır. / No.
- **PNG ne olur? / What happens to the PNG?** Tarayıcıda oluşturulur; indirilen veya paylaşılan kopyaların yönetimi kullanıcıya ve hedef platforma aittir. / It is generated in the browser; downloaded or shared copies are controlled by the user and receiving platform.

## Resmî Cloudflare kaynakları / Official Cloudflare sources

- [Cloudflare Workers pricing](https://developers.cloudflare.com/pages/functions/pricing/) — statik asset istekleri Free ve ücretli planlarda ücretsiz/sınırsız; Functions ayrı bir çalışma modelidir.
- [Cloudflare Privacy Policy](https://www.cloudflare.com/privacypolicy/) — son kullanıcı trafiğinde IP, trafik yönlendirme ve sistem yapılandırması gibi teknik veriler işlenebilir.
- [Cloudflare GDPR FAQ](https://www.cloudflare.com/trust-hub/gdpr/) — teknik metadata ABD ve Avrupa'da sınırlı bir süre işlenebilir; proje için kesin saklama süresi vermez.
- [Cloudflare Customer DPA](https://www.cloudflare.com/cloudflare-customer-dpa/) — aktarım hükümleri içerir; proje hesabına uygulanabilirliği ayrıca doğrulanmalıdır.
