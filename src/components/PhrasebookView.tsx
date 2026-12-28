import { Trash2 } from 'lucide-react';
import type { SavedPhrase } from '../types';

interface PhrasebookViewProps {
  phrases: SavedPhrase[];
  onRemovePhrase: (phrase: SavedPhrase) => void;
  onExploreScenarios: () => void;
}

export function PhrasebookView({
  phrases,
  onRemovePhrase,
  onExploreScenarios,
}: PhrasebookViewProps) {
  return (
    <main className="mx-auto max-w-[960px] px-6 py-10 md:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#17191E]">
            Personal Phrasebook
          </h1>
          <p className="mt-1.5 text-sm text-[#5C606B]">
            Natural expressions saved from your post-session phrasing notes.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#5C606B]">
          {phrases.length} {phrases.length === 1 ? 'phrase' : 'phrases'}
        </span>
      </div>

      {phrases.length === 0 ? (
        <div className="rounded-xl border border-[#E2DFD7] bg-white p-8 text-center">
          <p className="font-display text-xl text-[#17191E]">Your phrasebook is empty</p>
          <p className="mt-2 text-sm text-[#5C606B]">
            Finish a scenario conversation and save gentle phrasing tips to build your travel pocket guide.
          </p>
          <button
            type="button"
            onClick={onExploreScenarios}
            className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172E6E]"
          >
            Browse Scenarios
          </button>
        </div>
      ) : (
        <div className="space-y-4" data-testid="phrasebook-list">
          {phrases.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2DFD7] bg-white p-6 sm:flex-row sm:items-start"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C606B]">
                  <span className="font-medium text-[#1E3A8A]">{item.language}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.scenarioTitle}</span>
                </div>
                <p className="mt-2 font-display text-xl font-semibold text-[#17191E]">
                  {item.phrase}
                </p>
                {item.pronunciation && (
                  <p className="mt-1 text-xs italic text-[#5C606B]">{item.pronunciation}</p>
                )}
                <p className="mt-2.5 text-sm text-[#454954]">{item.note}</p>
              </div>

              <button
                type="button"
                onClick={() => onRemovePhrase(item)}
                aria-label={`Remove saved phrase: ${item.phrase}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-lg border border-[#E2DFD7] bg-white px-3 py-1.5 text-xs font-medium text-[#5C606B] hover:border-[#DC2626]/40 hover:text-[#B91C1C] whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
