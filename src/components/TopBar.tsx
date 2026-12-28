import type { ViewTab } from '../types';

interface TopBarProps {
  activeTab: ViewTab;
  onNavigate: (tab: ViewTab) => void;
  onStartQuickPractice: () => void;
  hasActiveSession: boolean;
}

const NAV_ITEMS: { id: ViewTab; label: string }[] = [
  { id: 'scenarios', label: 'Scenarios' },
  { id: 'studio', label: 'Studio' },
  { id: 'phrasebook', label: 'Phrasebook' },
  { id: 'history', label: 'History' },
];

export function TopBar({
  activeTab,
  onNavigate,
  onStartQuickPractice,
  hasActiveSession,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2DFD7] bg-[#F7F6F2]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-3 md:py-4">
        <button
          type="button"
          onClick={() => onNavigate('scenarios')}
          className="font-display text-2xl font-semibold tracking-tight text-[#17191E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
        >
          Parla
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeTab === item.id ||
              (activeTab === 'review' && item.id === 'studio');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] ${
                  isActive
                    ? 'text-[#17191E] font-semibold'
                    : 'text-[#5C606B] hover:text-[#17191E]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#1E3A8A]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onStartQuickPractice}
            className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#172E6E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            {hasActiveSession ? 'Resume Studio' : 'Start Practice'}
          </button>
        </div>
      </div>

      {/* Mobile single-row navigation strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-around border-t border-[#E2DFD7] px-4 py-1 text-xs font-medium"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            activeTab === item.id ||
            (activeTab === 'review' && item.id === 'studio');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[36px] px-2 py-1 whitespace-nowrap shrink-0 ${
                isActive ? 'text-[#1E3A8A] font-semibold' : 'text-[#5C606B]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
