# Aktivite metrikleri

`analyzeActivity(normalizedArchive)` tekilleştirilmiş dönem tweetlerinden dil bağımsız bir `ActivityReport` üretir. Worker istemcisinde `startActivity(file, { year: 2026, timezone: 'Europe/Istanbul' })` aynı işi güvenli okuma ve normalizasyondan sonra yürütür. Ana iş parçacığı tek bir aktivite sonucu alır. Aşamalar 180 saniyelik ortak süre bütçesini ve aynı iptal mekanizmasını kullanır.

## Payda ve kapsam

`scope: 'observedPosts'` bütün metriklere uygulanır. Girdi, seçilen IANA saat dilimindeki yarı açık `[startInclusive, endExclusive)` dönemine ait tarihli, benzersiz tweetlerdir. Normalizasyonun seçtiği asıl kayıt ve tür kullanılır. Tweet metni, beğeniler, etkileşim sayaçları ve hesap listeleri hesaplamaya girmez. [Normalizasyon sözleşmesi](DATA_MODEL.md)

Sonuç, dönemin `coverageStatus` değerini, tweet kaynağının yeterliliğini, döneme yerleştirilememiş tarih ve geçersiz tweet kimliği adetlerini taşır. Kaynak eksik, geçersiz veya desteklenmiyorsa `metrics: null` döner. Kısmi kaynaktan tarihli paylaşım gelmişse sonuç yalnızca gözlemlenen paylaşımları anlatır. Hiç dönem kaydı yoksa kısmi kaynak, geçersiz kimlik veya yerleştirilemeyen tarih durumunda sayılar bilinmez. Geçerli ve ölçülebilir boş girdide gözlenen toplam ve aktif gün sayısı sıfırdır. Tanımsız oran, tepe ve tarih uçları `null` kalır.

## Formüller

Aşağıda **N**, gözlenen benzersiz dönem paylaşımı sayısıdır. Bir **aktif gün**, en az bir gözlenen paylaşım içeren yerel takvim tarihidir. **D**, aktif gün sayısıdır. **S**, ilk ve son aktif tarihler arasındaki iki uç dahil takvim günü sayısıdır. S bir arşiv kapsamı veya kesim tarihi değildir.

| Çıktı                            | Hesap ve sınır                                                                                                                                                                                                                     |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `total`, `byKind`                | Her paylaşım bir kez sayılır. Her `original / reply / retweet / quote / unknown` türünün oranı tür adedi / N'dir. Oranlar 0–1 aralığındadır. Tahmini türler hesaba katılmaz.                                                       |
| `activeDays`, `observedSpan`     | D ve S'nin başlangıç/bitiş tarihleri ile gün sayısı.                                                                                                                                                                               |
| `perCalendarDay`, `perActiveDay` | Sırasıyla N / S ve N / D. Paylaşımlar yalnızca 2 ve 4 Ocak'ta birer kez görülmüşse değerler 2/3 ve 1 olur. Boş girdide iki ortalama da tanımsızdır.                                                                                |
| `peak`                           | En yüksek sayılı yerel saat, tarih, ISO hafta günü ve ay. `maxDailyCount` seçilen tarihte gözlenen paylaşım sayısıdır. Eşitlikte en erken tarih, küçük saat, pazartesiden itibaren ilk hafta günü veya küçük ay seçilir.           |
| `longestStreak`                  | Art arda en az bir paylaşım gözlenen yerel takvim günlerinin en uzun dizisi. İki uç dahil.                                                                                                                                         |
| `longestGap`                     | Ardışık iki aktif tarih arasındaki tam boş günlerin en uzun dizisi. İlk ve son paylaşımların yıl sınırlarına uzaklığı hesaba girmez. Pozitif bir ara yoksa `null`. Bu ölçü paylaşım gözlemine dayanır, Twitter kullanımını ölçmez. |
| `first`, `last`                  | En erken ve en geç UTC anındaki kaydın yalnızca string kimliği ve milisaniye zamanı. Aynı anda ilk için sözlük sırasındaki küçük, son için büyük kimlik seçilir.                                                                   |
| `daily`, `monthly`               | Seçilen yılın 365/366 yerel tarihi ve Ocak–Aralık sırasındaki 12 ay. Gözlenen tarih aralığıyla kesişmeyen kutular `null`, aralık içindeki boş kutular sıfır gözlemdir. Bir ayın sayısı o ayın eksiksiz olduğu anlamına gelmez.     |
| `hourly`, `weekdays`, `heatmap`  | Saat 0–23, hafta günü indeksi 0 = Pazartesi … 6 = Pazar. Matrisin 7 satırı hafta günlerini, 24 sütunu saatleri temsil eder. Satır/sütun toplamları ilgili dağılıma eşittir. Hücreler gözlenen adetleri taşır.                      |
| `weekSplit`                      | Pazartesi–Cuma ve Cumartesi–Pazar için toplam adet ve N içindeki pay. İki grubun gün sayılarındaki fark için ağırlıklandırma uygulanmaz.                                                                                           |

