import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENARIOS, buildScenarioSystemPrompt } from '../data/scenarios';
import {
  appendSessionHistory,
  countCompletedGoals,
  evaluateGoalProgress,
  filterScenarios,
  formatDuration,
  formatTranscriptForTips,
  getScenarioById,
  isPhraseSaved,
  normalizePhrasingReview,
  toggleSavedPhraseList,
} from './sessionLogic';
import {
  computeRmsLevel,
  downsampleFloat32,
  float32ToPcmBase64,
  pcmBase64ToFloat32,
} from './audioPcm';
import type { SavedPhrase, TranscriptTurn } from '../types';

test('filterScenarios filters by language code and returns all for all', () => {
  const all = filterScenarios(SCENARIOS, 'all');
  assert.equal(all.length, SCENARIOS.length);

  const spanish = filterScenarios(SCENARIOS, 'es');
  assert.equal(spanish.length, 1);
  assert.equal(spanish[0].id, 'madrid-hotel');

  const japanese = filterScenarios(SCENARIOS, 'ja');
  assert.equal(japanese.length, 1);
  assert.equal(japanese[0].id, 'tokyo-coffee');

  const english = filterScenarios(SCENARIOS, 'en');
  assert.equal(english.length, 1);
  assert.equal(english[0].id, 'london-bookshop');

  const chinese = filterScenarios(SCENARIOS, 'zh');
  assert.equal(chinese.length, 1);
  assert.equal(chinese[0].id, 'taipei-dumplings');
});

test('getScenarioById locates scenario or returns undefined', () => {
  assert.equal(getScenarioById(SCENARIOS, 'madrid-hotel')?.city, 'Madrid');
  assert.equal(getScenarioById(SCENARIOS, 'london-bookshop')?.language, 'English');
  assert.equal(getScenarioById(SCENARIOS, 'taipei-dumplings')?.language, 'Chinese');
  assert.equal(getScenarioById(SCENARIOS, 'unknown'), undefined);
});

test('evaluateGoalProgress detects keywords and respects manual overrides', () => {
  const tokyo = SCENARIOS[0];
  const turns: TranscriptTurn[] = [
    {
      id: 't1',
      speaker: 'user',
      text: '店内でホットコーヒーをお願いします。',
      timestamp: 1000,
      mode: 'text',
    },
  ];
  const progress = evaluateGoalProgress(tokyo, turns, { 'tokyo-pay': true });
  assert.equal(progress['tokyo-seat'], true);
  assert.equal(progress['tokyo-drink'], true);
  assert.equal(progress['tokyo-pay'], true);
  assert.equal(countCompletedGoals(progress), 3);

  const overriddenOff = evaluateGoalProgress(tokyo, turns, { 'tokyo-seat': false });
  assert.equal(overriddenOff['tokyo-seat'], false);
});

test('formatDuration pads minutes and seconds cleanly', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(65), '01:05');
  assert.equal(formatDuration(-5), '00:00');
});

test('formatTranscriptForTips formats learner and partner turns', () => {
  const formatted = formatTranscriptForTips(
    [
      { id: '1', speaker: 'partner', text: 'Hola', timestamp: 1, mode: 'text' },
      { id: '2', speaker: 'user', text: 'Buenas tardes', timestamp: 2, mode: 'text' },
    ],
    'Lucía'
  );
  assert.equal(formatted, 'Lucía: Hola\nLearner: Buenas tardes');
});

