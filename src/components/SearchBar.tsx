import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Clock, MapPin, Search, SlidersHorizontal, Sprout, Wheat, X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { REGIONS, SEED_VARIETIES } from '../data/seedSphereData';
import { CropCategory } from '../types/seedsphere';

const CROP_OPTIONS: CropCategory[] = [
  'Rice',
  'Millets',
  'Wheat',
  'Pulses',
  'Oilseeds',
  'Cereals',
  'Others',
];

function matchText(source: string, query: string): boolean {
  const s = source.toLowerCase();
  const q = query.toLowerCase().trim();
  if (!q) return false;
  if (s.includes(q)) return true;
  if (q.length >= 4) {
    for (let i = 0; i <= s.length - q.length; i++) {
      let diff = 0;
      for (let j = 0; j < q.length; j++) {
        if (s[i + j] !== q[j]) diff++;
        if (diff > 1) break;
      }
      if (diff <= 1) return true;
    }
  }
  return false;
}

interface SearchBarProps {
  compact?: boolean;
  placeholder?: string;
  enableShortcut?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  compact = false,
  placeholder = 'Search for a state, crop or seed variety...',
  enableShortcut = false,
}) => {
  const {
    searchQuery,
    setSearchQuery,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    setIsFilterOpen,
    activeFilterCount,
    setSelectedStateId,
    setSelectedDistrictId,
    openSeedProfile,
    setFilters,
    navigate,
  } = useAppState();

  const [focused, setFocused] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!enableShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        inputRef.current?.focus();
        setFocused(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableShortcut]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return { locations: [], crops: [], seeds: [] };

    const locations: Array<{ label: string; sub: string; stateId: string; districtId?: string }> = [];
    REGIONS.forEach((r) => {
      if (matchText(`${r.name} ${r.code} ${r.agroClimaticZone}`, q)) {
        locations.push({
          label: r.name,
          sub: `${r.agroClimaticZone} · ${r.avgRainfallMm} mm`,
          stateId: r.id,
        });
      }
      r.districts.forEach((d) => {
        if (matchText(`${d.name} ${r.name}`, q)) {
          locations.push({
            label: `${d.name}, ${r.code}`,
            sub: `${r.name} · ${d.soilType}`,
            stateId: r.id,
            districtId: d.id,
          });
        }
      });
    });

    const crops = CROP_OPTIONS.filter((c) => matchText(c, q));

    const seeds = SEED_VARIETIES.filter((s) =>
      matchText(`${s.name} ${s.localNames.join(' ')} ${s.cropCategory} ${s.origin}`, q)
    ).slice(0, 6);

    return { locations: locations.slice(0, 5), crops, seeds };
  }, [searchQuery]);

  const hasAnyResult =
    suggestions.locations.length > 0 || suggestions.crops.length > 0 || suggestions.seeds.length > 0;

  return (
    <div ref={wrapperRef} className="relative z-20 w-full">
      <div
        className={`flex items-center gap-2 bg-white border border-[#DCE6D8] rounded-full px-4 shadow-[0_2px_10px_rgba(21,42,33,0.04)] focus-within:border-[#173B2B] focus-within:ring-2 focus-within:ring-[#76B943]/25 transition-all ${
          compact ? 'h-10' : 'h-12'
        }`}
      >
        <Search className="w-4 h-4 text-[#66746B] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onFocus={() => setFocused(true)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setFocused(true);
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full bg-transparent text-sm text-[#152A21] placeholder:text-[#66746B] focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search query"
            className="p-1.5 rounded-full text-[#66746B] hover:bg-[#EAF2E5] hover:text-[#152A21] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setIsFilterOpen(true)}
          aria-label="Open advanced filters"
          className="relative p-2 rounded-full text-[#173B2B] hover:bg-[#EAF2E5] transition-colors cursor-pointer shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4" />
          {activeFilterCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#76B943] text-[#152A21] text-[10px] font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Real-time Search Dropdown */}
      {focused && (
        <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-white border border-[#DCE6D8] shadow-xl overflow-hidden max-h-[65vh] overflow-y-auto">
          {!searchQuery.trim() ? (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#66746B]">Recent Searches</span>
                {recentSearches.length > 0 && (
                  <button
                    type="button"
                    onClick={clearRecentSearches}
                    className="text-xs text-[#66746B] hover:text-[#152A21] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              {recentSearches.length === 0 ? (
                <p className="text-xs text-[#66746B]">
                  Try searching Andhra Pradesh, Pokkali, Korra, Millets, or Rajasthan.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setSearchQuery(term);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EAF2E5] hover:bg-[#DCE6D8] text-xs font-medium text-[#152A21] cursor-pointer"
                    >
                      <Clock className="w-3 h-3 text-[#66746B]" />
                      {term}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : !hasAnyResult ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-[#152A21]">
                No matches for "{searchQuery}"
              </p>
              <p className="text-xs text-[#66746B]">
                Try searching an Indian state (e.g. Telangana, Kerala), crop (Rice, Millets), or local seed name (Korra, Pokkali, Navara).
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-3 py-1.5 rounded-lg bg-[#EAF2E5] text-xs font-medium text-[#173B2B] cursor-pointer"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#DCE6D8]/70">
              {suggestions.locations.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[11px] font-semibold text-[#66746B]">
                    Locations
                  </div>
                  {suggestions.locations.map((loc) => (
                    <button
                      key={loc.label}
                      type="button"
                      onClick={() => {
                        addRecentSearch(loc.label);
                        setSelectedStateId(loc.stateId);
                        if (loc.districtId) setSelectedDistrictId(loc.districtId);
                        setSearchQuery('');
                        setFocused(false);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[#EAF2E5] text-left cursor-pointer"
                    >
                      <MapPin className="w-4 h-4 text-[#76B943] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#152A21] truncate">
                          {loc.label}
                        </div>
                        <div className="text-xs text-[#66746B] truncate">{loc.sub}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {suggestions.crops.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[11px] font-semibold text-[#66746B]">
                    Crop Categories
                  </div>
                  {suggestions.crops.map((crop) => (
                    <button
                      key={crop}
                      type="button"
                      onClick={() => {
                        addRecentSearch(crop);
                        setFilters((prev) => ({ ...prev, cropCategories: [crop] }));
                        setSearchQuery('');
                        setFocused(false);
                        navigate('varieties');
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[#EAF2E5] text-left cursor-pointer"
                    >
                      <Wheat className="w-4 h-4 text-[#173B2B] shrink-0" />
                      <div>
                        <div className="text-sm font-medium text-[#152A21]">{crop}</div>
                        <div className="text-xs text-[#66746B]">
                          View documented traditional {crop.toLowerCase()} varieties
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {suggestions.seeds.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[11px] font-semibold text-[#66746B]">
                    Traditional Seed Varieties
                  </div>
                  {suggestions.seeds.map((seed) => (
                    <button
                      key={seed.id}
                      type="button"
                      onClick={() => {
                        addRecentSearch(seed.name);
                        setSearchQuery('');
                        setFocused(false);
                        openSeedProfile(seed.id);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[#EAF2E5] text-left cursor-pointer"
                    >
                      <Sprout className="w-4 h-4 text-[#263C91] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#152A21] truncate">
                          {seed.name}
                        </div>
                        <div className="text-xs text-[#66746B] truncate">
                          {seed.cropCategory} · {seed.localNames.slice(0, 2).join(', ')} · {seed.origin}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