Eşit uzunluktaki seri ve aralarda ilk başlayan seçilir. Gün farkı yerel Gregoryen tarih etiketleri üzerinden hesaplanır. Yaz saati nedeniyle 23 veya 25 saat süren bir gün tek gündür. Tekrarlanan yerel saatteki iki ayrı paylaşım aynı saat hücresine eklenir.

## Veri yeterliliği

Mevcut arşiv profili tam yıl kapsamını kanıtlamaz. İç boşluklarda eksik arşiv parçaları bulunabilir. Kayıtlar tek bir güne düşüyorsa S ve D birdir. Mevcut profilde özgün paylaşım ve RT çoğu zaman yalnızca tahmindir ve `unknown` sütununda kalır. Tarih filtresinden önceki tekilleştirme normalizasyon katmanına aittir.

Hesaplama tweet dizisini sıralamadan tarar. Ek alan yalnızca takvim kutuları, tür sayaçları ve iki paylaşım referansı için kullanılır. Testler sentetik ZIP ve normalize kayıtlarla tarih sınırlarını, DST'yi, eşitlikleri, boş ve kısmi kaynakları, dağılım toplamlarını ve Worker süre bütçesini kapsar.

## Etkileşim ölçümleri

`analyzeEngagement(normalizedArchive)` seçilen yerel yılda **yayımlanan** paylaşımların arşivde görülen sayaçlarını kullanır. Sayaçların hangi gün arttığı ve arşiv kesim tarihi bilinmiyor. Bir toplamı sunarken kaynak durumunu, ölçülebilen kayıt sayısını ve uygun paylaşım sayısını birlikte gösterin. Örneğin üç paylaşımdan yalnızca ikisinin RT sayacı varsa RT toplamı sadece bu iki kaydı kapsar.

Uygun küme tekilleştirilmiş dönem kayıtlarından oluşur. Doğrulanmış RT'ler başka bir paylaşımın sayaçlarını kullanıcıya atfetmemek için dışarıda bırakılır. Özgün, yanıt, alıntı ve belirsiz kayıtlar kendi türünü korur. Belirsiz türler dahil olduğundan gözlenen sayaçların tümünü yalnızca özgün paylaşımlara atfetmek mümkün değildir. Tür tahminleri sıralamayı etkilemez.

