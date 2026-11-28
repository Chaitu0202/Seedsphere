import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { DEFAULT_FILTERS, useAppState } from '../context/AppStateContext';
import { REGIONS } from '../data/seedSphereData';
import { CropCategory, EvidenceConfidence, FilterState, SoilType } from '../types/seedsphere';

const CROP_CATEGORIES: CropCategory[] = [
  'Rice',
  'Millets',
  'Pulses',
  'Oilseeds',
  'Wheat',
  'Cereals',
  'Vegetables',
  'Others',
];

const SOIL_TYPES: SoilType[] = [
  'Alluvial Soil',
  'Black Soil',
  'Red Soil',
  'Laterite Soil',
  'Sandy Soil',
  'Clay Soil',
  'Loamy Soil',
];

const TOLERANCES: Array<{
  id: FilterState['tolerances'][number];
  label: string;
}> = [
  { id: 'drought', label: 'Drought tolerant' },
  { id: 'flood', label: 'Flood tolerant' },
  { id: 'salinity', label: 'Salinity tolerant' },
  { id: 'heat', label: 'Heat tolerant' },
  { id: 'lowRainfall', label: 'Low rainfall (<600 mm)' },
  { id: 'multiStress', label: 'Multiple stress tolerance' },
];

const REGISTRATIONS = [
  'PPV&FRA Registered Farmer Variety',
  'ICAR-NBPGR Accessioned Landrace',
  'Research Documented Traditional Variety',
];

const CONFIDENCE_LEVELS: EvidenceConfidence[] = ['High', 'Moderate', 'Preliminary'];

export const FilterSheet: React.FC = () => {
  const { isFilterOpen, setIsFilterOpen, filters, setFilters, setSelectedStateId } = useAppState();
  const [draft, setDraft] = useState<FilterState>(filters);

  useEffect(() => {
    if (isFilterOpen) setDraft(filters);
  }, [isFilterOpen, filters]);

  if (!isFilterOpen) return null;

  const selectedState = REGIONS.find((r) => r.id === draft.stateId);
  const agroZones = Array.from(new Set(REGIONS.map((r) => r.agroClimaticZone)));

  const toggleItem = <T,>(arr: T[], item: T): T[] =>
    arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];

  const handleApply = () => {
    setFilters(draft);
    if (draft.stateId) setSelectedStateId(draft.stateId);
    setIsFilterOpen(false);
  };

  const handleReset = () => {
    setDraft(DEFAULT_FILTERS);
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end">
      <div
        className="fixed inset-0 bg-[#152A21]/45 backdrop-blur-xs"
        onClick={() => setIsFilterOpen(false)}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-label="Advanced SeedSphere Filters"
        className="relative z-10 w-full md:w-[440px] max-h-[88vh] md:max-h-full bg-[#F8FAF4] rounded-t-3xl md:rounded-none md:rounded-l-3xl border-t md:border-l border-[#DCE6D8] shadow-2xl flex flex-col"
      >
        <div className="md:hidden w-10 h-1.5 bg-[#DCE6D8] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCE6D8]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#152A21]">
              Advanced Filters
            </h2>
            <p className="text-xs text-[#66746B]">
              Filter map distribution, varieties, and regional intelligence
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsFilterOpen(false)}
            aria-label="Close filters"
            className="w-10 h-10 rounded-xl hover:bg-[#EAF2E5] flex items-center justify-center text-[#152A21] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Geographic filters */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#152A21]">Geographic Scope</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#66746B] mb-1">State</label>
                <select
                  value={draft.stateId ?? ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      stateId: e.target.value || null,
                      districtId: null,
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-white border border-[#DCE6D8] text-sm text-[#152A21]"
                >
                  <option value="">All India States</option>
                  {REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#66746B] mb-1">District</label>
                <select
                  value={draft.districtId ?? ''}
                  disabled={!selectedState}
                  onChange={(e) => setDraft((p) => ({ ...p, districtId: e.target.value || null }))}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-[#DCE6D8] text-sm text-[#152A21] disabled:opacity-50"
                >
                  <option value="">All Districts</option>
                  {selectedState?.districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#66746B] mb-1">Agro-Climatic Zone</label>
              <select
                value={draft.agroZone ?? ''}
                onChange={(e) => setDraft((p) => ({ ...p, agroZone: e.target.value || null }))}
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#DCE6D8] text-sm text-[#152A21]"
              >
                <option value="">All Agro-Climatic Zones</option>
                {agroZones.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Crop filters */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#152A21]">Crop Categories</h3>
            <div className="flex flex-wrap gap-2">
              {CROP_CATEGORIES.map((cat) => {
                const active = draft.cropCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        cropCategories: toggleItem(p.cropCategories, cat),
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#173B2B] text-white border-[#173B2B]'
                        : 'bg-white text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Climate resilience filters */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#152A21]">Climate Resilience</h3>
            <div className="flex flex-wrap gap-2">
              {TOLERANCES.map((tol) => {
                const active = draft.tolerances.includes(tol.id);
                return (
                  <button
                    key={tol.id}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        tolerances: toggleItem(p.tolerances, tol.id),
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#173B2B] text-white border-[#173B2B]'
                        : 'bg-white text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
                    }`}
                  >
                    {tol.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Soil filters */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#152A21]">Soil Compatibility</h3>
            <div className="flex flex-wrap gap-2">
              {SOIL_TYPES.map((soil) => {
                const active = draft.soilTypes.includes(soil);
                return (
                  <button
                    key={soil}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        soilTypes: toggleItem(p.soilTypes, soil),
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#173B2B] text-white border-[#173B2B]'
                        : 'bg-white text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
                    }`}
                  >
                    {soil}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Documentation & Confidence */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#152A21]">
              Documentation & Data Confidence
            </h3>
            <div className="flex flex-wrap gap-2">
              {REGISTRATIONS.map((reg) => {
                const active = draft.registrationTypes.includes(reg);
                return (
                  <button
                    key={reg}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        registrationTypes: toggleItem(p.registrationTypes, reg),
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#173B2B] text-white border-[#173B2B]'
                        : 'bg-white text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
                    }`}
                  >
                    {reg}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {CONFIDENCE_LEVELS.map((conf) => {
                const active = draft.confidenceLevels.includes(conf);
                return (
                  <button
                    key={conf}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        confidenceLevels: toggleItem(p.confidenceLevels, conf),
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#263C91] text-white border-[#263C91]'
                        : 'bg-white text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
                    }`}
                  >
                    {conf} Confidence
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="p-4 border-t border-[#DCE6D8] bg-white flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl border border-[#DCE6D8] text-xs font-medium text-[#66746B] hover:text-[#152A21] hover:bg-[#EAF2E5] cursor-pointer"
          >
            Reset All
          </button>
          <button
            type="button"
            onClick={() => setIsFilterOpen(false)}
            className="px-4 py-2.5 rounded-xl border border-[#DCE6D8] text-xs font-medium text-[#152A21] hover:bg-[#EAF2E5] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
};
