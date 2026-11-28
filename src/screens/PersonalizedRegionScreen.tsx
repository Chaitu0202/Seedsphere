import React, { useMemo } from 'react';
import {
  ArrowRight,
  CloudRain,
  Crosshair,
  Layers,
  MapPin,
  Sprout,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { computeRecommendations, REGIONS, SEED_VARIETIES } from '../data/seedSphereData';
import { IndiaMap } from '../components/IndiaMap';

export const PersonalizedRegionScreen: React.FC = () => {
  const {
    userLocation,
    requestUserLocation,
    selectedRegion,
    setSelectedStateId,
    openRegionProfile,
    openSeedProfile,
    navigate,
  } = useAppState();

  const regionalSeeds = useMemo(
    () => SEED_VARIETIES.filter((s) => s.states.includes(selectedRegion.id)),
    [selectedRegion.id]
  );

  const topMatches = useMemo(
    () => computeRecommendations({ region: selectedRegion }).slice(0, 3),
    [selectedRegion]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-6">
      <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-[#488D2B]">
              Personalized Regional Intelligence
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21] mt-1">
              {userLocation.status === 'granted' && userLocation.label
                ? userLocation.label
                : `${selectedRegion.name} Regional Hub`}
            </h1>
            <p className="text-xs sm:text-sm text-[#66746B] mt-1">
              {userLocation.status === 'granted'
                ? 'Location detected via browser geolocation. Regional climate, soil, and documented varieties loaded below.'
                : 'Enable geolocation or select any Indian state manually to personalize your agricultural intelligence feed.'}
            </p>
          </div>

          <button
            type="button"
            onClick={requestUserLocation}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer"
          >
            <Crosshair className="w-4 h-4 text-[#76B943]" />
            <span>
              {userLocation.status === 'requesting' ? 'Detecting...' : 'Detect My Location'}
            </span>
          </button>
        </div>

        {(userLocation.status === 'denied' ||
          userLocation.status === 'error' ||
          userLocation.status === 'unavailable') && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
            {userLocation.errorMessage} Select your state manually below:
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {REGIONS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedStateId(r.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                r.id === selectedRegion.id
                  ? 'bg-[#263C91] text-white border-[#263C91]'
                  : 'bg-[#F8FAF4] text-[#152A21] border-[#DCE6D8]'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>
      </section>

      {/* Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6">
          <IndiaMap variant="explore" heightClass="h-[320px]" />
        </div>
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-white border border-[#DCE6D8] p-4">
              <CloudRain className="w-4 h-4 text-[#263C91] mb-1" />
              <div className="font-mono-tabular text-lg font-bold text-[#152A21]">
                {selectedRegion.avgRainfallMm} mm
              </div>
              <div className="text-xs text-[#66746B]">Annual Rainfall Baseline</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE6D8] p-4">
              <Layers className="w-4 h-4 text-[#488D2B] mb-1" />
              <div className="text-base font-bold text-[#152A21]">
                {selectedRegion.majorSoilType}
              </div>
              <div className="text-xs text-[#66746B]">Primary Soil Profile</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DCE6D8] p-4">
              <Sprout className="w-4 h-4 text-[#173B2B] mb-1" />
              <div className="font-mono-tabular text-lg font-bold text-[#152A21]">
                {regionalSeeds.length}
              </div>
              <div className="text-xs text-[#66746B]">Documented Varieties</div>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-[#DCE6D8] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#152A21]">
                Top Recommended Seeds for {selectedRegion.name}
              </h2>
              <button
                type="button"
                onClick={() => openRegionProfile(selectedRegion.id)}
                className="text-xs font-semibold text-[#488D2B] hover:underline cursor-pointer"
              >
                Full State Profile →
              </button>
            </div>
            <div className="space-y-2">
              {topMatches.map((m) => (
                <button
                  key={m.seed.id}
                  type="button"
                  onClick={() => openSeedProfile(m.seed.id)}
                  className="w-full rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-3 flex items-center justify-between gap-3 text-left hover:border-[#76B943] cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#152A21]">{m.seed.name}</div>
                    <div className="text-xs text-[#66746B]">{m.explanation}</div>
                  </div>
                  <span className="font-mono-tabular text-xs font-bold text-[#173B2B] shrink-0">
                    {m.suitabilityScore}%
                  </span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate('climate')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EAF2E5] text-xs font-semibold text-[#173B2B] cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Climate Profile</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('soil')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EAF2E5] text-xs font-semibold text-[#173B2B] cursor-pointer"
              >
                <span>Soil Profile</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
