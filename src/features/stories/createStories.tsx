import type { Story } from './StoryPlayer';
import type { AnalysisReports } from '../../workers/archiveWorker.types';

import { IntroStory } from './chapters/IntroStory';
import { ReportCardStory } from './chapters/ReportCardStory';
import { ErasStory } from './chapters/ErasStory';
import { VocabularyStory } from './chapters/VocabularyStory';
import { DNAStory } from './chapters/DNAStory';
import { AuraStory } from './chapters/AuraStory';
import { GalaxyStory } from './chapters/GalaxyStory';
import { AwardsStory } from './chapters/AwardsStory';
import { BingoStory } from './chapters/BingoStory';
import { PassportStory } from './chapters/PassportStory';
import { ExtendedStory } from './chapters/ExtendedStory';
import { ObsessionStory } from './chapters/ObsessionStory';

export function createStories(reports: AnalysisReports): Story[] {
  return [
    {
      id: 'intro',
      title: {
        tr: 'Hoş geldin',
        en: 'Welcome',
      },
      theme: 'blue',
      content: <IntroStory />,
    },
    {
      id: 'report-card',
      title: {
        tr: 'Twitter Karnen',
        en: 'Twitter Report Card',
      },
      theme: 'light',
      content: <ReportCardStory reports={reports} />,
    },
    {
      id: 'eras',
      title: {
        tr: 'Twitter Dönemlerin',
        en: 'Twitter Eras',
      },
      theme: 'light',
      content: <ErasStory reports={reports} />,
    },
    {
      id: 'vocabulary',
      title: {
        tr: 'İnternet Sözlüğün',
        en: 'Internet Dictionary',
      },
      theme: 'acid',
      content: <VocabularyStory reports={reports} />,
    },
    {
  id: 'obsession',
  title: {
    tr: 'Yılın Takıntısı',
    en: 'Your Obsession',
  },
  theme: 'acid',
  content: <ObsessionStory reports={reports} />,
},
    {
      id: 'dna',
      title: {
        tr: "Twitter DNA'n",
        en: 'Twitter DNA',
      },
      theme: 'dark',
      content: <DNAStory reports={reports} />,
    },
    {
      id: 'twitter-aura',
      title: {
        tr: 'Twitter Auran',
        en: 'Twitter Aura',
      },
      theme: 'blue',
      content: <AuraStory reports={reports} />,
    },
    {
      id: 'galaxy',
      title: {
        tr: 'Twitter Galaksin',
        en: 'Twitter Galaxy',
      },
      theme: 'dark',
      content: <GalaxyStory reports={reports} />,
    },
    {
      id: 'awards',
      title: {
        tr: 'Twitter Ödüllerin',
        en: 'Twitter Awards',
      },
      theme: 'light',
      content: <AwardsStory reports={reports} />,
    },
    {
      id: 'bingo',
      title: {
        tr: 'Twitter Bingo',
        en: 'Twitter Bingo',
      },
      theme: 'light',
      content: <BingoStory reports={reports} />,
    },
    {
      id: 'passport',
      title: {
        tr: 'İnternet Pasaportun',
        en: 'Internet Passport',
      },
      theme: 'dark',
      content: <PassportStory reports={reports} />,
    },
    {
      id: 'extended',
      title: {
        tr: 'Extended Wrapped',
        en: 'Extended Wrapped',
      },
      theme: 'acid',
      content: <ExtendedStory reports={reports} />,
    },
  ];
}
