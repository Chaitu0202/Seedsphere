import React, { useState, useMemo } from 'react';
import { ArrowRight, Check, GitCompare, Search, SlidersHorizontal, X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { REGIONS } from '../data/seedSphereData';
import { CropCategory } from '../types/seedsphere';

const CATEGORIES: Array<'All' | CropCategory> = [
  'All',
  'Rice',
  'Millets',
  'Wheat',
  'Pulses',
  'Oilseeds',
  'Others',
];

export const VarietiesScreen: React.FC = () => {
  const {
    filteredSeeds,
    searchQuery,
    setSearchQuery,
    openSeedProfile,
    compareSeedIds,
    toggleCompareSeed,
    navigate,
    setIsFilterOpen,
  } = useAppState();

  const [selectedCategory, setSelectedCategory] = useState<'All' | CropCategory>('All');

  const visibleSeeds = useMemo(() => {
    if (selectedCategory === 'All') return filteredSeeds;
    if (selectedCategory === 'Others') {
      return filteredSeeds.filter(
        (s) => !['Rice', 'Millets', 'Wheat', 'Pulses', 'Oilseeds'].includes(s.cropCategory)
      );
    }
    return filteredSeeds.filter((s) => s.cropCategory === selectedCategory);
  }, [filteredSeeds, selectedCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
            Traditional Seed Varieties
          </h1>
          <p className="text-xs sm:text-sm text-[#66746B] mt-1">
            Browse India’s documented landraces, registered farmer varieties, and stress tolerances.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('comparison')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer"
        >
          <GitCompare className="w-4 h-4 text-[#76B943]" />
          <span>Compare ({compareSeedIds.length}/4)</span>
        </button>
      </div>

      {/* Local Search + Filter Bar */}
      <div className="flex items-center gap-2">
        <div className="flex-1 flex items-center gap-2 bg-white border border-[#DCE6D8] rounded-full px-4 h-11">
          <Search className="w-4 h-4 text-[#66746B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by seed name, local name, state, or trait..."
            className="w-full bg-transparent text-sm text-[#152A21] placeholder:text-[#66746B] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="p-1 text-[#66746B] hover:text-[#152A21] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsFilterOpen(true)}
          className="h-11 px-4 rounded-full bg-white border border-[#DCE6D8] text-xs font-semibold text-[#152A21] hover:bg-[#EAF2E5] inline-flex items-center gap-2 cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filters</span>
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#173B2B] text-white border-[#173B2B]'
                  : 'bg-white text-[#66746B] border-[#DCE6D8] hover:text-[#152A21]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Results Grid */}
      {visibleSeeds.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#DCE6D8] p-10 text-center space-y-2">
          <p className="font-display text-base font-semibold text-[#152A21]">
            No traditional varieties match your current filters
          </p>
          <p className="text-xs text-[#66746B]">
            Adjust your search query or reset filters to browse all documented varieties.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleSeeds.map((seed) => {
            const isCompared = compareSeedIds.includes(seed.id);
            const stateNames = seed.states
              .map((id) => REGIONS.find((r) => r.id === id)?.name ?? id)
              .join(', ');

            return (
              <div
                key={seed.id}
                className="rounded-3xl bg-white border border-[#DCE6D8] overflow-hidden flex flex-col justify-between shadow-[0_2px_10px_rgba(21,42,33,0.03)]"
              >
                <div>
                  <div className="h-36 bg-[#EAF2E5] relative overflow-hidden">
                    <img
                      src={seed.imageUrl}
                      alt={seed.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="text-xs text-[#66746B]">
                      {seed.cropCategory} · {seed.growingSeason} · {seed.dataConfidence} Confidence
                    </div>
                    <h2 className="font-display text-base font-bold text-[#152A21]">{seed.name}</h2>
                    <p className="text-xs text-[#66746B]">
                      Local: {seed.localNames.slice(0, 3).join(', ')}
                    </p>
                    <p className="text-xs text-[#173B2B] font-medium">{stateNames}</p>
                    <p className="text-xs text-[#152A21]/85 line-clamp-2">
                      {seed.documentedProperties[0]}
                    </p>
                    <div className="pt-1 text-[11px] text-[#66746B] space-y-0.5">
                      <div>
                        Drought: <strong className="text-[#152A21]">{seed.tolerance.drought}</strong> · Flood:{' '}
                        <strong className="text-[#152A21]">{seed.tolerance.flood}</strong>
                      </div>
                      <div>
                        Salinity: <strong className="text-[#152A21]">{seed.tolerance.salinity}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-[#DCE6D8]/70 bg-[#F8FAF4] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCompareSeed(seed.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      isCompared
                        ? 'bg-[#263C91] text-white border-[#263C91]'
                        : 'bg-white text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
                    }`}
                  >
                    {isCompared && <Check className="w-3.5 h-3.5" />}
                    <span>{isCompared ? 'Selected' : 'Compare'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openSeedProfile(seed.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#173B2B] hover:text-[#488D2B] cursor-pointer"
                  >
                    <span>Seed Profile</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
