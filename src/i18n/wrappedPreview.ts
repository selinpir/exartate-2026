import type { SupportedLanguage } from './types';

// Kept alongside the development preview so none of this copy ships in production.
const labels = {
  text: ['Metin analizi', 'Text analysis'],
  textScope: [
    'Ölçüler filtrelenmiş metne aittir. Doğrulanmış ve olası RT metinleri hariçtir. Hashtagler metinden tahmin edilir.',
    'Measures use filtered text. Confirmed and suspected repost text is excluded. Hashtags are estimated from text.',
  ],
  textCoverage: ['Ölçülen / uygun metin', 'Measured / eligible texts'],
  excluded: ['Çıkarılan RT metinleri', 'Repost texts excluded'],
  redactedOnly: [
    'Filtre sonrası boş kalan metin',
    'Texts empty after filtering',
  ],
  words: ['Sık kullanılan kelimeler', 'Frequent words'],
  emojis: ['Sık kullanılan emojiler', 'Frequent emojis'],
  phrases: ['Tekrarlanan iki kelimelik ifadeler', 'Repeated two-word phrases'],
  slang: ['Sözlükte eşleşen argo', 'Slang dictionary matches'],
  tags: ['Metinden tahmini hashtagler', 'Estimated hashtags from text'],
  cloud: ['Kelime bulutu ağırlıkları', 'Word cloud weights'],
  wordTotal: ['Toplam kelime', 'Total words'],
  charTotal: ['Toplam karakter', 'Total characters'],
  longest: ['En uzun paylaşım', 'Longest post'],
  length: ['Metin başına ortalama karakter', 'Mean characters per text'],
  questions: ['Soru işareti içeren metin', 'Texts with a question mark'],
  exclamations: ['Ünlem içeren metin', 'Texts with an exclamation mark'],
  capitals: ['Büyük harf sayısı', 'Uppercase letters'],
  capitalShare: ['Büyük harf oranı', 'Uppercase share'],
  noMatches: ['Gözlenen eşleşme yok', 'No observed matches'],

  // Twitter Bingo
  bingo: ['Twitter Bingo', 'Twitter Bingo'],
  bingoScope: [
    'Kutular, arşivde gözlenen davranışları gösterir. Her çizgi dört kutudur.',
    'Squares describe behavior observed in the archive. Each line contains four squares.',
  ],
  completed: ['Tamamlanan kutu', 'Completed squares'],
  unknownCells: ['Verisi yetersiz kutu', 'Squares with insufficient data'],
  wins: ['Tamamlanan çizgi', 'Completed lines'],
  lines: ['Satır, sütun ve çaprazlar', 'Rows, columns and diagonals'],
  row: ['Satır', 'Row'],
  column: ['Sütun', 'Column'],
  diagonal: ['Çapraz', 'Diagonal'],
  met: ['Tamamlandı', 'Completed'],
  unmet: ['Gözlenmedi', 'Not observed'],
  unavailable: ['Veri yetersiz', 'Insufficient data'],

  three_posts: ['500 paylaşım', '500 posts'],
  three_days: ['100 aktif gün', '100 active days'],
  weekend_post: ['50 hafta sonu paylaşımı', '50 weekend posts'],
  night_post: ['00–06 arası 25 paylaşım', '25 posts from 00:00 to 05:59'],
  three_day_streak: ['15 gün üst üste', '15 consecutive days'],
  busy_day: ['Bir günde 25 paylaşım', '25 posts in one day'],
  two_months: ['10 ayrı ayda paylaşım', 'Posts in 10 months'],
  morning_post: ['06–12 arası 50 paylaşım', '50 posts from 06:00 to 11:59'],
  reply_post: ['100 yanıt', '100 replies'],
  quote_post: ['25 alıntı', '25 quote posts'],
  two_targets: ['30 farklı hesaba yanıt', 'Replies to 30 accounts'],
  five_likes: ['Bir paylaşımda 100 beğeni', '100 likes on one post'],
  reposted_once: ['Bir paylaşımda 20 RT', '20 reposts on one post'],
  question_post: ['50 soru işaretli paylaşım', '50 posts with question marks'],
  emoji_post: ['100 emojili paylaşım', '100 posts with emojis'],
  exclamation_post: ['50 ünlemli paylaşım', '50 posts with exclamations'],

  // Twitter Aura
  aura: ['Twitter Auran', 'Twitter Aura'],
  score: ['Aura Skoru', 'Aura Score'],
  level: ['Seviye', 'Level'],
  auraNote: [
    'Eğlencelik skor için en az 3 paylaşım ve 2 aktif gün gerekir. Ölçülebilen bileşenlerin ortalaması alınır.',
    'This playful score needs 3 posts across at least 2 days. It averages the available components.',
  ],
  activity: ['Aktif gün puanı', 'Active-day score'],
  streak: ['Seri puanı', 'Streak score'],
  engagement: ['Ölçülen etkileşim puanı', 'Measured engagement score'],
  ghost: ['Hayalet', 'Ghost'],
  observer: ['Gözlemci', 'Observer'],
  familiar_face: ['Tanıdık Yüz', 'Familiar Face'],
  timeline_star: ['Timeline Yıldızı', 'Timeline Star'],
  internet_icon: ['İnternet İkonu', 'Internet Icon'],

  // Twitter DNA
  dna: ['Twitter DNA', 'Twitter DNA'],
  character: ['Paylaşım karakteri', 'Posting character'],
  reply_goblin: ['Reply Goblini', 'Reply Goblin'],
  rt_curator: ['RT Küratörü', 'Repost Curator'],
  midnight_philosopher: ['Gece Filozofu', 'Midnight Philosopher'],
  chaos_envoy: ['Kaos Elçisi', 'Chaos Envoy'],
  chronicler: ['Günlükçü', 'Chronicler'],
  bands: ['00–06 / 06–12 / 12–18 / 18–24', '00–06 / 06–12 / 12–18 / 18–24'],
  emojiShare: ['Emoji içeren metin oranı', 'Share of texts with emoji'],
  regularity: [
    'Gözlenen aralıktaki aktif gün oranı',
    'Active-day share of observed span',
  ],

  // Twitter Eras
  eras: ['Twitter Dönemleri', 'Twitter Eras'],
  peak: ['Yoğun', 'Busy'],
  quieter: ['Daha sakin', 'Quieter'],
  no_posts: ['Paylaşım gözlenmedi', 'No posts observed'],

  // Twitter Galaxy
  galaxy: ['Twitter Galaksisi', 'Twitter Galaxy'],
  galaxyNote: [
    'Sizden anonim yanıt hedeflerine giden en yoğun 12 bağlantı. Ağırlık, gözlenen yanıt sayısıdır.',
    'Up to 12 strongest links from you to anonymous reply targets, weighted by observed replies.',
  ],
  target: ['Yanıt hedefi', 'Reply target'],

  // Twitter Awards
  awards: ['Twitter Ödülleri', 'Twitter Awards'],
  streak_keeper: ['Seri ödülü · gün', 'Streak award · days'],
  encore: ['Tekrar paylaşım ödülü · viral puanı', 'Encore award · viral score'],
  emoji_ink: ['Emoji mürekkebi · metin', 'Emoji ink · posts'],

  // Twitter Report Card
  reportCard: ['Twitter Karnesi', 'Twitter Report Card'],

  // Extended Wrapped
  museum: ['Twitter Müzesi', 'Twitter Museum'],
  top_engagement: ['En yüksek etkileşim', 'Highest engagement'],

  novel: ['Twitter Romanı', 'Twitter Novel'],
  pages: [
    'Tahmini sayfa (250 kelime/sayfa)',
    'Estimated pages (250 words/page)',
  ],

  bodyClock: ['Twitter Beden Saati', 'Twitter Body Clock'],
  chaosCalendar: ['Kaos Takvimi', 'Chaos Calendar'],
  emojiSignature: ['Emoji İmzası', 'Emoji Signature'],

  // Internet Passport
  passport: ['İnternet Pasaportu', 'Internet Passport'],

  // Fictional 2027 Prediction
  prediction: ['2027 Tahmini · kurgu', '2027 Prediction · fiction'],

  f_midnight_philosopher: [
    '2027 masalında gece vardiyasının kalemi sende.',
    'In this 2027 tale, you write the midnight edition.',
  ],
  f_reply_goblin: [
    '2027 hikâyende her yanıt yeni bir bölüm açıyor.',
    'In your 2027 story, every reply opens a new chapter.',
  ],
  f_rt_curator: [
    'Kurgusal 2027 sergin yeniden paylaşımlardan oluşuyor.',
    'Your imaginary 2027 exhibition is a collection of reposts.',
  ],
  f_ghost: [
    '2027 masalında arada bir görünen imza sana ait.',
    'In this 2027 tale, yours is the signature that appears between chapters.',
  ],
  f_chaos_envoy: [
    'Hayalî 2027 takviminde her güne başka bir format düşüyor.',
    'In your imaginary 2027 calendar, every day gets a different format.',
  ],
  f_chronicler: [
    'Kurgusal 2027 günlüğünün ilk sayfası seni bekliyor.',
    'The first page of your fictional 2027 journal awaits.',
  ],
} as const;

export type WrappedLabel = keyof typeof labels;

export function wrappedLabel(locale: SupportedLanguage, key: WrappedLabel) {
  return labels[key][locale === 'tr' ? 0 : 1];
}
