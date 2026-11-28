import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Box,
  CloudSun,
  Compass,
  Home,
  Lightbulb,
  MapPin,
  MoreHorizontal,
  Network,
  Satellite,
  ShoppingBag,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { SeedSphereLogo } from './SeedSphereLogo';
import { ASSETS } from '../data/seedSphereData';
import { ScreenId } from '../types/seedsphere';

export const DesktopSidebar: React.FC = () => {
  const {
    activeScreen,
    navigate,
    setMoreSubPage,
    selectedRegion,
    userLocation,
  } = useAppState();

  const navItems: Array<{
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    target: ScreenId;
    badge?: string;
  }> = [
    { label: 'Dashboard', icon: Home, target: 'home' },
    { label: 'Explore', icon: Compass, target: 'explore' },
    { label: 'Seed Intelligence', icon: Lightbulb, target: 'recommendations' },
    { label: 'Climate Intelligence', icon: CloudSun, target: 'climate' },
    { label: 'Satellite Insights', icon: Satellite, target: 'satellite' },
    { label: 'MarketPlace', icon: ShoppingBag, target: 'marketplace', badge: 'New' },
    { label: 'Research', icon: BookOpen, target: 'research' },
    { label: '3D Simulation', icon: Box, target: 'simulation-3d' },
    { label: 'Knowledge Graph', icon: Network, target: 'knowledge-graph' },
    { label: 'More', icon: MoreHorizontal, target: 'more' },
  ];

  const isNavActive = (target: ScreenId) => {
    if (target === 'explore') {
      return [
        'explore',
        'regional-profile',
        'varieties',
        'seed-profile',
        'comparison',
        'soil',
        'directory',
        'personalized-region',
      ].includes(activeScreen);
    }
    return activeScreen === target;
  };

  return (
    <aside
      aria-label="SeedSphere Desktop Navigation"
      className="hidden lg:flex w-60 xl:w-64 shrink-0 flex-col bg-white border-r border-[#DCE6D8] h-screen sticky top-0 z-30"
    >
      {/* Top Brand Logo */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-center border-b border-[#DCE6D8]/60">
        <SeedSphereLogo
          size={42}
          onClick={() => navigate('home', { resetHistory: true })}
        />
      </div>

      {/* Primary Sidebar Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.target);
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                if (item.target === 'more') setMoreSubPage(null);
                navigate(item.target);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] transition-colors text-left cursor-pointer ${
                active
                  ? 'bg-[#EAF2E5] text-[#173B2B] font-semibold'
                  : 'text-[#66746B] hover:bg-[#F8FAF4] hover:text-[#152A21] font-medium'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#488D2B]' : 'text-[#66746B]'
                  }`}
                />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {item.badge && (
                <span className="px-2 py-0.5 rounded-full bg-[#488D2B] text-white text-[10px] font-semibold shrink-0">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Region Card + Atmospheric Valley Footer */}
      <div className="p-3 space-y-2.5 border-t border-[#DCE6D8]/70 bg-[#F8FAF4]/60">
        <div className="rounded-2xl bg-[#EAF2E5]/85 border border-[#DCE6D8] p-3 space-y-1.5">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#173B2B] mt-0.5 shrink-0" />
            <div className="min-w-0">
              <span className="block text-[10px] text-[#66746B]">Your Region</span>
              <span className="block text-xs font-semibold text-[#152A21] truncate">
                {userLocation.status === 'granted' && userLocation.label
                  ? userLocation.label
                  : selectedRegion.name}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('personalized-region')}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#488D2B] hover:text-[#173B2B] cursor-pointer pl-6"
          >
            <span>Change Location</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="relative rounded-2xl overflow-hidden border border-[#DCE6D8] h-28">
          <img
            src={ASSETS.terracedHills}
            alt="Terraced green valleys across India"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#152A21]/90 via-[#152A21]/35 to-transparent flex items-end p-3">
            <p className="text-[11px] font-medium text-white leading-snug">
              Rooted in Tradition.
              <span className="block text-[#A4E063]">Powered by Intelligence.</span>
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};
