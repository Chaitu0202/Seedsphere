import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Box,
  CloudRain,
  Compass,
  Database,
  GitCompare,
  Layers,
  MapPin,
  RefreshCw,
  Sprout,
  Thermometer,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppState } from '../context/AppStateContext';
import { computeRecommendations, SEED_VARIETIES } from '../data/seedSphereData';

export const RegionalProfileScreen: React.FC = () => {
  const {
    selectedRegion,
    selectedDistrictId,
    setSelectedDistrictId,
    openSeedProfile,
    navigate,
    openSiaWithPrompt,
  } = useAppState();

  const [nasaData, setNasaData] = useState<{
    annualRainfallMm: number;
    annualMeanTempC: number;
    monthly: Array<{ month: string; rainfallMm: number; tempC: number; humidityPct: number }>;
    source: string;
  } | null>(null);
  const [nasaLoading, setNasaLoading] = useState(false);
  const [nasaError, setNasaError] = useState<string | null>(null);

  const [soilGrids, setSoilGrids] = useState<{
    ph: number | null;
    organicCarbonGKg: number | null;
    clayPct: number | null;
    sandPct: number | null;
    source: string;
  } | null>(null);
  const [soilLoading, setSoilLoading] = useState(false);
  const [soilError, setSoilError] = useState<string | null>(null);

  const activeDistrict = useMemo(() => {
    if (!selectedDistrictId) return null;
    return selectedRegion.districts.find((d) => d.id === selectedDistrictId) ?? null;
  }, [selectedRegion, selectedDistrictId]);

  const coords = activeDistrict?.coordinates ?? selectedRegion.center;

  const regionalSeeds = useMemo(() => {
    return SEED_VARIETIES.filter((s) => s.states.includes(selectedRegion.id));
  }, [selectedRegion.id]);

  const recommendations = useMemo(() => {
    return computeRecommendations({
      region: selectedRegion,
      rainfallMm: activeDistrict?.avgRainfallMm ?? selectedRegion.avgRainfallMm,
      tempC: activeDistrict?.avgTempC ?? selectedRegion.avgTempC,
      soilType: activeDistrict?.soilType ?? selectedRegion.majorSoilType,
    }).slice(0, 4);
  }, [selectedRegion, activeDistrict]);

  const fetchNasaClimate = async () => {
    setNasaLoading(true);
    setNasaError(null);
    try {
      const resp = await fetch(`/api/climate/nasa-power?lat=${coords[1]}&lng=${coords[0]}`);
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Failed to load NASA POWER data');
      setNasaData(json);
    } catch (e) {
      setNasaError(e instanceof Error ? e.message : 'Unable to reach NASA POWER API');
    } finally {
      setNasaLoading(false);
    }
  };

  const fetchSoilGrids = async () => {
    setSoilLoading(true);
    setSoilError(null);
    try {
      const resp = await fetch(`/api/soil/soilgrids?lat=${coords[1]}&lng=${coords[0]}`);
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Failed to load SoilGrids');
      setSoilGrids(json);
    } catch (e) {
      setSoilError(e instanceof Error ? e.message : 'Unable to reach ISRIC SoilGrids');
    } finally {
      setSoilLoading(false);
    }
  };

  const chartSeries = nasaData?.monthly ?? selectedRegion.monthlyClimate;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl bg-white border border-[#DCE6D8] overflow-hidden shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-4 h-44 lg:h-auto bg-[#EAF2E5]">
            <img
              src={selectedRegion.imageUrl}
              alt={selectedRegion.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-8 p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[#66746B]">
                <MapPin className="w-4 h-4 text-[#76B943]" />
                <span>{selectedRegion.agroClimaticZone}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {coords[1].toFixed(2)}°N, {coords[0].toFixed(2)}°E
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate('explore')}
                className="text-xs font-semibold text-[#263C91] hover:underline cursor-pointer"
              >
                Change Region on Map
              </button>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
              {activeDistrict
                ? `${activeDistrict.name} District, ${selectedRegion.name}`
                : selectedRegion.name}
            </h1>
            <p className="text-sm text-[#66746B] leading-relaxed">{selectedRegion.summary}</p>

            {/* District Selector Chips */}
            {selectedRegion.districts.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedDistrictId(null)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                    !selectedDistrictId
                      ? 'bg-[#173B2B] text-white border-[#173B2B]'
                      : 'bg-[#F8FAF4] text-[#152A21] border-[#DCE6D8]'
                  }`}
                >
                  State Overview
                </button>
                {selectedRegion.districts.map((dist) => (
                  <button
                    key={dist.id}
                    type="button"
                    onClick={() => setSelectedDistrictId(dist.id)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                      selectedDistrictId === dist.id
                        ? 'bg-[#263C91] text-white border-[#263C91]'
                        : 'bg-[#F8FAF4] text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
                    }`}
                  >
                    {dist.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 1: Regional Overview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#152A21]">
            01. Regional Overview
          </h2>
          <span className="text-xs text-[#66746B]">{selectedRegion.rainfallPeriod}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            {
              label: 'Avg. Annual Rainfall',
              value: `${activeDistrict?.avgRainfallMm ?? selectedRegion.avgRainfallMm} mm`,
              sub: selectedRegion.rainfallPeriod,
              icon: CloudRain,
            },
            {
              label: 'Mean Temperature',
              value: `${activeDistrict?.avgTempC ?? selectedRegion.avgTempC}°C`,
              sub: selectedRegion.tempPeriod,
              icon: Thermometer,
            },
            {
              label: 'Major Soil Type',
              value: activeDistrict?.soilType ?? selectedRegion.majorSoilType,
              sub: selectedRegion.soilOverview.source,
              icon: Layers,
            },
            {
              label: 'Documented Seeds',
              value: `${regionalSeeds.length} varieties`,
              sub: 'Traditional & registered',
              icon: Sprout,
            },
            {
              label: 'Drought Risk',
              value: selectedRegion.climateRisks.drought,
              sub: selectedRegion.climateRisks.periodBasis,
              icon: Compass,
            },
            {
              label: 'Flood Risk',
              value: selectedRegion.climateRisks.flood,
              sub: selectedRegion.climateRisks.periodBasis,
              icon: Database,
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="rounded-2xl bg-white border border-[#DCE6D8] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[#66746B]">
                  <span className="text-[11px] font-medium">{kpi.label}</span>
                  <Icon className="w-4 h-4 text-[#488D2B] shrink-0" />
                </div>
                <div className="font-mono-tabular text-base font-bold text-[#152A21]">
                  {kpi.value}
                </div>
                <div className="text-[10px] text-[#66746B] truncate">{kpi.sub}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2 & 3: Soil Intelligence + Climate Intelligence */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Soil Intelligence */}
        <section className="lg:col-span-5 rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#152A21]">
                02. Soil Intelligence
              </h2>
              <p className="text-xs text-[#66746B]">
                {selectedRegion.soilOverview.source} · {selectedRegion.soilOverview.collectionDate}
              </p>
            </div>
            <button
              type="button"
              onClick={fetchSoilGrids}
              disabled={soilLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF2E5] hover:bg-[#DCE6D8] text-xs font-semibold text-[#173B2B] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${soilLoading ? 'animate-spin' : ''}`} />
              <span>Query SoilGrids</span>
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-2 border-b border-[#DCE6D8]/70">
              <span className="text-[#66746B]">Classification</span>
              <span className="font-medium text-[#152A21] text-right max-w-[60%]">
                {selectedRegion.soilOverview.classification}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#DCE6D8]/70">
              <span className="text-[#66746B]">Texture</span>
              <span className="font-medium text-[#152A21] text-right">
                {activeDistrict?.soilMetrics.texture ?? selectedRegion.soilOverview.texture}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#DCE6D8]/70">
              <span className="text-[#66746B]">Soil pH</span>
              <span className="font-mono-tabular font-semibold text-[#152A21]">
                {soilGrids?.ph ?? activeDistrict?.soilMetrics.ph ?? selectedRegion.soilOverview.phRange}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#DCE6D8]/70">
              <span className="text-[#66746B]">Organic Carbon</span>
              <span className="font-mono-tabular font-semibold text-[#152A21]">
                {soilGrids?.organicCarbonGKg != null
                  ? `${soilGrids.organicCarbonGKg} g/kg`
                  : activeDistrict?.soilMetrics.organicCarbonPct != null
                    ? `${activeDistrict.soilMetrics.organicCarbonPct}%`
                    : selectedRegion.soilOverview.organicCarbon}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#66746B]">NPK Status</span>
              <span className="font-medium text-[#152A21] text-right max-w-[60%]">
                {activeDistrict?.soilMetrics.nitrogenKgHa
                  ? `N: ${activeDistrict.soilMetrics.nitrogenKgHa} · P: ${activeDistrict.soilMetrics.phosphorusKgHa} · K: ${activeDistrict.soilMetrics.potassiumKgHa} kg/ha`
                  : selectedRegion.soilOverview.npkSummary}
              </span>
            </div>
          </div>

          {soilGrids && (
            <div className="rounded-xl bg-[#EAF2E5] p-3 text-[11px] text-[#173B2B]">
              Live point query ({coords[1].toFixed(2)}°N, {coords[0].toFixed(2)}°E): Clay{' '}
              {soilGrids.clayPct ?? 'N/A'}% · Sand {soilGrids.sandPct ?? 'N/A'}% ({soilGrids.source})
            </div>
          )}
          {soilError && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900">
              Live SoilGrids point query unavailable ({soilError}); displaying documented ICAR/NBSS&LUP regional profile.
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate('soil')}
            className="w-full py-2.5 rounded-xl border border-[#DCE6D8] hover:bg-[#EAF2E5] text-xs font-semibold text-[#173B2B] cursor-pointer"
          >
            Open Full Soil Intelligence →
          </button>
        </section>

        {/* Climate Intelligence */}
        <section className="lg:col-span-7 rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#152A21]">
                03. Climate Intelligence
              </h2>
              <p className="text-xs text-[#66746B]">
                {nasaData
                  ? `${nasaData.source} · Annual ${nasaData.annualRainfallMm} mm · ${nasaData.annualMeanTempC}°C`
                  : `${selectedRegion.rainfallPeriod} · ${selectedRegion.climateRisks.periodBasis}`}
              </p>
            </div>
            <button
              type="button"
              onClick={fetchNasaClimate}
              disabled={nasaLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#263C91] text-white text-xs font-semibold hover:bg-[#1e3178] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${nasaLoading ? 'animate-spin' : ''}`} />
              <span>Fetch Live NASA POWER</span>
            </button>
          </div>

          {nasaError && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900">
              NASA POWER request failed ({nasaError}); displaying cached IMD/ERA5 baseline.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="h-52">
              <p className="text-xs font-medium text-[#66746B] mb-2">Monthly Rainfall (mm)</p>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE6D8" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#66746B' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#66746B' }} />
                  <Tooltip />
                  <Bar dataKey="rainfallMm" name="Rainfall (mm)" fill="#488D2B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="h-52">
              <p className="text-xs font-medium text-[#66746B] mb-2">Mean Temperature (°C)</p>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE6D8" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#66746B' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#66746B' }} domain={['auto', 'auto']} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="tempC"
                    name="Temp (°C)"
                    stroke="#EB7D34"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 text-xs">
            <span className="px-3 py-1 rounded-lg bg-[#F8FAF4] border border-[#DCE6D8]">
              Drought: <strong>{selectedRegion.climateRisks.drought}</strong>
            </span>
            <span className="px-3 py-1 rounded-lg bg-[#F8FAF4] border border-[#DCE6D8]">
              Flood: <strong>{selectedRegion.climateRisks.flood}</strong>
            </span>
            <span className="px-3 py-1 rounded-lg bg-[#F8FAF4] border border-[#DCE6D8]">
              Heat Stress: <strong>{selectedRegion.climateRisks.heatStress}</strong>
            </span>
            <span className="px-3 py-1 rounded-lg bg-[#F8FAF4] border border-[#DCE6D8]">
              Salinity: <strong>{selectedRegion.climateRisks.salinity}</strong>
            </span>
          </div>
        </section>
      </div>

      {/* Section 4: Documented Traditional Seed Varieties */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#152A21]">
            04. Documented Traditional Varieties in {selectedRegion.name}
          </h2>
          <button
            type="button"
            onClick={() => navigate('varieties')}
            className="text-xs font-semibold text-[#488D2B] hover:underline cursor-pointer"
          >
            View All Seeds →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {regionalSeeds.map((seed) => (
            <button
              key={seed.id}
              type="button"
              onClick={() => openSeedProfile(seed.id)}
              className="rounded-2xl bg-white border border-[#DCE6D8] p-4 text-left hover:border-[#76B943] transition-colors space-y-2 cursor-pointer"
            >
              <div className="text-xs text-[#66746B]">
                {seed.cropCategory} · {seed.growingSeason} · {seed.dataConfidence} Confidence
              </div>
              <h3 className="font-display text-base font-semibold text-[#152A21]">{seed.name}</h3>
              <p className="text-xs text-[#66746B]">Local: {seed.localNames.join(', ')}</p>
              <p className="text-xs text-[#152A21]/85 line-clamp-2">{seed.documentedProperties[0]}</p>
              <div className="pt-1 flex flex-wrap gap-2 text-[11px] text-[#173B2B]">
                <span>Drought: {seed.tolerance.drought}</span>
                <span>·</span>
                <span>Flood: {seed.tolerance.flood}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 5: Model-Ranked Recommended Seeds */}
      <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#152A21]">
              05. Model-Estimated Suitability Ranking
            </h2>
            <p className="text-xs text-[#66746B]">
              Estimated compatibility scores (not experimental yield measurements). Click any variety for full profile.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('recommendations')}
            className="px-4 py-2 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer"
          >
            Run Custom AI Matching
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recommendations.map((rec) => (
            <div
              key={rec.seed.id}
              className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] text-[#66746B]">{rec.seed.cropCategory}</span>
                  <h3 className="font-display text-sm font-semibold text-[#152A21]">
                    {rec.seed.name}
                  </h3>
                </div>
                <span className="font-mono-tabular text-sm font-bold text-[#173B2B] bg-[#EAF2E5] px-2.5 py-1 rounded-lg">
                  {rec.suitabilityScore}% fit
                </span>
              </div>
              <p className="text-xs text-[#66746B]">{rec.explanation}</p>
              <div className="flex items-center justify-between text-[11px] text-[#152A21]">
                <span>Soil: {rec.soilCompatibilityPct}% · Rain: {rec.rainfallCompatibilityPct}%</span>
                <button
                  type="button"
                  onClick={() => openSeedProfile(rec.seed.id)}
                  className="font-semibold text-[#488D2B] hover:underline cursor-pointer"
                >
                  Open Profile →
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 6: Explore Further Actions */}
      <section className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => navigate('varieties')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#DCE6D8] text-xs font-semibold text-[#152A21] hover:bg-[#EAF2E5] cursor-pointer"
        >
          <Sprout className="w-4 h-4 text-[#488D2B]" />
          <span>View All Seeds</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('climate')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#DCE6D8] text-xs font-semibold text-[#152A21] hover:bg-[#EAF2E5] cursor-pointer"
        >
          <CloudRain className="w-4 h-4 text-[#263C91]" />
          <span>Explore Climate</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('soil')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#DCE6D8] text-xs font-semibold text-[#152A21] hover:bg-[#EAF2E5] cursor-pointer"
        >
          <Layers className="w-4 h-4 text-[#488D2B]" />
          <span>Explore Soil</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('comparison')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#DCE6D8] text-xs font-semibold text-[#152A21] hover:bg-[#EAF2E5] cursor-pointer"
        >
          <GitCompare className="w-4 h-4 text-[#173B2B]" />
          <span>Run Seed Comparison</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('simulation-3d')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer"
        >
          <Box className="w-4 h-4 text-[#76B943]" />
          <span>Open 3D Simulation</span>
        </button>
        <button
          type="button"
          onClick={() =>
            openSiaWithPrompt(`Which traditional seed varieties are best suited for ${selectedRegion.name}?`)
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#263C91] text-white text-xs font-semibold hover:bg-[#1e3178] cursor-pointer"
        >
          <span>Ask Sia About {selectedRegion.name}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>
    </div>
  );
};
