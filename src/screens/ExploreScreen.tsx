import React, { useMemo } from 'react';
import {
  ArrowRight,
  BarChart3,
  Box,
  Cloud,
  CloudSun,
  Layers,
  Leaf,
  MapPin,
  Sprout,
  Thermometer,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { ASSETS, REGIONS } from '../data/seedSphereData';
import { SearchBar } from '../components/SearchBar';
import { IndiaMap } from '../components/IndiaMap';
import { ScreenId } from '../types/seedsphere';

export const ExploreScreen: React.FC = () => {
  const {
    selectedRegion,
    selectedDistrictId,
    setSelectedStateId,
    openRegionProfile,
    navigate,
    filters,
    setFilters,
    resetFilters,
    activeFilterCount,
    filteredSeeds,
    requestUserLocation,
    unitsSystem,
  } = useAppState();

  const selectedDistrict = useMemo(() => {
    if (!selectedDistrictId) return null;
    return selectedRegion.districts.find((d) => d.id === selectedDistrictId) ?? null;
  }, [selectedRegion, selectedDistrictId]);

  const displayRainMm = selectedDistrict?.avgRainfallMm ?? selectedRegion.avgRainfallMm;
  const displayTempC = selectedDistrict?.avgTempC ?? selectedRegion.avgTempC;
  const displaySoil = selectedDistrict?.soilType ?? selectedRegion.majorSoilType;

  const formattedRain =
    unitsSystem === 'metric'
      ? `${displayRainMm} mm`
      : `${(displayRainMm / 25.4).toFixed(1)} in`;
  const formattedTemp =
    unitsSystem === 'metric'
      ? `${displayTempC}°C`
      : `${Math.round((displayTempC * 9) / 5 + 32)}°F`;

  const categories: Array<{
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    target: ScreenId;
  }> = [
    { title: 'Traditional Varieties', icon: Leaf, target: 'varieties' },
    { title: 'Climate Profile', icon: CloudSun, target: 'climate' },
    { title: 'Soil Information', icon: Sprout, target: 'soil' },
    { title: 'Seed Recommendations', icon: BarChart3, target: 'recommendations' },
    { title: '3D Simulation', icon: Box, target: 'simulation-3d' },
  ];

  const handleExploreMorePersonal = () => {
    requestUserLocation();
    navigate('personalized-region');
  };

  return (
    <div className="pb-24">
      {/* Top Hero Header with Subtle Botanical Leaves matching Explore Screenshot */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#EAF2E5]/55 to-[#F8FAF4]">
        <img
          src={ASSETS.exploreLeaves}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none select-none absolute right-0 bottom-0 w-48 sm:w-72 opacity-80 mix-blend-multiply object-cover"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-5 space-y-4">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF2E5] border border-[#DCE6D8] text-xs font-medium text-[#173B2B]">
              <span className="w-2 h-2 rounded-full bg-[#76B943]" />
              Explore
            </span>

            <h1 className="font-display text-[26px] sm:text-3xl lg:text-4xl font-bold leading-[1.15] tracking-tight text-[#152A21] text-balance">
              India’s Agricultural Biodiversity,{' '}
              <span className="text-[#488D2B]">At Your Fingertips</span>
            </h1>

            <p className="text-xs sm:text-sm text-[#66746B] max-w-lg leading-relaxed">
              Discover traditional seeds, climate insights and regional recommendations.
            </p>
          </div>

          <SearchBar />

          {/* Active Filters Strip */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-medium text-[#66746B]">
                Active ({filteredSeeds.length} varieties):
              </span>
              {filters.stateId && (
                <button
                  type="button"
                  onClick={() => setFilters((p) => ({ ...p, stateId: null, districtId: null }))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#DCE6D8] text-xs text-[#152A21] cursor-pointer"
                >
                  <span>
                    {REGIONS.find((r) => r.id === filters.stateId)?.name ?? filters.stateId}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filters.cropCategories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() =>
                    setFilters((p) => ({
                      ...p,
                      cropCategories: p.cropCategories.filter((x) => x !== c),
                    }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#DCE6D8] text-xs text-[#152A21] cursor-pointer"
                >
                  <span>{c}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
              {filters.soilTypes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() =>
                    setFilters((p) => ({
                      ...p,
                      soilTypes: p.soilTypes.filter((x) => x !== s),
                    }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#DCE6D8] text-xs text-[#152A21] cursor-pointer"
                >
                  <span>{s}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
              {filters.tolerances.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    setFilters((p) => ({
                      ...p,
                      tolerances: p.tolerances.filter((x) => x !== t),
                    }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#DCE6D8] text-xs text-[#152A21] cursor-pointer"
                >
                  <span>{t}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#263C91] hover:underline ml-1 cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Main Content: Map + Selected Regional Card */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
        {/* Quick State Strip for instant touch navigation */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {REGIONS.map((region) => {
            const active = region.id === selectedRegion.id;
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => setSelectedStateId(region.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#173B2B] text-white border-[#173B2B]'
                    : 'bg-white text-[#66746B] border-[#DCE6D8] hover:text-[#152A21] hover:bg-[#EAF2E5]'
                }`}
              >
                {region.name}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7">
            <IndiaMap variant="explore" heightClass="h-[340px] sm:h-[420px]" />
          </div>

          {/* Selected Regional Summary Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl bg-white border border-[#DCE6D8] p-4 shadow-[0_2px_14px_rgba(21,42,33,0.04)]">
              <div className="flex items-start gap-3.5">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border border-[#DCE6D8] bg-[#EAF2E5] shrink-0">
                  <img
                    src={selectedRegion.imageUrl}
                    alt={`${selectedRegion.name} agricultural landscape`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#76B943] shrink-0" />
                        <h2 className="font-display text-base sm:text-lg font-semibold text-[#152A21] truncate">
                          {selectedDistrict
                            ? `${selectedDistrict.name}, ${selectedRegion.code}`
                            : selectedRegion.name}
                        </h2>
                      </div>
                      <p className="text-xs text-[#66746B] line-clamp-1 mt-0.5">
                        Rich in traditional seed diversity
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openRegionProfile(selectedRegion.id, selectedDistrictId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#488D2B] hover:text-[#173B2B] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>View Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Three Regional Metric Boxes matching screenshot */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] px-2 py-2">
                      <div className="flex items-center gap-1 text-[#173B2B]">
                        <Cloud className="w-3.5 h-3.5 text-[#488D2B] shrink-0" />
                        <span className="font-mono-tabular text-xs font-semibold text-[#152A21] truncate">
                          {formattedRain}
                        </span>
                      </div>
                      <span className="block text-[10px] text-[#66746B] mt-0.5 truncate">
                        Avg. Rainfall
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] px-2 py-2">
                      <div className="flex items-center gap-1 text-[#173B2B]">
                        <Thermometer className="w-3.5 h-3.5 text-[#EB7D34] shrink-0" />
                        <span className="font-mono-tabular text-xs font-semibold text-[#152A21] truncate">
                          {formattedTemp}
                        </span>
                      </div>
                      <span className="block text-[10px] text-[#66746B] mt-0.5 truncate">
                        Avg. Temp
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] px-2 py-2">
                      <div className="flex items-center gap-1 text-[#173B2B]">
                        <Layers className="w-3.5 h-3.5 text-[#488D2B] shrink-0" />
                        <span className="text-xs font-semibold text-[#152A21] truncate">
                          {displaySoil.replace(' Soil', '')}
                        </span>
                      </div>
                      <span className="block text-[10px] text-[#66746B] mt-0.5 truncate">
                        Major Type
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-[#DCE6D8]/70 flex items-center justify-between text-xs text-[#66746B]">
                <span>{selectedRegion.agroClimaticZone}</span>
                <span className="font-mono-tabular text-[#173B2B] font-medium">
                  {filteredSeeds.filter((s) => s.states.includes(selectedRegion.id)).length} varieties
                </span>
              </div>
            </div>

            {/* Quick Satellite & Knowledge Graph Shortcuts */}
            <div className="hidden lg:grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => navigate('satellite')}
                className="rounded-2xl bg-white border border-[#DCE6D8] p-3.5 text-left hover:bg-[#EAF2E5]/60 transition-colors cursor-pointer"
              >
                <span className="text-xs font-semibold text-[#152A21] block">
                  Satellite Intelligence
                </span>
                <span className="text-[11px] text-[#66746B]">
                  Sentinel-2 & NASA MODIS NDVI
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate('knowledge-graph')}
                className="rounded-2xl bg-white border border-[#DCE6D8] p-3.5 text-left hover:bg-[#EAF2E5]/60 transition-colors cursor-pointer"
              >
                <span className="text-xs font-semibold text-[#152A21] block">
                  Knowledge Graph
                </span>
                <span className="text-[11px] text-[#66746B]">
                  Seed–Soil–Climate relations
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Explore by Category Section matching screenshot */}
        <div className="pt-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#152A21]">
              Explore by Category
            </h2>
            <button
              type="button"
              onClick={() => navigate('directory')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#488D2B] hover:text-[#173B2B] cursor-pointer"
            >
              <span>See All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-5 gap-2 sm:gap-3">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.title}
                  type="button"
                  onClick={() => navigate(cat.target)}
                  className="rounded-2xl bg-white border border-[#DCE6D8] p-2.5 sm:p-4 flex flex-col items-center justify-center text-center gap-2 hover:border-[#76B943] hover:bg-[#EAF2E5]/45 transition-colors shadow-[0_1px_6px_rgba(21,42,33,0.03)] cursor-pointer min-h-[86px]"
                >
                  <Icon className="w-6 h-6 text-[#488D2B] stroke-[1.7]" />
                  <span className="text-[10px] sm:text-xs font-medium text-[#152A21] leading-tight">
                    {cat.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Banner: Your Region. Our Intelligence. */}
        <div className="pt-2">
          <div className="relative rounded-3xl overflow-hidden border border-[#DCE6D8] h-40 sm:h-48">
            <img
              src={ASSETS.heroSprout}
              alt="Healthy green sprout growing in dark soil"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#152A21]/90 via-[#152A21]/70 to-transparent flex items-center px-6 sm:px-8">
              <div className="max-w-md space-y-2.5">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                  Your Region. <span className="text-[#8AD856]">Our Intelligence.</span>
                </h2>
                <p className="text-xs sm:text-sm text-white/85">
                  Smarter Farming. A Greener Tomorrow.
                </p>
                <button
                  type="button"
                  onClick={handleExploreMorePersonal}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#152A21] text-xs font-semibold hover:bg-[#EAF2E5] transition-colors cursor-pointer"
                >
                  <span>Explore More</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
