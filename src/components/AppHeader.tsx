import React from 'react';
import { ChevronLeft, Menu } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { SeedSphereLogo } from './SeedSphereLogo';

export const AppHeader: React.FC<{ title?: string }> = () => {
  const { activeScreen, goBack, navigate, setIsDrawerOpen } = useAppState();
  const isHome = activeScreen === 'home';

  return (
    <header className="lg:hidden sticky top-0 z-30 bg-[#F8FAF4]/90 backdrop-blur-md border-b border-[#DCE6D8]/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left zone: on Home show Logo; on Explore/Inner screens show Back button */}
        {isHome ? (
          <SeedSphereLogo size={40} onClick={() => navigate('home', { resetHistory: true })} />
        ) : (
          <button
            type="button"
            onClick={goBack}
            aria-label="Go back to previous screen"
            className="w-11 h-11 rounded-full bg-white border border-[#DCE6D8] shadow-xs flex items-center justify-center text-[#152A21] hover:bg-[#EAF2E5] transition-colors shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* Center zone: On inner screens, centered SeedSphere logo; on desktop Home, clean text nav links */}
        {isHome ? (
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#66746B]">
            <button
              type="button"
              onClick={() => navigate('explore')}
              className="hover:text-[#152A21] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => navigate('recommendations')}
              className="hover:text-[#152A21] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Seed AI
            </button>
            <button
              type="button"
              onClick={() => navigate('simulation-3d')}
              className="hover:text-[#152A21] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              3D Digital Twin
            </button>
            <button
              type="button"
              onClick={() => navigate('research')}
              className="hover:text-[#152A21] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Research
            </button>
          </nav>
        ) : (
          <div className="flex items-center justify-center">
            <SeedSphereLogo size={36} onClick={() => navigate('home', { resetHistory: true })} />
          </div>
        )}

        {/* Right zone: Hamburger menu button matching screenshot */}
        <div className="flex items-center gap-3 shrink-0">
          {!isHome && (
            <button
              type="button"
              onClick={() => navigate('explore')}
              className="hidden lg:inline-flex px-3.5 py-1.5 text-xs font-medium text-[#173B2B] bg-[#EAF2E5] hover:bg-[#DCE6D8] rounded-full transition-colors whitespace-nowrap"
            >
              Explore Map
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-label="Open SeedSphere navigation menu"
            className="w-11 h-11 rounded-xl bg-[#EAF2E5] border border-[#DCE6D8] flex items-center justify-center text-[#152A21] hover:bg-[#DCE6D8] transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
