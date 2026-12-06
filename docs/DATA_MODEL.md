# Normalizasyon veri modeli

## Giriş ve çıkış

`normalizeArchive(input: ArchiveData, options?: PeriodOptions)` arşiv okuyucusunun alanları seçilmiş sonucunu alır. Başarıda `{ ok: true, data: NormalizedArchive }`, hatada `{ ok: false, code }` döner. Normalizasyon girdiyi değiştirmez. Normal tarayıcı giriş noktası aynı işlemi Worker'da yapar.

```ts
const client = new ArchiveWorkerClient();
const result = await client.startNormalized(file, {
  year: 2026,
  timezone: 'Europe/Istanbul',
});
if (result.ok) {
  const { tweets, undatedLikes, snapshot, capabilities, period, report } =
    result.data;
}
```

| Çıktı              | Kapsam                                                                    |
| ------------------ | ------------------------------------------------------------------------- |
| `tweets`           | Seçilen yerel takvim yılında, tarihi geçerli ve tekilleştirilmiş kayıtlar |
| `undatedLikes`     | Arşiv genelinde benzersiz beğenilen tweet kimlikleri                      |
| `snapshot`         | Arşivde gözlenen hesap listelerinin sayıları ve bilinmeyen gözlem tarihi  |
| `capabilities`     | Okuyucunun kaynak ve sayaç yeterliliği                                    |
| `period`, `report` | Dönem sınırları, kapsam belirsizliği ve veri kalitesi                     |

## Kimlikler, metin ve sayaçlar

Tweet, kullanıcı ve ilişki kimlikleri kaynaktaki 1–20 ASCII rakamını aynen koruyan string değerlerdir. Sayısal kimlik veya eksik birincil kimlik taşıyan satır atlanır. İsteğe bağlı ilişki alanındaki hata yalnızca ilişkiyi etkiler. Ham nesne ve fazladan alanlar sonuca kopyalanmaz.

`NormalizedTweet` içinde `id`, tek UTC zamanı olan `timestamp` (milisaniye), `text`, ilişki kimlikleri, tür kanıtı ve `metrics` bulunur. Boş metin `null` olur. Diğer metin, boşluklar, Türkçe karakterler ve emoji dahil, kaynaktaki biçimini korur. HTML yorumlama, URL açma veya metin analizi yapılmaz.

`likeCount` ve `retweetCount` için okuyucunun kabul ettiği negatif olmayan güvenli tam sayılar ve 1–16 basamaklı ondalık dizgeler kullanılır. Gerçek sıfır korunur. Eksik, null, boş, kesirli, negatif, kısmen sayısal veya güvenli aralık dışındaki değerler `null` olur. Kalite sayımında alan durumları `valid`, `missing`, `null`, `empty`, `invalid` olarak ayrılır. Okuyucunun daha önce elediği bir alanın özgün değeri geri getirilemez. Kaynak genelindeki yeterlilik bilgisi ayrıca korunur.

Mevcut profilde `replyCount`, `quoteCount`, `impressionCount`, `retweetedTweetId`, `mentions` ve `hashtags` daima `null` değerindedir. Mention veya hashtag içeren metin aynen kalır. Yapılandırılmış entity desteği için ayrı bir allowlist ve şema kararı gerekir.

## Tarih ve analiz dönemi

Okuyucu profilindeki İngilizce Twitter tarihi elle ayrıştırılır. Örneğin `Thu Jan 01 00:01:00 +0200 2026` değeri UTC'de 31 Aralık 2025 saat 22.01'e karşılık gelir. Ay, gün, haftanın günü, saat, dakika, saniye ve ofset doğrulanır. Tarayıcıya belirsiz bir tarih metni verilmez. Eksik/geçersiz tarihli tweetler kalite raporunda sayılır ve dönem dizisine girmez.

Varsayılan yıl 2026'dır. 1000–9998 arası tam yıllar desteklenir. Saat dilimi açık bir IANA adı veya UTC olabilir. İsim verilmediğinde `Intl.DateTimeFormat` yerel ortamın saat dilimini kullanır. `localCalendar(timezone).partsAt(timestamp)` seçilen dilimin Gregoryen yıl, ay, gün ve saatini verir. DST'de atlanan veya tekrarlanan yerel saatler aynı UTC temsili üzerinden hesaplanır. Arayüz dili bu girişlere dahil değildir.

`startInclusive` ve `endExclusive`, seçilen yerel yılın ve izleyen yılın başlangıcının UTC milisaniye karşılıklarıdır. Örneğin İstanbul'da 2026 aralığı **31 Aralık 2025 21.00 UTC dahil – 31 Aralık 2026 21.00 UTC hariç** şeklindedir.

Doğrulanmış arşiv oluşturulma veya kesim tarihi bulunmadığı için `cutoffExclusive: null` ve `coverageStatus: 'unknown'` döner. İsteğe bağlı `referenceTimestamp`, takvim yılının o andaki durumunu `upcoming`, `inProgress` veya `ended` olarak bildirir. Verilmezse `calendarStatus` da `unknown` olur. Takvim durumu filtreyi değiştirmez. Son tweet, dosya değiştirilme tarihi, tweet kimliği ve cihaz saati kapsam kanıtı olarak kullanılmaz.

## Tweet türü ve tekilleştirme

