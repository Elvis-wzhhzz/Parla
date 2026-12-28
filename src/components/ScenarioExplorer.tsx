import { useState } from 'react';
import { ArrowRight, MessageCircle, Mic } from 'lucide-react';
import type { LanguageFilter, Scenario } from '../types';
import { filterScenarios } from '../utils/sessionLogic';

interface ScenarioExplorerProps {
  scenarios: Scenario[];
  activeScenarioId: string;
  onSelectScenario: (scenario: Scenario) => void;
}

const LANGUAGE_FILTERS: { id: LanguageFilter; label: string }[] = [
  { id: 'all', label: 'All Languages' },
  { id: 'ja', label: 'Japanese' },
  { id: 'es', label: 'Spanish' },
  { id: 'fr', label: 'French' },
  { id: 'it', label: 'Italian' },
  { id: 'en', label: 'English' },
  { id: 'zh', label: 'Chinese' },
];

function ScenarioCardImage({ scenario }: { scenario: Scenario }) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#ECEAE4] p-6 text-center">
        <MessageCircle className="mb-2 h-7 w-7 text-[#5C606B]" aria-hidden="true" />
        <span className="font-display text-lg text-[#17191E]">{scenario.city}</span>
        <span className="text-xs text-[#5C606B]">{scenario.language}</span>
      </div>
    );
  }

  return (
    <img
      src={scenario.imageUrl}
      alt={scenario.imageAlt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
    />
  );
}

export function ScenarioExplorer({
  scenarios,
  activeScenarioId,
  onSelectScenario,
}: ScenarioExplorerProps) {
  const [filter, setFilter] = useState<LanguageFilter>('all');
  const visibleScenarios = filterScenarios(scenarios, filter);
  const featuredScenario = scenarios[0];

  return (
    <main className="mx-auto max-w-[1200px] px-6 py-10 md:py-14">
      {/* Editorial Hero */}
      <section className="grid grid-cols-1 gap-8 border-b border-[#E2DFD7] pb-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="text-sm font-medium text-[#5C606B]">
            Everyday voice &amp; text roleplay
          </p>
          <h1
            className="mt-3 font-display text-[clamp(2.25rem,4vw,3.4rem)] font-semibold leading-[1.12] tracking-tight text-[#17191E]"
            style={{ textWrap: 'balance' }}
          >
            Speak naturally before you step up to the counter.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#454954]">
            Choose a real-world scene in Tokyo, Madrid, Paris, Rome, London, or Taipei.
            Converse in real time by voice or keyboard, then review gentle phrasing notes
            tailored to what you actually said.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onSelectScenario(featuredScenario)}
              className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#172E6E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>Practice {featuredScenario.city} Coffee</span>
            </button>
            <a
              href="#scenario-catalog"
              className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#17191E] underline decoration-[#C8C3B8] underline-offset-4 transition-colors hover:decoration-[#1E3A8A] whitespace-nowrap shrink-0"
            >
              Browse all scenes
            </a>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl border border-[#E2DFD7] bg-white p-6">
            <div className="flex items-center justify-between text-xs text-[#5C606B]">
              <span>How a session works</span>
              <span className="font-mono tabular-nums">3 steps</span>
            </div>
            <ol className="mt-4 space-y-4">
              <li className="border-b border-[#ECEAE4] pb-3">
                <p className="text-sm font-semibold text-[#17191E]">
                  01. Pick a neighborhood scene
                </p>
                <p className="mt-1 text-sm text-[#5C606B]">
                  Choose your target language and set a relaxed or natural speaking pace.
                </p>
              </li>
              <li className="border-b border-[#ECEAE4] pb-3">
                <p className="text-sm font-semibold text-[#17191E]">
                  02. Talk without interruption
                </p>
                <p className="mt-1 text-sm text-[#5C606B]">
                  Your partner stays in character—no mid-sentence grammar scolding.
                </p>
              </li>
              <li>
                <p className="text-sm font-semibold text-[#17191E]">
                  03. Read gentle phrasing tips
                </p>
                <p className="mt-1 text-sm text-[#5C606B]">
                  See softer, local ways to express your lines and save favorites to your phrasebook.
                </p>
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* Scenario Catalog */}
      <section id="scenario-catalog" className="pt-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#17191E]">
              Everyday Scenarios
            </h2>
            <p className="mt-1 text-sm text-[#5C606B]">
              Select any scene to open the live voice and text studio.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter scenarios by language"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#ECEAE4] p-1"
          >
            {LANGUAGE_FILTERS.map((item) => {
              const selected = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  aria-pressed={selected}
                  className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                    selected
                      ? 'bg-white text-[#17191E] shadow-xs'
                      : 'text-[#5C606B] hover:text-[#17191E]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2" data-testid="scenario-grid">
          {visibleScenarios.map((scenario) => {
            const isActive = scenario.id === activeScenarioId;
            return (
              <article
                key={scenario.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E2DFD7] bg-white transition-colors duration-150 hover:border-[#C7C2B6]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#ECEAE4]">
                  <ScenarioCardImage scenario={scenario} />
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C606B]">
                      <span className="font-medium text-[#1E3A8A]">{scenario.language}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {scenario.city}, {scenario.country}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{scenario.level}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{scenario.durationLabel}</span>
                    </div>

                    <h3 className="mt-2 font-display text-xl font-semibold text-[#17191E]">
                      {scenario.title}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-[#454954]">
                      {scenario.settingSummary}
                    </p>

                    <div className="mt-4 rounded-lg bg-[#F7F6F2] p-3.5">
                      <p className="text-xs font-medium text-[#5C606B]">
                        {scenario.personaName} ({scenario.personaRole}) opens with:
                      </p>
                      <p className="mt-1 text-sm font-medium text-[#17191E]">
                        “{scenario.openingLine}”
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#ECEAE4] pt-4">
                    <span className="text-xs text-[#5C606B]">
                      {scenario.goals.length} conversation goals
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectScenario(scenario)}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#172E6E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                    >
                      <span>{isActive ? 'Open Studio' : 'Start Conversation'}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
