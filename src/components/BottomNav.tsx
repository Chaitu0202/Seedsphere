import React from 'react';
import { BookOpen, Compass, Home, User } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { ScreenId } from '../types/seedsphere';

const EXPLORE_FAMILY: ScreenId[] = [
  'explore',
  'regional-profile',
  'varieties',
  'seed-profile',
  'comparison',
  'climate',
  'soil',
  'recommendations',
  'simulation-3d',
  'satellite',
  'knowledge-graph',
  'directory',
  'personalized-region',
];

export const BottomNav: React.FC = () => {
  const { activeScreen, navigate, setMoreSubPage } = useAppState();

  const currentTab: 'home' | 'explore' | 'research' | 'more' =
    activeScreen === 'home'
      ? 'home'
      : activeScreen === 'research'
        ? 'research'
        : activeScreen === 'more'
          ? 'more'
          : EXPLORE_FAMILY.includes(activeScreen)
            ? 'explore'
            : 'explore';

  const items: Array<{
    id: 'home' | 'explore' | 'research' | 'more';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    target: ScreenId;
  }> = [
    { id: 'home', label: 'Home', icon: Home, target: 'home' },
    { id: 'explore', label: 'Explore', icon: Compass, target: 'explore' },
    { id: 'research', label: 'Research', icon: BookOpen, target: 'research' },
    { id: 'more', label: 'More', icon: User, target: 'more' },
  ];

  return (
    <nav
      aria-label="Primary bottom navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DCE6D8] shadow-[0_-4px_20px_rgba(21,42,33,0.06)]"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-4 h-16 px-2">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'more') setMoreSubPage(null);
                navigate(item.target);
              }}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                isActive ? 'text-[#173B2B] font-semibold' : 'text-[#66746B] hover:text-[#152A21]'
              }`}
            >
              <span
                className={`p-1 rounded-full transition-colors ${
                  isActive && item.id === 'explore'
                    ? 'bg-[#173B2B] text-white'
                    : isActive
                      ? 'text-[#173B2B]'
                      : ''
                }`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-[11px] leading-none tracking-tight whitespace-nowrap">
                {item.label}
              </span>
              {isActive && (
                <span className="absolute bottom-0 w-10 h-[3px] rounded-full bg-[#76B943]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
