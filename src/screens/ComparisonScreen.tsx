import React, { useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useAppState } from '../context/AppStateContext';
import { REGIONS, SEED_VARIETIES } from '../data/seedSphereData';
import { StressToleranceStatus } from '../types/seedsphere';

function toleranceScore(t: StressToleranceStatus): number {
  if (t === 'Verified High') return 95;
  if (t === 'Verified Moderate') return 70;
  if (t === 'Low') return 25;
  return 0; // Unknown
}

const COLORS = ['#173B2B', '#76B943', '#263C91', '#EB7D34'];

export const ComparisonScreen: React.FC = () => {
  const {
    compareSeedIds,
    toggleCompareSeed,
    clearCompareSeeds,
    openSeedProfile,
    navigate,
  } = useAppState();

  const selectedSeeds = useMemo(() => {
    return compareSeedIds
      .map((id) => SEED_VARIETIES.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [compareSeedIds]);

  const radarData = useMemo(() => {
    const dims = [
      { key: 'Drought', fn: (s: (typeof selectedSeeds)[number]) => toleranceScore(s.tolerance.drought) },
      { key: 'Flood', fn: (s: (typeof selectedSeeds)[number]) => toleranceScore(s.tolerance.flood) },
      { key: 'Salinity', fn: (s: (typeof selectedSeeds)[number]) => toleranceScore(s.tolerance.salinity) },
      { key: 'Heat', fn: (s: (typeof selectedSeeds)[number]) => toleranceScore(s.tolerance.heat) },
      {
        key: 'Confidence',
        fn: (s: (typeof selectedSeeds)[number]) =>
          s.dataConfidence === 'High' ? 92 : s.dataConfidence === 'Moderate' ? 68 : 45,
      },
    ];
    return dims.map((d) => {
      const row: Record<string, string | number> = { metric: d.key };
      selectedSeeds.forEach((s) => {
        row[s.id] = d.fn(s);
      });
      return row;
    });
  }, [selectedSeeds]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
            Traditional Seed Comparison
          </h1>
          <p className="text-xs sm:text-sm text-[#66746B] mt-1">
            Compare up to 4 traditional varieties across climate envelopes, soils, and documented stress resilience. (0 on chart indicates Unknown/Unverified).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedSeeds.length > 0 && (
            <button
              type="button"
              onClick={clearCompareSeeds}
              className="px-3.5 py-2 rounded-xl border border-[#DCE6D8] bg-white text-xs font-medium text-[#66746B] hover:text-[#152A21] cursor-pointer"
            >
              Clear All
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('varieties')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Varieties</span>
          </button>
        </div>
      </div>

      {/* Quick Add Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {SEED_VARIETIES.slice(0, 10).map((s) => {
          const active = compareSeedIds.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => toggleCompareSeed(s.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border cursor-pointer ${
                active
                  ? 'bg-[#263C91] text-white border-[#263C91]'
                  : 'bg-white text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
              }`}
            >
              {active ? `✓ ${s.name}` : `+ ${s.name}`}
            </button>
          );
        })}
      </div>

      {selectedSeeds.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#DCE6D8] p-10 text-center space-y-3">
          <p className="font-display text-base font-semibold text-[#152A21]">
            No varieties selected for comparison
          </p>
          <p className="text-xs text-[#66746B]">
            Select 2 to 4 traditional varieties above or from the Traditional Varieties catalog.
          </p>
        </div>
      ) : (
        <>
          {/* Radar Chart */}
          <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5">
            <h2 className="font-display text-base font-semibold text-[#152A21] mb-2">
              Stress Resilience & Evidence Profile
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#DCE6D8" />
                  <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12, fill: '#152A21' }} />
                  <Tooltip />
                  <Legend />
                  {selectedSeeds.map((seed, idx) => (
                    <Radar
                      key={seed.id}
                      name={seed.name}
                      dataKey={seed.id}
                      stroke={COLORS[idx % COLORS.length]}
                      fill={COLORS[idx % COLORS.length]}
                      fillOpacity={0.18}
                    />
                  ))}
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Comparison Table */}
          <section className="rounded-3xl bg-white border border-[#DCE6D8] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#DCE6D8] bg-[#F8FAF4]">
                  <th className="p-4 font-semibold text-[#66746B] min-w-[150px]">Parameter</th>
                  {selectedSeeds.map((seed) => (
                    <th key={seed.id} className="p-4 min-w-[190px]">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openSeedProfile(seed.id)}
                          className="font-display font-bold text-[#152A21] hover:text-[#488D2B] text-left cursor-pointer"
                        >
                          {seed.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompareSeed(seed.id)}
                          aria-label={`Remove ${seed.name}`}
                          className="text-[#66746B] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE6D8]/70">
                {[
                  { label: 'Crop Category', get: (s: (typeof selectedSeeds)[number]) => s.cropCategory },
                  {
                    label: 'Growing Season & Duration',
                    get: (s: (typeof selectedSeeds)[number]) => `${s.growingSeason} · ${s.durationDays}`,
                  },
                  {
                    label: 'Rainfall Requirement',
                    get: (s: (typeof selectedSeeds)[number]) =>
                      `${s.rainfallRangeMm[0]}–${s.rainfallRangeMm[1]} mm`,
                  },
                  {
                    label: 'Temperature Range',
                    get: (s: (typeof selectedSeeds)[number]) => `${s.tempRangeC[0]}–${s.tempRangeC[1]}°C`,
                  },
                  {
                    label: 'Soil Suitability',
                    get: (s: (typeof selectedSeeds)[number]) => s.soilRequirements.join(', '),
                  },
                  { label: 'Drought Tolerance', get: (s: (typeof selectedSeeds)[number]) => s.tolerance.drought },
                  { label: 'Flood Tolerance', get: (s: (typeof selectedSeeds)[number]) => s.tolerance.flood },
                  { label: 'Salinity Tolerance', get: (s: (typeof selectedSeeds)[number]) => s.tolerance.salinity },
                  { label: 'Heat Tolerance', get: (s: (typeof selectedSeeds)[number]) => s.tolerance.heat },
                  {
                    label: 'Geographical States',
                    get: (s: (typeof selectedSeeds)[number]) =>
                      s.states.map((id) => REGIONS.find((r) => r.id === id)?.name ?? id).join(', '),
                  },
                  {
                    label: 'Evidence Confidence',
                    get: (s: (typeof selectedSeeds)[number]) => `${s.dataConfidence} (${s.registrationStatus})`,
                  },
                ].map((row) => (
                  <tr key={row.label} className="hover:bg-[#F8FAF4]/70">
                    <td className="p-4 font-medium text-[#66746B]">{row.label}</td>
                    {selectedSeeds.map((seed) => (
                      <td key={seed.id} className="p-4 text-[#152A21] tabular-nums">
                        {row.get(seed)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
};
