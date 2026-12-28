import { useCallback, useEffect, useRef, useState } from 'react';
import { SCENARIOS } from './data/scenarios';
import type {
  PhrasingReview,
  SavedPhrase,
  Scenario,
  SessionRecord,
  SpeakingPace,
  TranscriptTurn,
  ViewTab,
} from './types';
import {
  appendSessionHistory,
  getScenarioById,
  toggleSavedPhraseList,
} from './utils/sessionLogic';
import { TopBar } from './components/TopBar';
import { ScenarioExplorer } from './components/ScenarioExplorer';
import { LiveStudio } from './components/LiveStudio';
import { PostSessionReview } from './components/PostSessionReview';
import { PhrasebookView } from './components/PhrasebookView';
import { HistoryView } from './components/HistoryView';

const STORAGE_PHRASES_KEY = 'parla_saved_phrases_v1';
const STORAGE_HISTORY_KEY = 'parla_session_history_v1';

const STARTER_PHRASES: SavedPhrase[] = [
  {
    id: 'starter-ja-1',
    language: 'Japanese',
    scenarioTitle: 'Ordering Coffee in Tokyo',
    phrase: '店内でお願いします。',
    pronunciation: 'Tennai de onegaishimasu.',
    note: 'A polite, natural way to say "for here" at any café counter.',
    savedAt: 1700000000000,
  },
  {
    id: 'starter-es-1',
    language: 'Spanish',
    scenarioTitle: 'Checking into a Hotel in Madrid',
    phrase: '¿Sería posible tener una habitación tranquila?',
    pronunciation: 'Seh-ree-ah poh-see-bleh teh-ner oo-nah ah-bee-tah-syon tran-kee-lah?',
    note: 'Using "¿Sería posible...?" softens requests warmly at Spanish hotel desks.',
    savedAt: 1700000000001,
  },
];

