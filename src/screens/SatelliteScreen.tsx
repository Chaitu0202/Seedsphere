import React, { useState } from 'react';
import { Calendar, Layers, Satellite } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppState } from '../context/AppStateContext';
import { REGIONS } from '../data/seedSphereData';
import { IndiaMap } from '../components/IndiaMap';

const NDVI_DATES = [
  { id: '2026-10', label: 'Oct 2026 (Post-Kharif)', ndviMean: 0.64 },
  { id: '2026-08', label: 'Aug 2026 (Peak Monsoon)', ndviMean: 0.71 },
  { id: '2026-04', label: 'Apr 2026 (Summer Dry)', ndviMean: 0.34 },
  { id: '2026-01', label: 'Jan 2026 (Rabi Peak)', ndviMean: 0.56 },
];

export const SatelliteScreen: React.FC = () => {
  const { selectedRegion, setSelectedStateId } = useAppState();
  const [selectedDateId, setSelectedDateId] = useState('2026-10');
  const [overlay, setOverlay] = useState<'none' | 'ndvi' | 'precipitation'>('ndvi');

  const activeDate = NDVI_DATES.find((d) => d.id === selectedDateId) ?? NDVI_DATES[0];

  const ndviSeries = selectedRegion.monthlyClimate.map((m) => ({
    month: m.month,
    ndvi: Number(Math.min(0.84, Math.max(0.22, 0.28 + (m.rainfallMm / 350) * 0.45)).toFixed(2)),
    rainfallMm: m.rainfallMm,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
            Satellite & Earth Observation Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-[#66746B] mt-1">
            Sentinel-2 MSI, NASA MODIS vegetation indices, and GPM/POWER precipitation baselines across India.
          </p>
        </div>
      </div>

      {/* Controls Strip */}
      <section className="rounded-3xl bg-white border border-[#DCE6D8] p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#66746B] mb-1">Region Focus</label>
          <select
            value={selectedRegion.id}
            onChange={(e) => setSelectedStateId(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] text-sm"
          >
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#66746B] mb-1">
            Composite Observation Window
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-[#66746B] absolute left-3 top-3 pointer-events-none" />
            <select
              value={selectedDateId}
              onChange={(e) => setSelectedDateId(e.target.value)}
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] text-sm"
            >
              {NDVI_DATES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#66746B] mb-1">
            Scientific Layer Overlay
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8]">
            {[
              { id: 'none', label: 'True Color' },
              { id: 'ndvi', label: 'NDVI' },
              { id: 'precipitation', label: 'GPM Rain' },
            ].map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setOverlay(o.id as typeof overlay)}
                className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  overlay === o.id
                    ? 'bg-[#173B2B] text-white'
                    : 'text-[#66746B] hover:text-[#152A21]'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <IndiaMap variant="satellite" heightClass="h-[380px]" overlayLayer={overlay} />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#152A21]">
                Imagery & Sensor Provenance
              </h2>
              <Satellite className="w-5 h-5 text-[#263C91]" />
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[#DCE6D8]/70">
                <span className="text-[#66746B]">Optical & Earth Basemap</span>
                <span className="font-medium text-[#152A21]">NASA VIIRS SNPP / Blue Marble / Esri</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#DCE6D8]/70">
                <span className="text-[#66746B]">Vegetation Index</span>
                <span className="font-medium text-[#152A21]">MODIS MOD13Q1 (250m)</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#DCE6D8]/70">
                <span className="text-[#66746B]">Selected Window</span>
                <span className="font-mono-tabular font-medium text-[#152A21]">
                  {activeDate.label}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#66746B]">Regional NDVI Proxy</span>
                <span className="font-mono-tabular font-bold text-[#488D2B]">
                  {activeDate.ndviMean}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-[#66746B]">
              Note: Satellite imagery measures surface reflectance and canopy greenness; soil nutrients and genetic seed traits cannot be directly sensed from orbit and are sourced from ground registries.
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-[#DCE6D8] p-5">
            <div className="flex items-center gap-2 mb-2">
              <Layers className="w-4 h-4 text-[#488D2B]" />
              <h3 className="font-display text-sm font-semibold text-[#152A21]">
                Seasonal Vegetation Greenness Proxy ({selectedRegion.name})
              </h3>
            </div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ndviSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE6D8" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#66746B' }} />
                  <YAxis domain={[0, 1]} tick={{ fontSize: 10, fill: '#66746B' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="ndvi"
                    name="Estimated NDVI"
                    stroke="#488D2B"
                    fill="#76B943"
                    fillOpacity={0.25}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
