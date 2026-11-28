import React, { useMemo, useState } from 'react';
import { CloudRain, RefreshCw, Sliders, Thermometer } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppState } from '../context/AppStateContext';
import { computeRecommendations, REGIONS } from '../data/seedSphereData';

export const ClimateScreen: React.FC = () => {
  const { selectedRegion, setSelectedStateId, selectedDistrictId, setSelectedDistrictId, openSeedProfile } =
    useAppState();

  const [seasonRange, setSeasonRange] = useState<'all' | 'kharif' | 'rabi'>('all');
  const [scenarioPreset, setScenarioPreset] = useState<
    'baseline' | 'reduced_rain' | 'warm' | 'wet' | 'custom'
  >('baseline');
  const [rainDeltaPct, setRainDeltaPct] = useState<number>(0);
  const [tempDeltaC, setTempDeltaC] = useState<number>(0);

  const [nasaLive, setNasaLive] = useState<{
    monthly: Array<{ month: string; rainfallMm: number; tempC: number; humidityPct: number }>;
    annualRainfallMm: number;
    annualMeanTempC: number;
    source: string;
  } | null>(null);
  const [loadingNasa, setLoadingNasa] = useState(false);
  const [nasaErr, setNasaErr] = useState<string | null>(null);

  const activeDistrict = useMemo(
    () => selectedRegion.districts.find((d) => d.id === selectedDistrictId) ?? null,
    [selectedRegion, selectedDistrictId]
  );

  const coords = activeDistrict?.coordinates ?? selectedRegion.center;

  const applyPreset = (p: typeof scenarioPreset) => {
    setScenarioPreset(p);
    if (p === 'baseline') {
      setRainDeltaPct(0);
      setTempDeltaC(0);
    } else if (p === 'reduced_rain') {
      setRainDeltaPct(-30);
      setTempDeltaC(1.2);
    } else if (p === 'warm') {
      setRainDeltaPct(-10);
      setTempDeltaC(2.5);
    } else if (p === 'wet') {
      setRainDeltaPct(25);
      setTempDeltaC(0.5);
    }
  };

  const fetchNasaPower = async () => {
    setLoadingNasa(true);
    setNasaErr(null);
    try {
      const r = await fetch(`/api/climate/nasa-power?lat=${coords[1]}&lng=${coords[0]}`);
      const json = await r.json();
      if (!r.ok) throw new Error(json.error || 'NASA POWER unavailable');
      setNasaLive(json);
    } catch (e) {
      setNasaErr(e instanceof Error ? e.message : 'Unable to reach NASA POWER');
    } finally {
      setLoadingNasa(false);
    }
  };

  const baseMonthly = nasaLive?.monthly ?? selectedRegion.monthlyClimate;

  const filteredMonthly = useMemo(() => {
    const slice =
      seasonRange === 'kharif'
        ? baseMonthly.slice(5, 10)
        : seasonRange === 'rabi'
          ? [...baseMonthly.slice(9, 12), ...baseMonthly.slice(0, 3)]
          : baseMonthly;

    return slice.map((m) => {
      const simulatedRain = Math.max(0, Math.round(m.rainfallMm * (1 + rainDeltaPct / 100)));
      const simulatedTemp = Number((m.tempC + tempDeltaC).toFixed(1));
      const historicalBaseline = 'historicalAvgMm' in m ? (m as any).historicalAvgMm : m.rainfallMm;
      const anomalyMm = simulatedRain - historicalBaseline;
      return {
        ...m,
        historicalBaseline,
        simulatedRain,
        simulatedTemp,
        anomalyMm,
      };
    });
  }, [baseMonthly, seasonRange, rainDeltaPct, tempDeltaC]);

  const baseAnnualRain = nasaLive?.annualRainfallMm ?? activeDistrict?.avgRainfallMm ?? selectedRegion.avgRainfallMm;
  const baseTemp = nasaLive?.annualMeanTempC ?? activeDistrict?.avgTempC ?? selectedRegion.avgTempC;

  const simulatedAnnualRain = Math.max(100, Math.round(baseAnnualRain * (1 + rainDeltaPct / 100)));
  const simulatedMeanTemp = Number((baseTemp + tempDeltaC).toFixed(1));

  const matchedSeeds = useMemo(() => {
    return computeRecommendations({
      region: selectedRegion,
      rainfallMm: simulatedAnnualRain,
      tempC: simulatedMeanTemp,
      soilType: activeDistrict?.soilType ?? selectedRegion.majorSoilType,
    }).slice(0, 4);
  }, [selectedRegion, simulatedAnnualRain, simulatedMeanTemp, activeDistrict]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
            Climate Intelligence Profile
          </h1>
          <p className="text-xs sm:text-sm text-[#66746B] mt-1">
            Historical baselines, NASA POWER climatology, risk indicators, and interactive climate-change scenarios.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchNasaPower}
          disabled={loadingNasa}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#263C91] text-white text-xs font-semibold hover:bg-[#1e3178] cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingNasa ? 'animate-spin' : ''}`} />
          <span>Sync NASA POWER ({coords[1].toFixed(1)}°N, {coords[0].toFixed(1)}°E)</span>
        </button>
      </div>

      {/* Region, District & Period Selector */}
      <section className="rounded-3xl bg-white border border-[#DCE6D8] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#66746B] mb-1">State / Region</label>
          <select
            value={selectedRegion.id}
            onChange={(e) => setSelectedStateId(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] text-sm text-[#152A21]"
          >
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.agroClimaticZone})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#66746B] mb-1">District Focus</label>
          <select
            value={selectedDistrictId ?? ''}
            onChange={(e) => setSelectedDistrictId(e.target.value || null)}
            className="w-full h-10 px-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] text-sm text-[#152A21]"
          >
            <option value="">All State Average</option>
            {selectedRegion.districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.avgRainfallMm} mm)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#66746B] mb-1">Seasonal Window</label>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8]">
            {[
              { id: 'all', label: 'Annual' },
              { id: 'kharif', label: 'Kharif' },
              { id: 'rabi', label: 'Rabi' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSeasonRange(s.id as typeof seasonRange)}
                className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  seasonRange === s.id
                    ? 'bg-[#173B2B] text-white'
                    : 'text-[#66746B] hover:text-[#152A21]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {nasaErr && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
          NASA POWER error: {nasaErr}. Displaying documented IMD regional climatology.
        </div>
      )}

      {/* Risk Indicators (Historical vs Simulated) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'Drought Risk',
            status:
              rainDeltaPct <= -20
                ? 'Elevated (Simulated)'
                : `${selectedRegion.climateRisks.drought} (Historical)`,
          },
          {
            label: 'Flood Risk',
            status:
              rainDeltaPct >= 20
                ? 'Elevated (Simulated)'
                : `${selectedRegion.climateRisks.flood} (Historical)`,
          },
          {
            label: 'Heat Stress',
            status:
              tempDeltaC >= 1.5
                ? 'Severe (Simulated)'
                : `${selectedRegion.climateRisks.heatStress} (Historical)`,
          },
          {
            label: 'Active Scenario Envelope',
            status: `${simulatedAnnualRain} mm · ${simulatedMeanTemp}°C`,
          },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl bg-white border border-[#DCE6D8] p-4 space-y-1">
            <span className="text-xs text-[#66746B] block">{card.label}</span>
            <span className="font-display text-sm sm:text-base font-bold text-[#152A21]">
              {card.status}
            </span>
          </div>
        ))}
      </section>

      {/* Interactive Climate Scenario Simulator */}
      <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#488D2B]" />
            <h2 className="font-display text-base font-semibold text-[#152A21]">
              Future Climate Scenario Explorer
            </h2>
          </div>
          <span className="text-xs text-[#66746B]">
            Simulated perturbation applied over {nasaLive ? 'NASA POWER' : 'IMD 1991–2020'} baseline
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'baseline', label: 'Current Baseline' },
            { id: 'reduced_rain', label: 'Rainfall -30% (+1.2°C)' },
            { id: 'warm', label: 'Increased Temp (+2.5°C)' },
            { id: 'wet', label: 'Increased Rainfall (+25%)' },
          ].map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id as typeof scenarioPreset)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                scenarioPreset === preset.id
                  ? 'bg-[#173B2B] text-white border-[#173B2B]'
                  : 'bg-[#F8FAF4] text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#152A21]">
                <CloudRain className="w-4 h-4 text-[#263C91]" />
                Rainfall Adjustment
              </span>
              <span className="font-mono-tabular font-bold text-[#173B2B]">
                {rainDeltaPct > 0 ? `+${rainDeltaPct}%` : `${rainDeltaPct}%`} ({simulatedAnnualRain} mm)
              </span>
            </div>
            <input
              type="range"
              min={-50}
              max={50}
              step={5}
              value={rainDeltaPct}
              onChange={(e) => {
                setScenarioPreset('custom');
                setRainDeltaPct(Number(e.target.value));
              }}
              className="w-full accent-[#173B2B]"
            />
          </div>

          <div className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#152A21]">
                <Thermometer className="w-4 h-4 text-[#EB7D34]" />
                Temperature Shift
              </span>
              <span className="font-mono-tabular font-bold text-[#173B2B]">
                {tempDeltaC > 0 ? `+${tempDeltaC}°C` : `${tempDeltaC}°C`} ({simulatedMeanTemp}°C)
              </span>
            </div>
            <input
              type="range"
              min={-1}
              max={4.5}
              step={0.5}
              value={tempDeltaC}
              onChange={(e) => {
                setScenarioPreset('custom');
                setTempDeltaC(Number(e.target.value));
              }}
              className="w-full accent-[#EB7D34]"
            />
          </div>
        </div>
      </section>

      {/* Interactive Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5">
          <h3 className="font-display text-sm font-semibold text-[#152A21] mb-1">
            Monthly Rainfall: Historical vs Simulated Scenario (mm)
          </h3>
          <p className="text-[11px] text-[#66746B] mb-3">
            Source: {nasaLive ? nasaLive.source : selectedRegion.rainfallPeriod}
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={filteredMonthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE6D8" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#66746B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#66746B' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="historicalBaseline" name="Historical Baseline (mm)" fill="#DCE6D8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="simulatedRain" name="Scenario Rainfall (mm)" fill="#488D2B" radius={[4, 4, 0, 0]} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5">
          <h3 className="font-display text-sm font-semibold text-[#152A21] mb-1">
            Temperature Trend & Rainfall Anomaly (°C / mm)
          </h3>
          <p className="text-[11px] text-[#66746B] mb-3">
            Source: {nasaLive ? nasaLive.source : selectedRegion.tempPeriod}
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredMonthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE6D8" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#66746B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#66746B' }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="simulatedTemp"
                  name="Scenario Temp (°C)"
                  stroke="#EB7D34"
                  fill="#EB7D34"
                  fillOpacity={0.2}
                />
                <Line
                  type="monotone"
                  dataKey="tempC"
                  name="Baseline Temp (°C)"
                  stroke="#263C91"
                  strokeDasharray="4 4"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-2 rounded-3xl bg-white border border-[#DCE6D8] p-5">
          <h3 className="font-display text-sm font-semibold text-[#152A21] mb-1">
            Monthly Precipitation Anomaly vs Historical Normal (mm)
          </h3>
          <div className="h-52 mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filteredMonthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE6D8" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#66746B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#66746B' }} />
                <Tooltip />
                <Bar dataKey="anomalyMm" name="Anomaly (mm)" fill="#263C91" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Climate-to-Seed Matching */}
      <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#152A21]">
            Climate-Matched Traditional Varieties (Model Estimate)
          </h2>
          <p className="text-xs text-[#66746B]">
            Varieties best aligned with {simulatedAnnualRain} mm rainfall and {simulatedMeanTemp}°C mean temperature in {selectedRegion.name}.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {matchedSeeds.map((rec) => (
            <button
              key={rec.seed.id}
              type="button"
              onClick={() => openSeedProfile(rec.seed.id)}
              className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-4 text-left hover:border-[#76B943] space-y-1.5 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-[#152A21]">{rec.seed.name}</span>
                <span className="font-mono-tabular text-xs font-bold text-[#173B2B]">
                  {rec.suitabilityScore}% model fit
                </span>
              </div>
              <p className="text-xs text-[#66746B]">{rec.explanation}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
