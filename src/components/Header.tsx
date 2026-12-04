import { Globe, Play } from 'lucide-react';
import { APP_TABS, AppTab } from './MobileTabBar';
import { MyReelLogo } from './MyReelLogo';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onWatchFeatured: () => void;
  onOpenWebsite?: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  onWatchFeatured,
  onOpenWebsite,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-6 px-6 py-3">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          aria-label="MyReel Home"
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F2B705]"
        >
          <MyReelLogo size="md" />
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {APP_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`border-b-2 py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#F2B705] text-[#F4F4F5]'
                    : 'border-transparent text-zinc-400 hover:text-[#F4F4F5]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {onOpenWebsite && (
            <button
              type="button"
              onClick={onOpenWebsite}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#131317] px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-[#F2B705]/40 hover:text-white whitespace-nowrap shrink-0"
            >
              <Globe className="h-3.5 w-3.5 text-[#F2B705]" />
              <span>Website</span>
            </button>
          )}
          <button
            type="button"
            onClick={onWatchFeatured}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705]"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>Watch Now</span>
          </button>
        </div>
      </div>
    </header>
  );
}
