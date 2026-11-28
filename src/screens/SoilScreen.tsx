import React, { useMemo, useState } from 'react';
import { Layers, RefreshCw } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { REGIONS, SEED_VARIETIES } from '../data/seedSphereData';
import { IndiaMap } from '../components/IndiaMap';
import { SoilType } from '../types/seedsphere';

const SOIL_CATEGORIES: SoilType[] = [
  'Alluvial Soil',
  'Black Soil',
  'Red Soil',
  'Laterite Soil',
  'Sandy Soil',
  'Clay Soil',
  'Loamy Soil',
];

export const SoilScreen: React.FC = () => {
  const {
    selectedRegion,
    setSelectedStateId,
    selectedDistrictId,
    setSelectedDistrictId,
    openSeedProfile,
  } = useAppState();

  const [selectedSoilType, setSelectedSoilType] = useState<SoilType>(selectedRegion.majorSoilType);
  const [selectedCropId, setSelectedCropId] = useState<string>(SEED_VARIETIES[0].id);

  const [soilGrids, setSoilGrids] = useState<{
    ph: number | null;
    organicCarbonGKg: number | null;
    nitrogenCGKg: number | null;
    clayPct: number | null;
    sandPct: number | null;
    source: string;
    retrievedAt: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeDistrict = useMemo(
    () => selectedRegion.districts.find((d) => d.id === selectedDistrictId) ?? null,
    [selectedRegion, selectedDistrictId]
  );

  const coords = activeDistrict?.coordinates ?? selectedRegion.center;

  const querySoilGrids = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/soil/soilgrids?lat=${coords[1]}&lng=${coords[0]}`);
      const json = await r.json();
      if (!r.ok) throw new Error(json.error || 'SoilGrids unavailable');
      setSoilGrids(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to reach ISRIC SoilGrids');
    } finally {
      setLoading(false);
    }
  };

  const compatibleSeeds = useMemo(() => {
    return SEED_VARIETIES.filter((s) => s.soilRequirements.includes(selectedSoilType));
  }, [selectedSoilType]);

  const analyzedSeed = useMemo(
    () => SEED_VARIETIES.find((s) => s.id === selectedCropId) ?? SEED_VARIETIES[0],
    [selectedCropId]
  );

  const activePh = soilGrids?.ph ?? activeDistrict?.soilMetrics.ph ?? null;
  const phSuitable =
    activePh !== null && analyzedSeed.phOptimal
      ? activePh >= analyzedSeed.phOptimal[0] && activePh <= analyzedSeed.phOptimal[1]
      : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
            Soil Intelligence & Horizon Explorer
          </h1>
          <p className="text-xs sm:text-sm text-[#66746B] mt-1">
            Inspect regional soil classifications, ISRIC SoilGrids point measurements, and crop-to-soil suitability.
          </p>
        </div>

        <button
          type="button"
          onClick={querySoilGrids}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Query SoilGrids ({coords[1].toFixed(2)}°N, {coords[0].toFixed(2)}°E)</span>
        </button>
      </div>

      {/* State & District Selectors */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-3">
          <div className="flex flex-wrap gap-2">
            {REGIONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedStateId(r.id);
                  setSelectedSoilType(r.majorSoilType);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                  r.id === selectedRegion.id
                    ? 'bg-[#173B2B] text-white border-[#173B2B]'
                    : 'bg-white text-[#152A21] border-[#DCE6D8]'
                }`}
              >
                {r.name}
              </button>
            ))}
          </div>
          <IndiaMap
            variant="explore"
            heightClass="h-[310px]"
            onSelectDistrict={(d) => setSelectedSoilType(d.soilType)}
          />
        </div>

        {/* Measurements Panel */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#152A21]">
                {activeDistrict ? `${activeDistrict.name} District Soil` : `${selectedRegion.name} Soil Profile`}
              </h2>
              <p className="text-xs text-[#66746B]">
                {soilGrids
                  ? `${soilGrids.source} · Retrieved ${new Date(soilGrids.retrievedAt).toLocaleDateString()}`
                  : `${activeDistrict?.soilMetrics.source ?? selectedRegion.soilOverview.source} · ${activeDistrict?.soilMetrics.datasetDate ?? selectedRegion.soilOverview.collectionDate}`}
              </p>
            </div>
            <Layers className="w-5 h-5 text-[#488D2B]" />
          </div>

          {error && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900">
              Live SoilGrids point query unavailable ({error}); showing documented ICAR/NBSS&LUP metrics.
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {[
              {
                label: 'Soil pH',
                val: soilGrids?.ph ?? activeDistrict?.soilMetrics.ph ?? selectedRegion.soilOverview.phRange,
              },
              {
                label: 'Organic Carbon',
                val:
                  soilGrids?.organicCarbonGKg != null
                    ? `${soilGrids.organicCarbonGKg} g/kg`
                    : activeDistrict?.soilMetrics.organicCarbonPct != null
                      ? `${activeDistrict.soilMetrics.organicCarbonPct}%`
                      : selectedRegion.soilOverview.organicCarbon,
              },
              {
                label: 'Nitrogen (N)',
                val:
                  activeDistrict?.soilMetrics.nitrogenKgHa != null
                    ? `${activeDistrict.soilMetrics.nitrogenKgHa} kg/ha`
                    : soilGrids?.nitrogenCGKg != null
                      ? `${soilGrids.nitrogenCGKg} cg/kg`
                      : 'Regional range only',
              },
              {
                label: 'Phosphorus (P)',
                val:
                  activeDistrict?.soilMetrics.phosphorusKgHa != null
                    ? `${activeDistrict.soilMetrics.phosphorusKgHa} kg/ha`
                    : 'Not directly measured',
              },
              {
                label: 'Potassium (K)',
                val:
                  activeDistrict?.soilMetrics.potassiumKgHa != null
                    ? `${activeDistrict.soilMetrics.potassiumKgHa} kg/ha`
                    : 'Not directly measured',
              },
              {
                label: 'Salinity (ECe)',
                val:
                  activeDistrict?.soilMetrics.salinityDsM != null
                    ? `${activeDistrict.soilMetrics.salinityDsM} dS/m`
                    : 'Unmeasured at state scale',
              },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-3">
                <span className="block text-[11px] text-[#66746B]">{m.label}</span>
                <span className="font-mono-tabular text-sm font-bold text-[#152A21] mt-0.5 block">
                  {m.val}
                </span>
              </div>
            ))}
          </div>

          <div className="text-xs text-[#66746B] pt-1">
            Texture:{' '}
            <strong className="text-[#152A21]">
              {activeDistrict?.soilMetrics.texture ?? selectedRegion.soilOverview.texture}
            </strong>
          </div>

          {/* Conceptual Soil Horizon Visualizer */}
          <div className="pt-2 border-t border-[#DCE6D8]/70 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#152A21]">
                Conceptual Root-Zone Horizon Profile
              </span>
              <span className="text-[10px] text-[#66746B]">
                Schematic visualization (not a borehole log)
              </span>
            </div>
            <div className="rounded-2xl overflow-hidden border border-[#DCE6D8] text-xs text-white">
              <div className="bg-[#4E7A38] px-3 py-2 flex justify-between">
                <span>Surface Litter & Crop Cover (0–5 cm)</span>
                <span className="font-mono-tabular">Organic interface</span>
              </div>
              <div className="bg-[#6B4E35] px-3 py-2.5 flex justify-between">
                <span>Topsoil / Ap Horizon (5–25 cm)</span>
                <span className="font-mono-tabular">Primary root & nutrient zone</span>
              </div>
              <div className="bg-[#8C5B3C] px-3 py-3 flex justify-between">
                <span>Subsoil / B Horizon (25–80 cm)</span>
                <span className="font-mono-tabular">Clay & moisture retention</span>
              </div>
              <div className="bg-[#5A473E] px-3 py-2.5 flex justify-between">
                <span>Parent Regolith / C Horizon (&gt;80 cm)</span>
                <span className="font-mono-tabular">Deep taproot percolation</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Soil Suitability Analysis & Matching */}
      <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#152A21]">
              Soil-to-Crop Compatibility Analyzer
            </h2>
            <p className="text-xs text-[#66746B]">
              Select a soil category and a traditional variety to inspect compatibility and limitations.
            </p>
          </div>
          <select
            value={selectedCropId}
            onChange={(e) => setSelectedCropId(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] text-xs font-medium text-[#152A21]"
          >
            {SEED_VARIETIES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.cropCategory})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {SOIL_CATEGORIES.map((st) => {
            const supportedInRegion =
              selectedRegion.majorSoilType === st || selectedRegion.secondarySoils.includes(st);
            return (
              <button
                key={st}
                type="button"
                onClick={() => setSelectedSoilType(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                  selectedSoilType === st
                    ? 'bg-[#173B2B] text-white border-[#173B2B]'
                    : supportedInRegion
                      ? 'bg-[#EAF2E5] text-[#173B2B] border-[#DCE6D8]'
                      : 'bg-white text-[#66746B] border-[#DCE6D8]'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-[#66746B] block">Soil Match for {analyzedSeed.name}</span>
            <strong className="text-sm text-[#152A21] block mt-1">
              {analyzedSeed.soilRequirements.includes(selectedSoilType)
                ? `Compatible (${selectedSoilType})`
                : `Sub-optimal (Prefers ${analyzedSeed.soilRequirements.join(', ')})`}
            </strong>
          </div>
          <div>
            <span className="text-[#66746B] block">pH Alignment</span>
            <strong className="text-sm text-[#152A21] block mt-1">
              {phSuitable === null
                ? 'District point pH missing for exact check'
                : phSuitable
                  ? `Optimal (${activePh} inside ${analyzedSeed.phOptimal?.join('–')})`
                  : `Limitation (${activePh} outside ${analyzedSeed.phOptimal?.join('–')})`}
            </strong>
          </div>
          <div>
            <span className="text-[#66746B] block">Evidence Reference</span>
            <span className="text-[#152A21] block mt-1">
              {analyzedSeed.researchReferences[0]?.source} ({analyzedSeed.researchReferences[0]?.year})
            </span>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[#152A21] mb-2">
            Traditional Varieties Documented on {selectedSoilType} ({compatibleSeeds.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {compatibleSeeds.map((seed) => (
              <button
                key={seed.id}
                type="button"
                onClick={() => openSeedProfile(seed.id)}
                className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-3.5 text-left hover:border-[#76B943] cursor-pointer"
              >
                <div className="text-[11px] text-[#66746B]">{seed.cropCategory}</div>
                <div className="font-display text-sm font-bold text-[#152A21]">{seed.name}</div>
                <div className="text-xs text-[#66746B] mt-1">
                  pH: {seed.phOptimal ? `${seed.phOptimal[0]}–${seed.phOptimal[1]}` : 'Unknown'}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
