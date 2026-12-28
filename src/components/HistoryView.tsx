import { ArrowRight } from 'lucide-react';
import type { SessionRecord } from '../types';
import { formatDuration } from '../utils/sessionLogic';

interface HistoryViewProps {
  sessions: SessionRecord[];
  onReplayScenario: (scenarioId: string) => void;
  onExploreScenarios: () => void;
}

export function HistoryView({
  sessions,
  onReplayScenario,
  onExploreScenarios,
}: HistoryViewProps) {
  return (
    <main className="mx-auto max-w-[960px] px-6 py-10 md:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#17191E]">
            Recent Practice
          </h1>
          <p className="mt-1.5 text-sm text-[#5C606B]">
            Your completed conversations and goal progress from this browser.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#5C606B]">
          {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
        </span>
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-8 text-center">
          <p className="font-display text-xl text-[#17191E]">No completed sessions yet</p>
          <p className="mt-2 text-sm text-[#5C606B]">
            Start a short roleplay in Tokyo, Madrid, Paris, Rome, London, or Taipei and finish with gentle phrasing tips to log your first practice.
          </p>
          <button
            type="button"
            onClick={onExploreScenarios}
            className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172E6E]"
          >
            Choose a Scenario
          </button>
        </div>
      ) : (
        <div className="space-y-4" data-testid="history-list">
          {sessions.map((session) => (
            <article
              key={session.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2DFD7] bg-white p-6 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C606B]">
                  <span className="font-medium text-[#1E3A8A]">{session.language}</span>
                  <span aria-hidden="true">·</span>
                  <span>{session.city}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatDuration(session.durationSeconds)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {session.completedGoals}/{session.totalGoals} goals
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-xl font-semibold text-[#17191E]">
                  {session.scenarioTitle}
                </h2>
                <p className="mt-1.5 text-sm text-[#454954]">{session.encouragement}</p>
              </div>

              <button
                type="button"
                onClick={() => onReplayScenario(session.scenarioId)}
                className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-lg border border-[#E2DFD7] bg-white px-4 py-2 text-sm font-medium text-[#17191E] hover:bg-[#F7F6F2] whitespace-nowrap shrink-0 sm:self-center"
              >
                <span>Practice Again</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
