export type LanguageCode = 'ja' | 'es' | 'fr' | 'it' | 'en' | 'zh';

export type LanguageFilter = 'all' | LanguageCode;

export type SpeakingPace = 'gentle' | 'natural';

export type ViewTab = 'scenarios' | 'studio' | 'review' | 'phrasebook' | 'history';

export interface RescuePhrase {
  id: string;
  target: string;
  reading: string;
  english: string;
}

export interface ScenarioGoal {
  id: string;
  label: string;
  keywords: string[];
}

export interface Scenario {
  id: string;
  title: string;
  city: string;
  country: string;
  language: string;
  languageCode: LanguageCode;
  level: 'Beginner-Friendly' | 'Everyday' | 'Conversational';
  durationLabel: string;
  personaName: string;
  personaRole: string;
  voiceName: string;
  imageUrl: string;
  imageAlt: string;
  settingSummary: string;
  openingLine: string;
  openingReading: string;
  openingEnglish: string;
  goals: ScenarioGoal[];
  rescuePhrases: RescuePhrase[];
}

export interface TranscriptTurn {
  id: string;
  speaker: 'user' | 'partner';
  text: string;
  reading?: string;
  english?: string;
  timestamp: number;
  mode: 'voice' | 'text';
}

export interface PhrasingTip {
  id: string;
  original: string;
  gentlerAlternative: string;
  pronunciation: string;
  note: string;
}

export interface PhrasingReview {
  scenarioId: string;
  scenarioTitle: string;
  language: string;
  encouragement: string;
  highlights: string[];
  tips: PhrasingTip[];
  createdAt: number;
}

export interface SavedPhrase {
  id: string;
  language: string;
  scenarioTitle: string;
  phrase: string;
  pronunciation: string;
  note: string;
  savedAt: number;
}

export interface SessionRecord {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  city: string;
  language: string;
  turnCount: number;
  durationSeconds: number;
  completedGoals: number;
  totalGoals: number;
  encouragement: string;
  tipCount: number;
  createdAt: number;
}
