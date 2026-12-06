# Yerel Twitter/X arşivini okuma

## Uygulama sözleşmesi

`ArchiveWorkerClient` bir yerel `File` veya `Blob` alır. Her istemci aynı anda bir okuma yürütür. Yeni çağrı önceki işi iptal eder. Arayüz ilerleme olaylarını isteğe bağlı olarak dinleyebilir.

```ts
import { ArchiveWorkerClient } from '../workers/archiveWorkerClient';

const reader = new ArchiveWorkerClient();
const pending = reader.start(file, onProgress);
// Kullanıcı vazgeçerse reader.cancel() çağrılır.
const result = await pending;
if (result.ok) {
  // result.data: tweets, likes, uniqueAccounts, capabilities
} else {
  // t(`archive.errors.${result.code}`)
}
```

Normalizasyonun girdisi `ArchiveData` tipidir. Kayıtların sırası arşivdeki fiziksel sıradır. İstemcinin `startNormalized` metodu aynı Worker içinde bu veriyi seçilen analiz dönemine hazırlar. [Normalizasyon sözleşmesi](DATA_MODEL.md)

## Desteklenen profil ve kanıtı

Motor, kökünde `data/` olan YTD atamalarının şu alt kümesini okur. Büyük/küçük harf ve tam yol önemlidir. N, 1–999999 arasında, başında sıfır olmayan bir parça numarasıdır.