function createOpeningTurn(scenario: Scenario): TranscriptTurn {
  return {
    id: `opening-${scenario.id}-${Date.now()}`,
    speaker: 'partner',
    text: scenario.openingLine,
    reading: scenario.openingReading,
    english: scenario.openingEnglish,
    timestamp: Date.now(),
    mode: 'text',
  };
}

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const initialAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [activeTab, setActiveTab] = useState<ViewTab>(
    initialAutostart ? 'studio' : 'scenarios'
  );
  const [activeScenario, setActiveScenario] = useState<Scenario>(SCENARIOS[0]);
  const [pace, setPace] = useState<SpeakingPace>('gentle');
  const [turns, setTurns] = useState<TranscriptTurn[]>(() => [
    createOpeningTurn(SCENARIOS[0]),
  ]);
  const [latestReview, setLatestReview] = useState<PhrasingReview | null>(null);
  const [isGeneratingReview, setIsGeneratingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [savedPhrases, setSavedPhrases] = useState<SavedPhrase[]>(() =>
    loadStoredJson<SavedPhrase[]>(STORAGE_PHRASES_KEY, STARTER_PHRASES)
  );
  const [sessionHistory, setSessionHistory] = useState<SessionRecord[]>(() =>
    loadStoredJson<SessionRecord[]>(STORAGE_HISTORY_KEY, [])
  );

  // Track active live streaming turn IDs so incoming transcript deltas merge cleanly
  const streamingTurnIdRef = useRef<{ user: string | null; partner: string | null }>({
    user: null,
    partner: null,
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab, activeScenario.id]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PHRASES_KEY, JSON.stringify(savedPhrases));
    } catch {
      // Ignore quota errors
    }
  }, [savedPhrases]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(sessionHistory));
    } catch {
      // Ignore quota errors
    }
  }, [sessionHistory]);

  const startScenario = useCallback((scenario: Scenario) => {
    streamingTurnIdRef.current = { user: null, partner: null };
    setActiveScenario(scenario);
    setTurns([createOpeningTurn(scenario)]);
    setLatestReview(null);
    setReviewError(null);
    setActiveTab('studio');
  }, []);

  const handleAddTurn = useCallback((turn: TranscriptTurn) => {
    setTurns((prev) => [...prev, turn]);
  }, []);

  const handleAppendTranscriptDelta = useCallback(
    (speaker: 'user' | 'partner', delta: string) => {
      if (!delta) return;
      const existingId = streamingTurnIdRef.current[speaker];

      if (!existingId) {
        const newId = `live-${speaker}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        streamingTurnIdRef.current[speaker] = newId;
        setTurns((prev) => [
          ...prev,
          {
            id: newId,
            speaker,
            text: delta,
            timestamp: Date.now(),
            mode: 'voice',
          },
        ]);
        return;
      }

      setTurns((prev) =>
        prev.map((turn) =>
          turn.id === existingId ? { ...turn, text: `${turn.text}${delta}` } : turn
        )
      );
    },
    []
  );

  const handleFinalizeLiveTurn = useCallback((speaker: 'user' | 'partner') => {
    streamingTurnIdRef.current[speaker] = null;
  }, []);

  const handleResetSession = useCallback(() => {
    streamingTurnIdRef.current = { user: null, partner: null };
    setTurns([createOpeningTurn(activeScenario)]);
    setReviewError(null);
  }, [activeScenario]);

  const handleRequestReview = useCallback(
    async (durationSeconds: number, completedGoals: number) => {
      setIsGeneratingReview(true);
      setReviewError(null);
      try {
        const response = await fetch('/api/session/tips', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scenarioId: activeScenario.id,
            turns,
          }),
        });
        const data = (await response.json()) as PhrasingReview & { error?: string };
        if (!response.ok) {
          throw new Error(data.error || 'Could not generate phrasing tips.');
        }

        setLatestReview(data);
        const record: SessionRecord = {
          id: `session-${Date.now()}`,
          scenarioId: activeScenario.id,
          scenarioTitle: activeScenario.title,
          city: activeScenario.city,
          language: activeScenario.language,
          turnCount: turns.filter((t) => t.speaker === 'user').length,
          durationSeconds,
          completedGoals,
          totalGoals: activeScenario.goals.length,
          encouragement: data.encouragement,
          tipCount: data.tips.length,
          createdAt: Date.now(),
        };
        setSessionHistory((prev) => appendSessionHistory(prev, record));
        setActiveTab('review');
      } catch (err) {
        setReviewError(
          err instanceof Error ? err.message : 'Unable to prepare your phrasing review.'
        );
      } finally {
        setIsGeneratingReview(false);
      }
    },
    [activeScenario, turns]
  );

  const handleToggleSavePhrase = useCallback(
    (candidate: Omit<SavedPhrase, 'id' | 'savedAt'>) => {
      setSavedPhrases((prev) => toggleSavedPhraseList(prev, candidate));
    },
    []
  );

  const handleRemovePhrase = useCallback((phrase: SavedPhrase) => {
    setSavedPhrases((prev) => prev.filter((item) => item.id !== phrase.id));
  }, []);

  const handleReplayScenario = useCallback(
    (scenarioId: string) => {
      const found = getScenarioById(SCENARIOS, scenarioId) ?? SCENARIOS[0];
      startScenario(found);
    },
    [startScenario]
  );

  const hasActiveSession = turns.some((t) => t.speaker === 'user');

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#17191E]">
      <TopBar
        activeTab={activeTab}
        onNavigate={(tab) => setActiveTab(tab)}
        onStartQuickPractice={() => {
          if (hasActiveSession) {
            setActiveTab('studio');
          } else {
            startScenario(activeScenario);
          }
        }}
        hasActiveSession={hasActiveSession}
      />

      {activeTab === 'scenarios' && (
        <ScenarioExplorer
          scenarios={SCENARIOS}
          activeScenarioId={activeScenario.id}
          onSelectScenario={startScenario}
        />
      )}

      {activeTab === 'studio' && (
        <LiveStudio
          scenario={activeScenario}
          pace={pace}
          onChangePace={setPace}
          turns={turns}
          onAddTurn={handleAddTurn}
          onAppendTranscriptDelta={handleAppendTranscriptDelta}
          onFinalizeLiveTurn={handleFinalizeLiveTurn}
          onResetSession={handleResetSession}
          onBackToScenarios={() => setActiveTab('scenarios')}
          onRequestReview={handleRequestReview}
          isGeneratingReview={isGeneratingReview}
          reviewError={reviewError}
        />
      )}

      {activeTab === 'review' && latestReview && (
        <PostSessionReview
          review={latestReview}
          savedPhrases={savedPhrases}
          onToggleSavePhrase={handleToggleSavePhrase}
          onPracticeAgain={() => startScenario(activeScenario)}
          onChooseAnother={() => setActiveTab('scenarios')}
        />
      )}

      {activeTab === 'phrasebook' && (
        <PhrasebookView
          phrases={savedPhrases}
          onRemovePhrase={handleRemovePhrase}
          onExploreScenarios={() => setActiveTab('scenarios')}
        />
      )}

      {activeTab === 'history' && (
        <HistoryView
          sessions={sessionHistory}
          onReplayScenario={handleReplayScenario}
          onExploreScenarios={() => setActiveTab('scenarios')}
        />
      )}

      <footer className="mt-16 border-t border-[#E2DFD7] py-8">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#5C606B]">
          <span>Parla · Conversational language practice</span>
          <span>Tokyo · Madrid · Paris · Rome · London · Taipei</span>
        </div>
      </footer>
    </div>
  );
}