test('normalizePhrasingReview safely sanitizes malformed and valid payloads', () => {
  const madrid = SCENARIOS[1];
  const fallback = normalizePhrasingReview(null, madrid, 5000);
  assert.equal(fallback.scenarioId, 'madrid-hotel');
  assert.ok(fallback.encouragement.length > 0);
  assert.equal(fallback.tips.length, 0);

  const valid = normalizePhrasingReview(
    {
      encouragement: '  Warm and polite check-in!  ',
      highlights: ['Used buenas tardes', ''],
      tips: [
        {
          original: 'Quiero una habitación tranquila',
          gentlerAlternative: '¿Sería posible tener una habitación tranquila?',
          pronunciation: 'Seh-ree-ah poh-see-bleh...',
          note: 'Using the conditional sounds softer at a hotel desk.',
        },
        { original: '', gentlerAlternative: 'ignored' },
      ],
    },
    madrid,
    9000
  );
  assert.equal(valid.encouragement, 'Warm and polite check-in!');
  assert.deepEqual(valid.highlights, ['Used buenas tardes']);
  assert.equal(valid.tips.length, 1);
  assert.equal(valid.tips[0].id, 'madrid-hotel-tip-9000-0');
});

test('toggleSavedPhraseList adds and removes phrases idempotently', () => {
  const initial: SavedPhrase[] = [];
  const added = toggleSavedPhraseList(
    initial,
    {
      language: 'Japanese',
      scenarioTitle: 'Ordering Coffee in Tokyo',
      phrase: '店内で飲みます',
      pronunciation: 'Tennai de nomimasu',
      note: 'Natural way to say for here.',
    },
    1234
  );
  assert.equal(added.length, 1);
  assert.equal(isPhraseSaved(added, '店内で飲みます', 'Japanese'), true);

  const removed = toggleSavedPhraseList(
    added,
    {
      language: 'Japanese',
      scenarioTitle: 'Ordering Coffee in Tokyo',
      phrase: '店内で飲みます',
      pronunciation: 'Tennai de nomimasu',
      note: 'Natural way to say for here.',
    },
    1235
  );
  assert.equal(removed.length, 0);
});

test('appendSessionHistory caps list and deduplicates by id', () => {
  const base = Array.from({ length: 5 }, (_, idx) => ({
    id: `s-${idx}`,
    scenarioId: 'tokyo-coffee',
    scenarioTitle: 'Ordering Coffee in Tokyo',
    city: 'Tokyo',
    language: 'Japanese',
    turnCount: 4,
    durationSeconds: 120,
    completedGoals: 2,
    totalGoals: 3,
    encouragement: 'Great job',
    tipCount: 2,
    createdAt: idx,
  }));
  const updated = appendSessionHistory(base, { ...base[2], turnCount: 8 }, 4);
  assert.equal(updated.length, 4);
  assert.equal(updated[0].id, 's-2');
  assert.equal(updated[0].turnCount, 8);
});

test('PCM16 encode/decode round-trip and downsampling stay accurate', () => {
  const input = new Float32Array([0, 0.5, -0.5, 1, -1]);
  const b64 = float32ToPcmBase64(input);
  const decoded = pcmBase64ToFloat32(b64);
  assert.equal(decoded.length, input.length);
  assert.ok(Math.abs(decoded[1] - 0.5) < 0.001);
  assert.ok(Math.abs(decoded[2] + 0.5) < 0.001);

  const fortyEightK = new Float32Array(480).fill(0.25);
  const downsampled = downsampleFloat32(fortyEightK, 48000, 16000);
  assert.equal(downsampled.length, 160);
  assert.ok(Math.abs(downsampled[0] - 0.25) < 0.001);

  assert.equal(computeRmsLevel(new Float32Array(0)), 0);
  assert.ok(computeRmsLevel(new Float32Array([0.3, -0.3])) > 0.5);
});

test('buildScenarioSystemPrompt adapts to gentle vs natural speaking pace', () => {
  const gentlePrompt = buildScenarioSystemPrompt(SCENARIOS[0], 'gentle');
  const naturalPrompt = buildScenarioSystemPrompt(SCENARIOS[0], 'natural');
  assert.ok(gentlePrompt.includes('relaxed beginner-friendly pace'));
  assert.ok(naturalPrompt.includes('natural, authentic local conversational cadence'));
});
