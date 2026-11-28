import React from 'react';
import {
  BookOpen,
  Box,
  CloudSun,
  Compass,
  HelpCircle,
  Home,
  Info,
  Network,
  Satellite,
  Settings,
  ShoppingBag,
  Sprout,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { SeedSphereLogo } from './SeedSphereLogo';
import { ScreenId } from '../types/seedsphere';

export const SideDrawer: React.FC = () => {
  const { isDrawerOpen, setIsDrawerOpen, navigate, setMoreSubPage, activeScreen } = useAppState();

  if (!isDrawerOpen) return null;

  const go = (screen: ScreenId, subPage?: string) => {
    if (subPage) setMoreSubPage(subPage);
    else if (screen === 'more') setMoreSubPage(null);
    navigate(screen);
    setIsDrawerOpen(false);
  };

  const links: Array<{
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    screen: ScreenId;
    subPage?: string;
  }> = [
    { label: 'Home', icon: Home, screen: 'home' },
    { label: 'Explore', icon: Compass, screen: 'explore' },
    { label: 'Seed Intelligence', icon: Sprout, screen: 'recommendations' },
    { label: 'Climate Intelligence', icon: CloudSun, screen: 'climate' },
    { label: 'Satellite Intelligence', icon: Satellite, screen: 'satellite' },
    { label: 'MarketPlace', icon: ShoppingBag, screen: 'marketplace' },
    { label: '3D Digital Twin', icon: Box, screen: 'simulation-3d' },
    { label: 'Knowledge Graph', icon: Network, screen: 'knowledge-graph' },
    { label: 'Research', icon: BookOpen, screen: 'research' },
    { label: 'About SeedSphere', icon: Info, screen: 'more', subPage: 'about-seedsphere' },
    { label: 'Settings', icon: Settings, screen: 'more', subPage: 'settings' },
    { label: 'Help & Support', icon: HelpCircle, screen: 'more', subPage: 'help' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#152A21]/40 backdrop-blur-xs transition-opacity"
        onClick={() => setIsDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside
        aria-label="SeedSphere Navigation Drawer"
        className="relative z-10 w-80 max-w-[85vw] h-full bg-[#F8FAF4] border-l border-[#DCE6D8] shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-[#DCE6D8]">
          <SeedSphereLogo size={34} />
          <button
            type="button"
            onClick={() => setIsDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="w-10 h-10 rounded-xl hover:bg-[#EAF2E5] flex items-center justify-center text-[#152A21] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {links.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.screen && !item.subPage;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => go(item.screen, item.subPage)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors text-left cursor-pointer ${
                  active
                    ? 'bg-[#173B2B] text-white'
                    : 'text-[#152A21] hover:bg-[#EAF2E5]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#76B943]' : 'text-[#173B2B]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-[#DCE6D8] bg-[#EAF2E5]/60 text-xs text-[#66746B]">
          SeedSphere Agricultural Biodiversity Intelligence Platform · India
        </div>
      </aside>
    </div>
  );
};
