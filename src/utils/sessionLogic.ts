import type {
  LanguageFilter,
  PhrasingReview,
  PhrasingTip,
  SavedPhrase,
  Scenario,
  SessionRecord,
  TranscriptTurn,
} from '../types';

export function filterScenarios(scenarios: Scenario[], language: LanguageFilter): Scenario[] {
  if (language === 'all') {
    return scenarios;
  }
  return scenarios.filter((scenario) => scenario.languageCode === language);
}

export function getScenarioById(scenarios: Scenario[], id: string): Scenario | undefined {
  return scenarios.find((scenario) => scenario.id === id);
}

export function evaluateGoalProgress(
  scenario: Scenario,
  turns: TranscriptTurn[],
  manualOverrides: Record<string, boolean> = {}
): Record<string, boolean> {
  const userText = turns
    .filter((turn) => turn.speaker === 'user')
    .map((turn) => turn.text.toLowerCase())
    .join(' ');

  const progress: Record<string, boolean> = {};
  for (const goal of scenario.goals) {
    if (typeof manualOverrides[goal.id] === 'boolean') {
      progress[goal.id] = manualOverrides[goal.id];
      continue;
    }
    progress[goal.id] = goal.keywords.some((kw) => userText.includes(kw.toLowerCase()));
  }
  return progress;
}

export function countCompletedGoals(progress: Record<string, boolean>): number {
  return Object.values(progress).filter(Boolean).length;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTranscriptForTips(turns: TranscriptTurn[], partnerName: string): string {
  return turns
    .map((turn) => {
      const label = turn.speaker === 'user' ? 'Learner' : partnerName;
      return `${label}: ${turn.text}`;
    })
    .join('\n');
}

export function normalizePhrasingReview(
  raw: unknown,
  scenario: Scenario,
  now: number = Date.now()
): PhrasingReview {
  const fallback: PhrasingReview = {
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    language: scenario.language,
    encouragement: `Great effort practicing ${scenario.language} in ${scenario.city}. You jumped right into the conversation and kept things moving smoothly.`,
    highlights: [
      'You engaged naturally with the scenario context.',
      'Your turns stayed clear and polite.',
    ],
    tips: [],
    createdAt: now,
  };

  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const obj = raw as Record<string, unknown>;
  const encouragement =
    typeof obj.encouragement === 'string' && obj.encouragement.trim().length > 0
      ? obj.encouragement.trim()
      : fallback.encouragement;

  const highlights = Array.isArray(obj.highlights)
    ? obj.highlights
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim())
        .slice(0, 4)
    : fallback.highlights;

  const rawTips = Array.isArray(obj.tips) ? obj.tips : [];
  const tips: PhrasingTip[] = rawTips
    .map((entry, idx): PhrasingTip | null => {
      if (!entry || typeof entry !== 'object') return null;
      const tipObj = entry as Record<string, unknown>;
      const original = typeof tipObj.original === 'string' ? tipObj.original.trim() : '';
      const gentlerAlternative =
        typeof tipObj.gentlerAlternative === 'string' ? tipObj.gentlerAlternative.trim() : '';
      const pronunciation =
        typeof tipObj.pronunciation === 'string' ? tipObj.pronunciation.trim() : '';
      const note = typeof tipObj.note === 'string' ? tipObj.note.trim() : '';
      if (!original || !gentlerAlternative) return null;
      return {
        id: `${scenario.id}-tip-${now}-${idx}`,
        original,
        gentlerAlternative,
        pronunciation,
        note: note || 'Sounds warmer and more natural in everyday conversation.',
      };
    })
    .filter((tip): tip is PhrasingTip => tip !== null)
    .slice(0, 5);

  return {
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    language: scenario.language,
    encouragement,
    highlights: highlights.length > 0 ? highlights : fallback.highlights,
    tips,
    createdAt: now,
  };
}

export function toggleSavedPhraseList(
  existing: SavedPhrase[],
  candidate: Omit<SavedPhrase, 'id' | 'savedAt'>,
  now: number = Date.now()
): SavedPhrase[] {
  const normalizedTarget = candidate.phrase.trim().toLowerCase();
  const match = existing.find(
    (item) =>
      item.phrase.trim().toLowerCase() === normalizedTarget &&
      item.language === candidate.language
  );

  if (match) {
    return existing.filter((item) => item.id !== match.id);
  }

  const nextItem: SavedPhrase = {
    ...candidate,
    id: `phrase-${now}-${Math.random().toString(36).slice(2, 7)}`,
    savedAt: now,
  };
  return [nextItem, ...existing];
}

export function isPhraseSaved(existing: SavedPhrase[], phrase: string, language: string): boolean {
  const normalized = phrase.trim().toLowerCase();
  return existing.some(
    (item) => item.phrase.trim().toLowerCase() === normalized && item.language === language
  );
}

export function appendSessionHistory(
  existing: SessionRecord[],
  record: SessionRecord,
  maxItems: number = 20
): SessionRecord[] {
  const deduped = existing.filter((item) => item.id !== record.id);
  return [record, ...deduped].slice(0, maxItems);
}
