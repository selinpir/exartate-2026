import { useTranslation } from 'react-i18next';
import type { AnalysisReports } from '../../../workers/archiveWorker.types';

interface Props {
  reports: AnalysisReports;
}

const topics = {
  ai: {
    tr: 'Yapay Zekâ',
    en: 'Artificial Intelligence',
    commentTr: 'Bir sonraki tweeti de yapay zekâ mı yazacak?',
    commentEn: 'Will AI write your next tweet too?',
  },
  technology: {
    tr: 'Teknoloji',
    en: 'Technology',
    commentTr: 'Timeline değil, teknoloji bülteni.',
    commentEn: 'A tech newsletter disguised as a timeline.',
  },
  music: {
    tr: 'Müzik',
    en: 'Music',
    commentTr: 'Hayatının bir soundtrack’i var.',
    commentEn: 'Your life has its own soundtrack.',
  },
  cinema: {
    tr: 'Film ve Dizi',
    en: 'Movies & Series',
    commentTr: 'Twitter senin film günlüğündü.',
    commentEn: 'Twitter was your movie diary.',
  },
  gaming: {
    tr: 'Oyun',
    en: 'Gaming',
    commentTr: 'Bir bölüm daha, bir tweet daha.',
    commentEn: 'One more level, one more tweet.',
  },
  sports: {
    tr: 'Spor',
    en: 'Sports',
    commentTr: 'Timeline da antrenmana dahil.',
    commentEn: 'Even your timeline gets a workout.',
  },
  career: {
    tr: 'Kariyer',
    en: 'Career',
    commentTr: 'LinkedIn yanlışlıkla Twitter olmuş.',
    commentEn: 'LinkedIn accidentally became Twitter.',
  },
  food: {
    tr: 'Yemek ve Kahve',
    en: 'Food & Coffee',
    commentTr: 'Bir kahve, bir tweet, tekrar.',
    commentEn: 'Coffee, tweet, repeat.',
  },
  books: {
    tr: 'Kitaplar',
    en: 'Books',
    commentTr: 'Timeline’ın küçük bir kütüphane.',
    commentEn: 'Your timeline is a little library.',
  },
  travel: {
    tr: 'Seyahat',
    en: 'Travel',
    commentTr: 'Bir sonraki durak neresi?',
    commentEn: 'Where to next?',
  },
  fashion: {
    tr: 'Moda ve Stil',
    en: 'Fashion & Style',
    commentTr: 'Timeline’ın da bir tarzı var.',
    commentEn: 'Even your timeline has a style.',
  },
  internet: {
    tr: 'İnternet Kültürü',
    en: 'Internet Culture',
    commentTr: 'İnternet hakkında internette konuşmak.',
    commentEn: 'Being online to talk about being online.',
  },
};

export function ObsessionStory({ reports }: Props) {
  const { i18n } = useTranslation();
  const tr = i18n.language.startsWith('tr');

  const data = reports.wrapped.text.topics;
  const ranking = data?.ranking ?? [];
  const first = ranking[0];

  const formatter = new Intl.NumberFormat(
    tr ? 'tr-TR' : 'en-US',
  );

  const label = (id: keyof typeof topics) =>
    topics[id][tr ? 'tr' : 'en'];

  return (
    <div className="obsession-story">
      <div className="chapter-label">
        OBSESSION.EXE // 2026
      </div>

      <h1 className="obsession-heading">
        {tr ? 'Yılın Takıntısı.' : 'Your 2026 Obsession.'}
      </h1>

      {!first ? (
        <div className="obsession-empty">
          {tr
            ? 'Belirgin bir konu tespit etmek için yeterli eşleşme bulunamadı.'
            : 'Not enough matches to identify a recurring topic.'}
        </div>
      ) : (
        <>
          <section className="obsession-main">
            <div className="obsession-window-header">
              <span>TOP_TOPIC.EXE</span>
              <span aria-hidden="true">□ ×</span>
            </div>

            <div className="obsession-main-body">
              <small>
                {tr ? '2026 BOYUNCA AKLINDA' : 'ON YOUR MIND IN 2026'}
              </small>

              <strong className="obsession-topic">
                {label(first.id)}
              </strong>

              <p className="obsession-comment">
                {topics[first.id][
                  tr ? 'commentTr' : 'commentEn'
                ]}
              </p>

              <div className="obsession-count">
                <strong>
                  {formatter.format(first.count)}
                </strong>
                <span>
                  {tr ? 'İLGİLİ PAYLAŞIM' : 'RELATED POSTS'}
                </span>
              </div>
            </div>
          </section>

          {ranking.length > 1 && (
            <section className="obsession-ranking">
              <h2>
                {tr
                  ? 'Diğer takıntıların'
                  : 'Your other obsessions'}
              </h2>

              {ranking.slice(1).map((topic, index) => (
                <div
                  className="obsession-row"
                  key={topic.id}
                >
                  <div className="obsession-row-label">
                    <span>
                      0{index + 2} / {label(topic.id)}
                    </span>

                    <strong>
                      {formatter.format(topic.count)}
                    </strong>
                  </div>

                  <div className="obsession-bar">
                    <div
                      style={{
                        width: `${(topic.count / first.count) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </section>
          )}

          <div className="obsession-coverage">
            {formatter.format(data.matchedPosts)}
            {' / '}
            {formatter.format(data.measuredPosts)}
            {' '}
            {tr ? 'eşleşen paylaşım' : 'matching posts'}
          </div>
        </>
      )}

      <p className="obsession-footnote">
        {tr
          ? 'Sonuçlar belirli konu kategorileriyle yapılan kelime ve ifade eşleştirmelerine dayanır. Bir paylaşım birden fazla konuyla eşleşebilir. Psikolojik bir değerlendirme değildir.'
          : 'Results are based on keyword and phrase matching against predefined topics. A post may match multiple topics. This is not a psychological assessment.'}
      </p>
    </div>
  );
}