| Metrik                                            | Formül ve veri gereksinimi                                                                                                                                                                                                         |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| En çok beğeni / RT alan paylaşım                  | İlgili sayacı bilinen kayıtlarda en büyük beğeni (L) veya RT (R). Diğer sayaç eksik olabilir.                                                                                                                                      |
| Toplam alınan beğeni / RT                         | Her sayaç için ayrı, ölçülebilen değerlerin toplamı. Kapsamlar `withLikes / eligible` ve `withRetweets / eligible`.                                                                                                                |
| Toplam ve en yüksek etkileşim                     | L ve R birlikte biliniyorsa paylaşım puanı **L + R**. Bu puanların toplamı ve en büyüğü raporlanır. Yanıtlar, alıntılar ve gösterimler bu formülde ölçülmez.                                                                       |
| Ortalama paylaşım etkileşimi                      | Puanların toplamı / iki sayacı da bilinen kayıt sayısı (`withBoth`). Sıfır paydada sonuç bilinmez.                                                                                                                                 |
| Yılın viral adayı                                 | İki sayaç da biliniyor ve R > 0 ise **L + 2 × R**. En yüksek puan kazanır. RT'ye verilen ikinci ağırlık yeniden paylaşılmayı öne çıkaran bir ürün tercihidir. Erişim, hız veya dış dünyada viral olunduğuna dair kanıt sağlamaz.   |
| En başarılı ay                                    | Paylaşım tarihinin yerel ayına göre L + R puanlarının toplamı. En yüksek gözlenen toplam seçilir. Ayın ölçülen/uygun kayıt sayıları sonuçtadır. Eksik sayaçlar sıralamayı etkileyebilir.                                           |
| En çok yanıt verilen hesap                        | Geçerli `inReplyToUserId` başına gözlenen yanıt ilişkisi sayısı. Bir alıntı aynı zamanda yanıt olabilir. Kullanıcı kimliği eksikse yanıt metninden hesap türetilmez.                                                               |
| Farklı etkileşim hesapları                        | Doğrulanmış yanıt hedeflerindeki benzersiz kimlik sayısı, gözlenebilir bir **alt sınır** olarak gösterilir. Bilinen hedef yoksa sonuç bilinmez. Mention, beğeni ve diğer ilişkilerin tamamındaki farklı hesap sayısı doğrulanamaz. |
| Takipçi, takip edilen, engellenen, sessize alınan | Normalizasyonun arşiv snapshot'ındaki sayısı ve kaynak durumu korunur. Geçerli boş liste 0, eksik/kısmi liste null verir. Gözlem tarihi bilinmez. Engellenen ve sessize alınan hesapların kimlikleri taşınmaz.                     |

Eşit paylaşım puanlarında daha erken UTC zamanı, sonra sözlük sırasındaki küçük string kimlik seçilir. Ay eşitliğinde erken ay, yanıt hedefi eşitliğinde küçük string kimlik kazanır. Güvenli tam sayı aralığını aşan toplam/puanlar ondalık string olarak korunur. Ortalama yaklaşık sayısal değerdir. Sayaç değeri gerçekten sıfırsa ölçüme girer. Geçerli boş uygun kümede toplam sıfır olabilir. Ölçülemeyen veya yalnızca eksik değerlerden oluşan kümede toplam ve sıralama null kalır.

### Veri bekleyen sonuçlar

- Alınan yanıt sayısı mevcut profilde desteklenmiyor. En çok yanıt alan paylaşım ve yanıt/beğeni oranı bu nedenle kullanılamaz. Yanıt sayısından kullanıcı hakkında bir yorum türetilmez.
- Gösterim sayısı desteklenmediği için gösterim başına etkileşim oranı verilmez.
- Beğeni kayıtları yalnızca tweet kimliği taşır. Yazar ve beğenme tarihi bulunmadığından yıllık en çok beğenilen hesap belirlenemez.
- Mention ve hashtag entity alanları dosya içi izin listesinde bulunmuyor. En çok bahsedilen hesabı desteklemek için sonraki bir onayda yapılandırılmış mention kayıtlarındaki sabit hesap kimliğinin şeması doğrulanabilir. Bu metrikler için hashtag alanına ihtiyaç yoktur. Metinden hesap kimliği çıkarılmaz.

### Geliştirme önizlemesi

Vite geliştirme sunucusunda `/dev/preview` sentetik ZIP veya yerel dosya kabul eder. `startReports` çağrısı arşivi bir kez okur, aynı Worker'da normalleştirir ve aktivite ile etkileşim raporlarını birlikte döndürür. Ortak iptal ve süre sınırı tüm aşamaları kapsar. Temizle düğmesi bekleyen işi iptal eder ve gösterilen sonuç referansını bırakır. Dil değişimi yeniden analiz gerektirmez. Önizleme bileşenleri, çevirileri ve sentetik ZIP geliştirici girişinden yüklenir. Üretim derlemesinde bu giriş kaldırılır.
