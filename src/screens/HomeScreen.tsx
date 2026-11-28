import React from 'react';
import {
  ArrowRight,
  Box,
  Globe,
  Leaf,
  MapPin,
  Play,
  Satellite,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { ASSETS } from '../data/seedSphereData';
import { IndiaMap } from '../components/IndiaMap';

export const HomeScreen: React.FC = () => {
  const {
    navigate,
    setIsDemoOpen,
    userLocation,
    requestUserLocation,
    selectedRegion,
  } = useAppState();

  return (
    <div className="pb-24">
      {/* Hero Section matching SeedSphere Landing Screen */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#EAF2E5]/65 via-[#F8FAF4] to-[#F8FAF4] border-b border-[#DCE6D8]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-8 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left Copy & CTAs */}
            <div className="lg:col-span-7 relative z-10 space-y-4">
              <h1 className="font-display text-[32px] sm:text-4xl lg:text-[46px] font-bold leading-[1.12] tracking-tight text-[#152A21] text-balance">
                Rediscover India’s Seeds.
                <span className="block text-[#488D2B] mt-1">
                  Reimagine Agriculture’s Future.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-[#152A21]/80 max-w-xl leading-relaxed">
                An intelligent platform for traditional seeds, climate insights and sustainable farming.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('explore')}
                  className="inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#173B2B] text-white text-sm font-semibold hover:bg-[#1f4f3a] transition-colors shadow-sm cursor-pointer"
                >
                  <span>Explore SeedSphere</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsDemoOpen(true)}
                  className="inline-flex items-center gap-2.5 text-sm font-medium text-[#152A21] hover:text-[#173B2B] cursor-pointer group"
                >
                  <span className="w-9 h-9 rounded-full bg-white border border-[#DCE6D8] shadow-xs flex items-center justify-center group-hover:bg-[#EAF2E5] transition-colors">
                    <Play className="w-3.5 h-3.5 fill-[#152A21] text-[#152A21] ml-0.5" />
                  </span>
                  <span>Watch Demo</span>
                </button>
              </div>
            </div>

            {/* Right Botanical Sprout Visual with Subtle Concentric Ring */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-3xl overflow-hidden border border-[#DCE6D8] bg-[#EAF2E5] aspect-[16/10] lg:aspect-[4/3] shadow-sm">
                <img
                  src={ASSETS.heroSprout}
                  alt="Young green sprout emerging from dark fertile agricultural soil"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 rounded-full border border-white/40"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Feature Strip */}
          <div className="mt-8 pt-6 border-t border-[#DCE6D8] grid grid-cols-4 divide-x divide-[#DCE6D8]">
            {[
              {
                label: 'AI Seed Insights',
                icon: Leaf,
                action: () => navigate('recommendations'),
              },
              {
                label: 'Satellite Data',
                icon: Satellite,
                action: () => navigate('satellite'),
              },
              {
                label: 'Climate Forecast',
                icon: Globe,
                action: () => navigate('climate'),
              },
              {
                label: '3D Agri Simulator',
                icon: Box,
                action: () => navigate('simulation-3d'),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="flex flex-col items-center justify-center gap-2 px-2 py-2 text-center hover:bg-[#EAF2E5]/60 rounded-xl transition-colors cursor-pointer"
                >
                  <Icon className="w-6 h-6 text-[#173B2B] stroke-[1.7]" />
                  <span className="text-[11px] sm:text-xs font-medium text-[#152A21] leading-tight">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Explore India's Agricultural Biodiversity Card */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-6">
        <div className="rounded-3xl bg-white border border-[#DCE6D8] p-4 sm:p-6 shadow-[0_2px_16px_rgba(21,42,33,0.04)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#EAF2E5] border border-[#DCE6D8] flex items-center justify-center text-[#173B2B] shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-base sm:text-lg font-semibold text-[#152A21] leading-snug">
                  Explore India’s Agricultural Biodiversity
                </h2>
                <p className="text-xs text-[#66746B]">
                  Featured region: {selectedRegion.name} · Tap any state to inspect varieties
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={requestUserLocation}
              className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] hover:bg-[#EAF2E5] transition-colors text-left cursor-pointer"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  userLocation.status === 'granted' ? 'bg-[#263C91]' : 'bg-[#76B943]'
                }`}
              />
              <div>
                <span className="block text-[10px] text-[#66746B] leading-none">
                  {userLocation.status === 'granted' ? 'Detected Location' : 'Your Location'}
                </span>
                <span className="block text-xs font-semibold text-[#152A21] mt-0.5 max-w-[140px] truncate">
                  {userLocation.status === 'granted' && userLocation.label
                    ? userLocation.label
                    : userLocation.status === 'requesting'
                      ? 'Detecting...'
                      : 'Detect Location'}
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-[#152A21]" />
            </button>
          </div>

          <IndiaMap variant="home" heightClass="h-[310px] sm:h-[380px]" />
        </div>
      </section>

      {/* Bottom Terraced Hills Promo Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-5">
        <button
          type="button"
          onClick={() => navigate('research')}
          className="relative w-full text-left rounded-3xl overflow-hidden border border-[#DCE6D8] h-36 sm:h-44 group cursor-pointer"
        >
          <img
            src={ASSETS.terracedHills}
            alt="Terraced agricultural hills across India"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#152A21]/85 via-[#152A21]/55 to-transparent flex items-center justify-between px-6 sm:px-8">
            <div>
              <p className="font-display text-lg sm:text-2xl font-semibold text-white leading-snug">
                Knowledge Today.
                <span className="block">
                  Food Security <span className="italic text-[#A4E063]">Tomorrow.</span>
                </span>
              </p>
              <p className="text-xs text-white/80 mt-1">
                Explore peer-reviewed publications, Earth observation docs & seed registries
              </p>
            </div>
            <span className="w-11 h-11 rounded-full border border-white/70 bg-white/10 flex items-center justify-center text-white group-hover:bg-white group-hover:text-[#152A21] transition-colors shrink-0">
              <ArrowRight className="w-5 h-5" />
            </span>
          </div>
        </button>
      </section>
    </div>
  );
};
