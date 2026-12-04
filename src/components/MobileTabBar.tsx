import { Compass, Film, Gamepad2, Home, Users } from 'lucide-react';

export type AppTab = 'home' | 'watch' | 'tv' | 'games' | 'community';

export const APP_TABS: Array<{ id: AppTab; label: string; mobileLabel: string }> = [
  { id: 'home', label: 'Home', mobileLabel: 'Home' },
  { id: 'watch', label: 'Watch', mobileLabel: 'Watch' },
  { id: 'tv', label: 'TV & Search', mobileLabel: 'TV' },
  { id: 'games', label: 'Games', mobileLabel: 'Games' },
  { id: 'community', label: 'Community', mobileLabel: 'Store' },
];

interface MobileTabBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

export function MobileTabBar({ activeTab, onSelectTab }: MobileTabBarProps) {
  const getIcon = (id: AppTab, active: boolean) => {
    const cls = `h-5 w-5 ${active ? 'text-[#F2B705]' : 'text-zinc-400'}`;
    switch (id) {
      case 'home':
        return <Home className={cls} aria-hidden="true" />;
      case 'watch':
        return <Film className={cls} aria-hidden="true" />;
      case 'tv':
        return <Compass className={cls} aria-hidden="true" />;
      case 'games':
        return <Gamepad2 className={cls} aria-hidden="true" />;
      case 'community':
        return <Users className={cls} aria-hidden="true" />;
    }
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#09090B]/95 backdrop-blur-md md:hidden"
    >
      <div className="grid h-14 grid-cols-5 items-center">
        {APP_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className="flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors"
            >
              {getIcon(tab.id, active)}
              <span
                className={`text-[10px] font-medium tracking-tight whitespace-nowrap ${
                  active ? 'text-[#F2B705]' : 'text-zinc-400'
                }`}
              >
                {tab.mobileLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