| Dosya                                    | Atama ve kayıt                                        | Çıktı                                                                                                                                                                              |
| ---------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data/tweets.js`, `data/tweets-partN.js` | `tweets.part0` veya `tweets.partN`, `tweet`           | `id_str` zorunlu. Varsa `full_text`, `created_at`, `in_reply_to_status_id_str`, `in_reply_to_user_id_str`, `quoted_status_id_str`, `retweeted`, `favorite_count`, `retweet_count`. |
| `data/like.js`                           | `like.part0`, `like`                                  | Yalnızca `tweetId`.                                                                                                                                                                |
| `data/follower.js`, `data/following.js`  | `follower.part0` / `following.part0`, aynı adlı kayıt | `accountId` ile dosya içi tekilleştirme, sonuçta yalnızca sayı.                                                                                                                    |
| `data/block.js`, `data/mute.js`          | `block.part0` / `mute.part0`, `blocking` / `muting`   | Aynı tekilleştirme ve sayı sözleşmesi.                                                                                                                                             |

Dosya adı ile değişken adı eşleşmeleri yayımlanmış manifest örneğine, alan seçimi yayımlanmış kayıt şemalarına dayanır. Bunlar topluluk kaynaklarıdır. [Manifest örneği](https://docs.rs/twitter-archive/0.0.1/twitter_archive/structs/manifest/struct.Manifest.html), [tweet şeması](https://docs.rs/twitter-archive/0.0.1/twitter_archive/structs/tweets/struct.TweetObject.html), [dosya ve kayıt eşlemeleri](https://github.com/alkihis/twitter-archive-reader/blob/master/Files_to_structures.md).

Parça dosyalarının adları başka bir okuyucuda da bulunur. Dosya numarasının YTD atamasındaki numaraya eşit olduğu profil yerelde sentetik örneklerle sınandı. Her arşiv sürümünde geçerliliği doğrulanmadı. Tekil `tweet.js`, eski CSV, manifest tabanlı alternatif kökler, note-tweet ve diğer kategorilerin parçaları bu sürümün kapsamı dışındadır. Yeni profiller için önce dosya yolu, atama adı ve kayıt sarmalayıcısının kaynağı doğrulanır, ardından `fileAllowlist.ts` ve projeksiyon testleri birlikte genişletilir. [Okuyucunun parça desteği](https://github.com/alkihis/twitter-archive-reader/blob/master/ts/TwitterArchive.ts), [YTD parça atamasının tarifi](https://github.com/scott/xstats).

## ZIP ve bellek

ZIP32, tek disk, STORE (0) ve ham DEFLATE (8) desteklenir. Okuyucu imza ve yorumsuz bitiş kaydından merkezi dizini bulur. Kayıt sayısını, ofsetleri, yol/tür ve boyutları kontrol eder. Her yerel başlığın adı, yöntemi, bayrakları ve boyutları merkezi dizinle uyumlu olmalıdır. Kayıtlar birbirinin üzerine binemez ve aralarında tanımsız alan bulunamaz. ZIP32 data descriptor varsa CRC ve boyutlar ayrıca doğrulanır. ZIP64, şifreleme, çok diskli ZIP, arşiv yorumu, özel dosya türleri ve tanınmayan ek alanlar reddedilir. Desteklenen ek alan kodları 0x5455, 0x7875 ve 0x000a ile sınırlıdır. [PKWARE ZIP biçimi](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT).

Yollar yalnızca bellek içi anahtardır. Mutlak yol, sürücü, ters eğik çizgi, nokta bileşenleri, kontrol karakteri ve sembolik bağlantı reddedilir. NFKC ve küçük harf karşılaştırması, çakışan yolları ve dosya/dizin çatışmalarını yakalar. İzin kontrolü özgün dosya adına uygulanır. DM, medya, HTML, iç içe ZIP ve bilinmeyen dosyaların yalnızca ZIP başlıkları incelenir. İçerikleri açılmaz, CRC'leri hesaplanmaz.

JSZip'in tipik `loadAsync` / `async` akışı girişin veya açılmış sonucun tamamını bellekte tutabilir. fflate seçici ve akışlı açma sunar. Her iki yaklaşımda da merkezi dizin, izin ve kaynak bütçesi uygulamanın sorumluluğundadır. Bu sürümde ZIP dizini `Blob.slice` ile okunur. Üretim Worker’ı DEFLATE için tarayıcının `DecompressionStream('deflate-raw')` uygulamasını kullanır. Bu seçim sıkıştırma kodunu üretim paketinden çıkarır ve biçim standardındaki geçersiz/artan veri kontrollerini tarayıcıya bırakır. Uyumlu çözücü bulunamazsa `UNSUPPORTED_COMPRESSION` döner. fflate tek ZIP geliştirme bağımlılığıdır ve bağımsız sentetik ZIP yazıcısı olarak kullanılır. [JSZip bellek sınırlamaları](https://stuk.github.io/jszip/documentation/limitations.html), [fflate akış API’si](https://github.com/101arrowz/fflate), [Compression Streams standardı](https://compression.spec.whatwg.org/#supported-formats).

| Başlangıç sınırı                                  |                                                   Değer |
| ------------------------------------------------- | ------------------------------------------------------: |
| Sıkıştırılmış arşiv                               |                                                   1 GiB |
| Merkezi dizin                                     |                                                   2 MiB |
| ZIP kayıtları                                     |                                                  20.000 |
| Tek seçilmiş dosyanın açılmış boyutu              |                                                 128 MiB |
| Seçilmiş dosyaların toplam açılmış boyutu         |                                                 256 MiB |
| Tek seçilmiş dosyanın açılmış/sıkıştırılmış oranı |                                                   200:1 |
| Toplam JSON kaydı (geçersiz satırlar dahil)       |                                                 500.000 |
| Tek JSON kaydı                                    | 262.144 UTF-16 kod birimi, en fazla 64 iç içe kapsayıcı |
| İşlem süresi                                      |                                              180 saniye |

Arşiv boyutu büyük medya içeren ZIP'lere alan tanır. İşlenen dosya, kayıt ve toplam boyut sınırları mobil cihazlarda UTF-8 çözümü, JSON nesneleri ve sonuç kopyası için pay bırakır. Bunlar ölçülmüş üretim eşikleri değildir. Motor seçilmiş içerikten en fazla 64 KiB okur ve DEFLATE çözücüsüne en fazla 1 KiB girdi verir. Her çıktı diliminin gerçek boyutu, toplam ve oran bütçesi ile bildirilen boyut denetlenir. Dosya sonunda uzunluk ve CRC-32 doğrulanır. CRC bir bütünlük kontrolüdür, kaynak kimlik doğrulaması sağlamaz. Tarayıcının ayırdığı toplam heap miktarı bu limitlerden farklıdır.

## JSON ve alan seçimi

Motor UTF-8 verisini hatalı kodlamada duracak şekilde çözer. Başlangıç BOM'u kabul edilir. Tam yolun belirlediği `window.YTD.<kategori>.part<N> = [...]` zarfını, sonunda isteğe bağlı tek noktalı virgülü ve boşlukları tanır. Tarayıcıya script yüklemez. Dizi elemanlarının sınırları tırnak, kaçış ve iç içe kapsayıcıları izleyerek bulunur. Her eleman bütçe içinde ayrı ayrı `JSON.parse` ile okunur. Ek kod, beklenmeyen önek, bozuk JSON veya aşılmış sınır tüm işlemi sonlandırır.

Kimlikler 1–20 ASCII rakamından oluşan dizgelerdir. Geçerli etkileşim sayaçları negatif olmayan güvenli tam sayılar veya bunların ondalık rakam dizgeleridir. Çıktıda kaynak türü korunur. `retweeted` ham alanı tek başına bir tweet sınıflandırması oluşturmaz. İzin verilen dosyadaki her JSON kaydı geçici olarak belleğe gelir, çıkış nesnesi yalnızca listelenen alanlardan kurulur. Ham JSON, konum, profil alanları ve sosyal kimlik kümeleri Worker sınırında kalır.

## Veri yeterliliği

`capabilities.sources` altı kaynağı, `capabilities.counters` sayaçların satır kapsamını bildirir. Geçerli boş dosya `present`, hiç bulunmayan kaynak `missing`, karışık kayıtlar veya gözlenen tweet parça boşluğu `partial`, tümü yapısal olarak bozuk satırlar `invalid` olur. Okuyucu eksik son parçayı manifest olmadan tespit edemez. Kaynak durumu arşivde görülen kapsamı ifade eder.

Tweetin geçersiz veya eksik sayacı çıktıdan çıkarılır. Gözlenmeyen sayaç `missing`, yalnızca geçersiz değer gözlenmişse `invalid` olur. Reply, quote ve impression sayaçları için doğrulanmış bir eşleme bulunmadığından `unsupported` döner. Kısmi veya geçersiz sosyal kaynaktan kesin sayı üretilmez. Tam ve geçerli boş listenin sayısı sıfırdır.

## Worker, hata ve veri yaşam döngüsü

Her iş kendi modül Worker'ını ve sayısal işlem kimliğini alır. Ana iş parçacığı `START` ile immutable Blob gönderir. Worker `PROGRESS`, `RESULT` veya `ERROR` döndürür. Tüm arşivi bir ArrayBuffer'a kopyalama adımı yoktur. İlerleme aşama ve biliniyorsa tamamlanan/toplam dosya sayısını taşır, belirsiz durumda `files: null` kullanılır.

İptal, yeni okuma ve süre aşımı ana iş parçacığında Worker'ı sonlandırır. Böylece JSON ayrıştırıcısının bir iptal mesajını işlemesi beklenmez. Bekleyen Promise tipli sonuçla kapanır. Zamanlayıcı ve olay dinleyicileri kaldırılır. Gecikmiş mesajlar kimlik ve tamamlanma denetiminden geçemez. Başarıda da Worker sonlandırılır. Sonuç nesnesini alan katman kendi referansını oturum sonunda bırakmalıdır. Fiziksel bellek geri kazanımını tarayıcı yönetir.

Hatalar `{ ok: false, code }` sözleşmesini kullanır. Dosya türü, ZIP imzası/yapısı, şifreleme, sıkıştırma, boyut/oran/süre/kayıt sınırları, yol çakışması, JSON/atama biçimi, desteklenmeyen kaynak, iptal ve Worker hataları için kodların tam listesi `archiveErrors.ts` içindedir. Türkçe ve İngilizce metinler `archive.errors.<kod>` anahtarındadır. Sonuç ve hata kanallarında günlük, depolama veya ağ çağrısı yoktur.

## Doğrulama ve kalan riskler

Vitest sırasında küçük, kurgusal ZIP'ler üretilir. Merkezi ve yerel başlıklar, gerçek açılmış boyut, CRC, parça ve alan seçimi, yasaklı içeriğin byte aralıkları, güvenli hata, kaynak bütçeleri ve çeviriler sınanır. Worker birim testleri taklit Worker ve denetimli saat kullanır. Depolama ve ağ API'lerinin gözlenmesi bu test ortamındaki çağrıları kapsar.

Production Chromium akışında sentetik dosya yükleme, gerçek Worker sonucu, yoğun analiz sırasında iptal ve yeniden başlatma doğrulandı. Ağ/depolama sink'leri, CSP çıktısı ve büyük sentetik arşiv performansı test edildi. WebKit, Firefox, fiziksel mobil cihazlar, Cloudflare edge davranışı, arka plan sekmesi zamanlayıcıları ve özel arşiv sürümleri için uyumluluk iddiası yoktur. Ayrıntılar [performans](PERFORMANCE.md), [güvenlik](SECURITY.md) ve [yol haritası](ROADMAP.md) belgelerindedir.