Geçerli bir quote kimliği birincil türü `quote`, ardından tweet veya kullanıcıya yanıt kimliği `reply` yapar. Birlikte bulunurlarsa her iki ilişki korunur. Kendine yönelen tweet ilişkisi veya hatalı ilişki kimliği birincil türü `unknown` yapar. Doğrulanmış bir ilişkide `classificationConfidence` değeri `confirmed` olur.

Okuyucu retweet edilen tweetin kimliğini vermiyor. `retweeted` alanı da kendi başına bir paylaşım türü kanıtı sağlamıyor. İlişki bulunmadığında `RT @kullanici:` metin kalıbı `estimatedKind: 'retweet'` önerisi üretebilir. `retweeted: false` ile birlikte gelen, boş olmayan ve @ veya RT ile başlamayan metin `estimatedKind: 'original'` önerisi üretebilir. Bu önerilerde `kind: 'unknown'`, güven düzeyi `estimated` kalır. Kalan belirsiz kayıtlarda öneri `null` olur.

Tekilleştirme tüm parçalarda ve dönem filtresinden önce, string kimlik üzerinden yapılır. İlk fiziksel kaydın tarihi doğrulanamıyorsa aynı kimliğin ilk geçerli tarihli kaydı onun yerini alır. Diğer eşitliklerde ilk kayıt bütünüyle seçilir. Tarihi 2025 olan kazanan satır, ikinci kopyası 2026 gösterse bile 2026 dizisine alınmaz. Alanlar birleştirilmez. Tarih, metin, doğrulanmış ilişki, tür ipucu veya sayaç farkları aynı kimlik altında çelişki olarak raporlanır. Sayısal `0` ile dizge `"0"` aynı normal değerdir.

## Beğeniler ve hesap durumu

`NormalizedLike` yalnızca doğrulanmış `tweetId` taşır, `authorId` ve `likedAt` daima `null` kalır. Kimlik başka bir tweetle eşleşse de beğenme zamanı belirlenemez. Mevcut veriyle yıllık beğeni veya yazara göre beğeni sayısı hesaplanamaz.

`snapshot.counts` içinde `follower`, `following`, `block` ve `mute` bulunur. Yalnızca `present` ve geçerli sayısı olan kaynak kesin sayı verir. Boş ve tam liste sıfır, kısmi veya eksik liste `null` olur. `asOf: null` gözlem tarihinin doğrulanamadığını belirtir. Örneğin `block: 48` arşivde 48 engellenmiş hesap bulunduğunu anlatır. Bu değer yıllık engelleme sayısını veya bugünkü hesap durumunu göstermez.

## Kalite raporunu okuma

- `received` okuyucunun normalizasyona teslim ettiği tweet ve beğeni satırlarının toplamıdır. ZIP aşamasında reddedilmiş satırlar bu paydada bulunmaz.
- `invalid` geçersiz temel kimlikli satırları, `duplicates` ek kopyaları, `normalized` tekil ve geçerli kimlikli tweet/beğenileri sayar. Böylece `received = invalid + duplicates + normalized`. Tarih eksikliği bir kimliği geçersiz yapmaz.
- `conflicting` karşılaştırma anında kazanan kayıttan ayrılan ek tweet satırlarını sayar. `missingDate`, `invalidDate`, `unknownKind` ve `outsidePeriod` seçilmiş tekil tweetler üzerinden hesaplanır.
- `periodCounters` yalnızca dönem dizisindeki her tweetin iki desteklenen sayacı için alan durumu adetlerini verir. Örneğin iki kayıtta bir geçerli ve bir eksik sayaç, kısmi kapsamdır. Desteklenmeyen sayaçlar ve arşiv genelinde kısmi kalan kaynaklar `capabilities` içinde görünür.
- Uyarılar sabit kod ve adet taşır. Rapor metin, kimlik veya satır örneği içermez. Hatalı temel veri zarfı, geçersiz dönem, süre aşımı ve iptal güvenli hata sonucuyla kapanır.

## Worker, bellek ve doğrulama sınırları

`start(file)` alanları seçilmiş okuyucu sonucunu döndürmeye devam eder. `startNormalized(file, options, onProgress)` aynı Worker içinde güvenli okuma ve normalizasyonu çalıştırır. `NORMALIZING_RECORDS` aşamasından sonra yalnızca normalize edilmiş sonuç ana iş parçacığına gönderilir. Tüm iş için tek 180 saniyelik istemci zamanlayıcısı vardır. Worker normalizasyonda kalan süreyi kontrol eder. İptal veya yeni iş Worker'ı sonlandırır, işlem kimliği geç gelen sonuçları sınırlar.

Tekilleştirme sırasında okuyucu satırlarına geçici referanslar tutulur. Ham projeksiyon ve normal sonuç kısa süre aynı Worker belleğinde bulunabilir. Dönem dışı metinler sonuç dizisine girmez. Başarıdan sonra sonucu alan katman, işi bitince referansını bırakır. Bu süreçte diske yazma ve kullanıcı verisine bağlı ağ çağrısı yoktur.

Birim ve entegrasyon testleri kurgusal kayıtlarla çalışır. Production Chromium denemesi üretim paketinde sentetik arşiv analizini, klavye akışını, iptali ve yeniden başlatmayı kapsar. WebKit/Firefox uyumluluğu, gerçek arşiv biçim çeşitliliği ve fiziksel cihaz tepe belleği açık doğrulama konularıdır. [Yol haritası](ROADMAP.md)
