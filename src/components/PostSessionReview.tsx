import { ArrowLeft, Bookmark, BookmarkCheck, CheckCircle2, RotateCcw } from 'lucide-react';
import type { PhrasingReview, SavedPhrase } from '../types';
import { isPhraseSaved } from '../utils/sessionLogic';

interface PostSessionReviewProps {
  review: PhrasingReview;
  savedPhrases: SavedPhrase[];
  onToggleSavePhrase: (candidate: Omit<SavedPhrase, 'id' | 'savedAt'>) => void;
  onPracticeAgain: () => void;
  onChooseAnother: () => void;
}

export function PostSessionReview({
  review,
  savedPhrases,
  onToggleSavePhrase,
  onPracticeAgain,
  onChooseAnother,
}: PostSessionReviewProps) {
  return (
    <main className="mx-auto max-w-[960px] px-6 py-10 md:py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#5C606B]">
            <span className="font-medium text-[#1E3A8A]">{review.language}</span>
            <span aria-hidden="true">·</span>
            <span>{review.scenarioTitle}</span>
            <span aria-hidden="true">·</span>
            <span>Post-session notes</span>
          </div>
          <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-[#17191E]">
            Gentle Phrasing Notes
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onChooseAnother}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E2DFD7] bg-white px-4 py-2 text-sm font-medium text-[#17191E] hover:bg-[#ECEAE4] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>All Scenarios</span>
          </button>
          <button
            type="button"
            onClick={onPracticeAgain}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172E6E] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Practice Again</span>
          </button>
        </div>
      </div>

      {/* Warm Encouragement + What Sounded Natural */}
      <section className="rounded-xl border border-[#E2DFD7] bg-white p-6 md:p-8">
        <p className="font-display text-xl leading-relaxed text-[#17191E]">
          {review.encouragement}
        </p>

        <div className="mt-6 border-t border-[#ECEAE4] pt-5">
          <h2 className="text-sm font-semibold text-[#17191E]">What sounded great</h2>
          <ul className="mt-3 space-y-2.5">
            {review.highlights.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-[#454954]">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Gentle Phrasing Comparisons */}
      <section className="mt-8">
        <h2 className="font-display text-2xl font-semibold text-[#17191E]">
          Softer &amp; More Local Phrasing
        </h2>
        <p className="mt-1 text-sm text-[#5C606B]">
          Optional tweaks to help your lines feel even warmer next time. Save any phrase to revisit later.
        </p>

        {review.tips.length === 0 ? (
          <div className="mt-5 rounded-xl border border-[#E2DFD7] bg-white p-6 text-sm text-[#454954]">
            Your phrasing was already crisp and natural throughout this exchange. Try another turn or switch to Natural Pace for a new challenge.
          </div>
        ) : (
          <div className="mt-5 space-y-4" data-testid="phrasing-tips-list">
            {review.tips.map((tip) => {
              const saved = isPhraseSaved(
                savedPhrases,
                tip.gentlerAlternative,
                review.language
              );
              return (
                <article
                  key={tip.id}
                  className="rounded-xl border border-[#E2DFD7] bg-white p-6"
                >
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-[#5C606B]">What you said</p>
                      <p className="mt-1.5 text-base text-[#454954]">{tip.original}</p>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-[#059669]">
                        A softer local way
                      </p>
                      <p className="mt-1.5 text-base font-semibold text-[#17191E]">
                        {tip.gentlerAlternative}
                      </p>
                      {tip.pronunciation && (
                        <p className="mt-1 text-xs italic text-[#5C606B]">
                          {tip.pronunciation}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#ECEAE4] pt-4">
                    <p className="max-w-2xl text-sm text-[#454954]">{tip.note}</p>

                    <button
                      type="button"
                      onClick={() =>
                        onToggleSavePhrase({
                          language: review.language,
                          scenarioTitle: review.scenarioTitle,
                          phrase: tip.gentlerAlternative,
                          pronunciation: tip.pronunciation,
                          note: tip.note,
                        })
                      }
                      aria-pressed={saved}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        saved
                          ? 'border-[#1E3A8A] bg-[#1E3A8A]/8 text-[#1E3A8A]'
                          : 'border-[#E2DFD7] bg-white text-[#17191E] hover:bg-[#F7F6F2]'
                      }`}
                    >
                      {saved ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Saved to Phrasebook</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save Phrase</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
